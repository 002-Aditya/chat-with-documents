"use client";

import { useState } from "react";
import {
  Button,
  Card,
  Chip,
  Skeleton,
  Spinner,
  ProgressBar,
  Toast,
} from "@heroui/react";
import {
  FileText,
  MessageSquare,
  Upload,
  WifiOff,
  Clock,
  AlertCircle,
  CheckCircle,
  XCircle,
  Ban,
} from "lucide-react";
import { EmptyState } from "@/components/states/empty-state";
import { ErrorState } from "@/components/states/error-state";

export default function StatesPage() {
  const [showOffline, setShowOffline] = useState(false);

  return (
    <div className="mx-auto max-w-5xl px-4 py-6">
      <h1 className="mb-2 font-[family-name:var(--font-heading)] text-2xl font-bold">
        UI States Showcase
      </h1>
      <p className="mb-8 text-sm text-[var(--app-secondary)]">
        Dev-only page showing every state for every component.
      </p>

      {/* Loading states */}
      <section className="mb-10">
        <h2 className="mb-4 font-[family-name:var(--font-heading)] text-lg font-semibold">
          Loading States
        </h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <Card>
            <Card.Header><Card.Title>Document Table Skeleton</Card.Title></Card.Header>
            <Card.Content>
              <div className="flex flex-col gap-3">
                {[1, 2, 3].map((i) => (
                  <Skeleton key={i} className="h-14 w-full rounded-lg" />
                ))}
              </div>
            </Card.Content>
          </Card>
          <Card>
            <Card.Header><Card.Title>Chat Messages Skeleton</Card.Title></Card.Header>
            <Card.Content>
              <div className="flex flex-col gap-3">
                <Skeleton className="ml-auto h-10 w-3/4 rounded-xl" />
                <Skeleton className="h-20 w-3/4 rounded-xl" />
                <Skeleton className="ml-auto h-10 w-1/2 rounded-xl" />
              </div>
            </Card.Content>
          </Card>
          <Card>
            <Card.Header><Card.Title>Button Spinner</Card.Title></Card.Header>
            <Card.Content className="flex flex-row gap-3">
              <Button variant="primary" isDisabled>
                <Spinner size="sm" /> Saving...
              </Button>
              <Button variant="secondary" isDisabled>
                <Spinner size="sm" /> Loading
              </Button>
              <Spinner size="sm" />
              <Spinner size="md" />
              <Spinner size="lg" />
            </Card.Content>
          </Card>
          <Card>
            <Card.Header><Card.Title>Upload Progress</Card.Title></Card.Header>
            <Card.Content>
              <div className="flex flex-col gap-2">
                <div className="flex items-center gap-2">
                  <FileText size={14} />
                  <span className="text-sm">report.pdf</span>
                  <Chip size="sm" variant="soft">45%</Chip>
                </div>
                <ProgressBar value={45} color="accent" size="sm" aria-label="Upload progress" />
                <div className="flex items-center gap-2">
                  <FileText size={14} />
                  <span className="text-sm">data.txt</span>
                  <Chip size="sm" color="success" variant="soft">Done</Chip>
                </div>
                <ProgressBar value={100} color="success" size="sm" aria-label="Upload complete" />
              </div>
            </Card.Content>
          </Card>
        </div>
      </section>

      {/* Empty states */}
      <section className="mb-10">
        <h2 className="mb-4 font-[family-name:var(--font-heading)] text-lg font-semibold">
          Empty States
        </h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <Card>
            <Card.Content>
              <EmptyState
                icon={<FileText size={48} />}
                title="No documents yet"
                description="Upload your first document to start chatting with it."
                actionLabel="Upload document"
                onAction={() => {}}
              />
            </Card.Content>
          </Card>
          <Card>
            <Card.Content>
              <EmptyState
                icon={<MessageSquare size={48} />}
                title="Start a conversation"
                description="Ask questions about your documents and get answers with citations."
              />
            </Card.Content>
          </Card>
        </div>
      </section>

      {/* Error states */}
      <section className="mb-10">
        <h2 className="mb-4 font-[family-name:var(--font-heading)] text-lg font-semibold">
          Error States
        </h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <Card>
            <Card.Content>
              <ErrorState
                message="Failed to load documents"
                details="NetworkError: Failed to fetch\n  at getDocuments (documents.ts:42)"
                onRetry={() => {}}
              />
            </Card.Content>
          </Card>
          <Card>
            <Card.Content>
              <ErrorState message="Document not found" />
            </Card.Content>
          </Card>
        </div>
      </section>

      {/* Status chips */}
      <section className="mb-10">
        <h2 className="mb-4 font-[family-name:var(--font-heading)] text-lg font-semibold">
          Status Indicators
        </h2>
        <Card>
          <Card.Content className="flex flex-row flex-wrap gap-3">
            <Chip color="success" variant="soft">
              <CheckCircle size={12} className="mr-1" /> Ready
            </Chip>
            <Chip color="warning" variant="soft">
              <Clock size={12} className="mr-1" /> Processing
            </Chip>
            <Chip color="danger" variant="soft">
              <XCircle size={12} className="mr-1" /> Failed
            </Chip>
            <Chip variant="soft">
              <Upload size={12} className="mr-1" /> Uploading
            </Chip>
            <Chip color="danger" variant="soft">
              <AlertCircle size={12} className="mr-1" /> Source deleted
            </Chip>
          </Card.Content>
        </Card>
      </section>

      {/* Toast demos */}
      <section className="mb-10">
        <h2 className="mb-4 font-[family-name:var(--font-heading)] text-lg font-semibold">
          Toast Notifications
        </h2>
        <Card>
          <Card.Content className="flex flex-row flex-wrap gap-3">
            <Button
              variant="secondary"
              onPress={() =>
                Toast.toast.success("Document uploaded successfully", {
                  timeout: 3000,
                })
              }
            >
              Success toast
            </Button>
            <Button
              variant="secondary"
              onPress={() =>
                Toast.toast.danger("Failed to delete document", {
                  timeout: 3000,
                })
              }
            >
              Error toast
            </Button>
            <Button
              variant="secondary"
              onPress={() =>
                Toast.toast.warning("Your session will expire soon", {
                  timeout: 3000,
                })
              }
            >
              Warning toast
            </Button>
            <Button
              variant="secondary"
              onPress={() =>
                Toast.toast.info("New version uploaded", { timeout: 3000 })
              }
            >
              Info toast
            </Button>
          </Card.Content>
        </Card>
      </section>

      {/* Special states */}
      <section className="mb-10">
        <h2 className="mb-4 font-[family-name:var(--font-heading)] text-lg font-semibold">
          Special States
        </h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <Card>
            <Card.Header><Card.Title>Offline Banner</Card.Title></Card.Header>
            <Card.Content>
              <Button size="sm" variant="secondary" onPress={() => setShowOffline(!showOffline)}>
                Toggle offline
              </Button>
              {showOffline && (
                <div className="mt-3 flex items-center gap-2 rounded-lg bg-[var(--app-warning)]/10 p-3 text-sm text-[var(--app-warning)]">
                  <WifiOff size={16} />
                  <span>You&apos;re offline. Some features may be unavailable.</span>
                </div>
              )}
            </Card.Content>
          </Card>

          <Card>
            <Card.Header><Card.Title>File Validation Errors</Card.Title></Card.Header>
            <Card.Content>
              <div className="flex flex-col gap-2">
                <div className="flex items-center gap-2 rounded-lg bg-[var(--app-danger)]/10 p-2 text-sm text-[var(--app-danger)]">
                  <AlertCircle size={14} />
                  <span>File exceeds 10MB limit</span>
                </div>
                <div className="flex items-center gap-2 rounded-lg bg-[var(--app-danger)]/10 p-2 text-sm text-[var(--app-danger)]">
                  <Ban size={14} />
                  <span>Unsupported file type (.docx)</span>
                </div>
              </div>
            </Card.Content>
          </Card>

          <Card>
            <Card.Header><Card.Title>Rate Limited</Card.Title></Card.Header>
            <Card.Content>
              <div className="flex items-center gap-2 rounded-lg bg-[var(--app-warning)]/10 p-3 text-sm text-[var(--app-warning)]">
                <Clock size={16} />
                <span>Too many requests. Please wait a moment before trying again.</span>
              </div>
            </Card.Content>
          </Card>

          <Card>
            <Card.Header><Card.Title>Session Expired</Card.Title></Card.Header>
            <Card.Content>
              <div className="flex flex-col items-center gap-3 py-4 text-center">
                <AlertCircle size={32} className="text-[var(--app-warning)]" />
                <p className="font-medium">Your session has expired</p>
                <Button variant="primary" size="sm">
                  Sign in again
                </Button>
              </div>
            </Card.Content>
          </Card>

          <Card className="sm:col-span-2">
            <Card.Header><Card.Title>Not Found Response</Card.Title></Card.Header>
            <Card.Content>
              <div className="rounded-xl border border-[var(--app-warning)] bg-[var(--app-warning)]/10 p-4">
                <div className="mb-2 flex items-center gap-2 text-[var(--app-warning)]">
                  <AlertCircle size={16} />
                  <span className="text-sm font-medium">
                    Not found in your documents
                  </span>
                </div>
                <p className="text-sm">
                  I couldn&apos;t find any information about cryptocurrency investments in
                  your uploaded documents.
                </p>
              </div>
            </Card.Content>
          </Card>
        </div>
      </section>
    </div>
  );
}
