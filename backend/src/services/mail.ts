import nodemailer from "nodemailer";
import { env } from "../config/env.js";

const BRAND_NAME = "PaperTalk";

const transporter =
  env.SMTP_USER && env.SMTP_PASS
    ? nodemailer.createTransport({
        host: env.SMTP_HOST,
        port: env.SMTP_PORT,
        secure: env.SMTP_PORT === 465,
        auth: { user: env.SMTP_USER, pass: env.SMTP_PASS },
      })
    : null;

if (!transporter) {
  console.warn("SMTP credentials not configured — OTP emails will be logged to console");
}

function senderAddress(): string {
  if (env.SMTP_FROM) return env.SMTP_FROM;
  return `${BRAND_NAME} <${env.SMTP_USER}>`;
}

function buildOtpHtml(otp: string, expirySeconds: number): string {
  const digits = otp.split("");
  const digitBoxes = digits
    .map(
      (d) =>
        `<td style="width:44px;height:52px;border:1px solid #b1c9ef;border-radius:10px;text-align:center;font-size:28px;font-weight:700;font-family:'Poppins','Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#0a192f;background-color:#f0f3fa;letter-spacing:0">${d}</td>`
    )
    .join('<td style="width:8px"></td>');

  return `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/></head>
<body style="margin:0;padding:0;background-color:#f0f3fa;font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#f0f3fa;padding:40px 16px">
<tr><td align="center">
  <table role="presentation" width="480" cellpadding="0" cellspacing="0" style="max-width:480px;width:100%;background-color:#ffffff;border-radius:16px;overflow:hidden;box-shadow:0 2px 8px rgba(10,25,47,0.08)">
    <!-- Header -->
    <tr>
      <td style="background:linear-gradient(135deg,#395886 0%,#0a192f 100%);padding:32px 32px 28px;text-align:center">
        <div style="display:inline-block;width:48px;height:48px;border-radius:12px;background-color:rgba(255,255,255,0.15);line-height:48px;text-align:center;margin-bottom:12px">
          <span style="font-size:22px">📄</span>
        </div>
        <h1 style="margin:0;font-size:22px;font-weight:700;color:#ffffff;letter-spacing:-0.3px;font-family:'Poppins','Segoe UI',Roboto,Helvetica,Arial,sans-serif">
          Verification Code
        </h1>
        <p style="margin:8px 0 0;font-size:14px;color:rgba(213,222,239,0.9);line-height:20px">
          Use the code below to reset your password
        </p>
      </td>
    </tr>
    <!-- Body -->
    <tr>
      <td style="padding:32px">
        <table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 auto">
          <tr>${digitBoxes}</tr>
        </table>
        <p style="margin:24px 0 0;text-align:center;font-size:13px;color:#43474f;line-height:20px">
          This code expires in <strong style="color:#0a192f">${expirySeconds} seconds</strong>.<br/>
          If you didn't request this, you can safely ignore this email.
        </p>
      </td>
    </tr>
    <!-- Footer -->
    <tr>
      <td style="padding:0 32px 28px;text-align:center">
        <hr style="border:none;border-top:1px solid #d5deef;margin:0 0 20px"/>
        <p style="margin:0;font-size:12px;color:#8aaee0;line-height:18px">
          ${BRAND_NAME} &mdash; Your AI Document Assistant
        </p>
      </td>
    </tr>
  </table>
</td></tr>
</table>
</body>
</html>`;
}

export async function sendOtpEmail(to: string, otp: string, expirySeconds: number): Promise<void> {
  const html = buildOtpHtml(otp, expirySeconds);

  if (!transporter) {
    console.log(`[mail] OTP for ${to}: ${otp} (expires in ${expirySeconds}s)`);
    return;
  }

  await transporter.sendMail({
    from: senderAddress(),
    to,
    subject: `${otp} is your verification code`,
    html,
  });
}
