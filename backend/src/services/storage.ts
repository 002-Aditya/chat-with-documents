import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectCommand,
  ListObjectsV2Command,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { env } from "../config/env.js";
import type { Readable } from "node:stream";
import fs from "node:fs/promises";
import { createReadStream } from "node:fs";
import path from "node:path";

const useLocal = !env.R2_ACCOUNT_ID || !env.R2_ACCESS_KEY_ID || !env.R2_SECRET_ACCESS_KEY;

const LOCAL_STORAGE_DIR = path.join(process.cwd(), ".local-storage");

if (useLocal) {
  console.log("R2 credentials not configured — using local filesystem storage");
}

const s3 = useLocal
  ? null
  : new S3Client({
      region: "auto",
      endpoint: `https://${env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
      credentials: {
        accessKeyId: env.R2_ACCESS_KEY_ID,
        secretAccessKey: env.R2_SECRET_ACCESS_KEY,
      },
    });

const BUCKET = env.R2_BUCKET_NAME;

export function buildStorageKey(
  userId: string,
  documentId: string,
  versionId: string,
  fileName: string
): string {
  return `users/${userId}/documents/${documentId}/versions/${versionId}/${fileName}`;
}

export async function putObject(
  key: string,
  body: Buffer | Readable,
  contentType: string
): Promise<void> {
  if (useLocal) {
    const filePath = path.join(LOCAL_STORAGE_DIR, key);
    await fs.mkdir(path.dirname(filePath), { recursive: true });
    if (Buffer.isBuffer(body)) {
      await fs.writeFile(filePath, body);
    } else {
      const chunks: Buffer[] = [];
      for await (const chunk of body) {
        chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
      }
      await fs.writeFile(filePath, Buffer.concat(chunks));
    }
    return;
  }

  await s3!.send(
    new PutObjectCommand({
      Bucket: BUCKET,
      Key: key,
      Body: body,
      ContentType: contentType,
    })
  );
}

export async function getObject(key: string): Promise<Readable> {
  if (useLocal) {
    const filePath = path.join(LOCAL_STORAGE_DIR, key);
    return createReadStream(filePath);
  }

  const response = await s3!.send(
    new GetObjectCommand({ Bucket: BUCKET, Key: key })
  );
  return response.Body as Readable;
}

export async function getPresignedUrl(key: string, expiresIn = 300): Promise<string> {
  if (useLocal) {
    // Return a local file path as a URL for dev purposes
    return `file://${path.join(LOCAL_STORAGE_DIR, key)}`;
  }

  return getSignedUrl(
    s3!,
    new GetObjectCommand({ Bucket: BUCKET, Key: key }),
    { expiresIn }
  );
}

export async function deleteObject(key: string): Promise<void> {
  if (useLocal) {
    const filePath = path.join(LOCAL_STORAGE_DIR, key);
    await fs.rm(filePath, { force: true });
    return;
  }

  await s3!.send(
    new DeleteObjectCommand({ Bucket: BUCKET, Key: key })
  );
}

export async function deletePrefix(prefix: string): Promise<void> {
  if (useLocal) {
    const dirPath = path.join(LOCAL_STORAGE_DIR, prefix);
    await fs.rm(dirPath, { recursive: true, force: true });
    return;
  }

  let continuationToken: string | undefined;

  do {
    const listing = await s3!.send(
      new ListObjectsV2Command({
        Bucket: BUCKET,
        Prefix: prefix,
        ContinuationToken: continuationToken,
      })
    );

    if (listing.Contents) {
      await Promise.all(
        listing.Contents.map((obj) =>
          obj.Key ? deleteObject(obj.Key) : Promise.resolve()
        )
      );
    }

    continuationToken = listing.NextContinuationToken;
  } while (continuationToken);
}
