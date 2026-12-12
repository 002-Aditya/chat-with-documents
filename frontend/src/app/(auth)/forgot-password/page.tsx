"use client";

import { useState } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod/v4";
import {
  Button,
  Card,
  TextField,
  Label,
  InputGroup,
  FieldError,
  Spinner,
} from "@heroui/react";
import { Mail, ArrowLeft, CheckCircle } from "lucide-react";
// forgotPassword is not yet implemented in the backend
async function forgotPassword(_email: string): Promise<void> {
  await new Promise((r) => setTimeout(r, 500));
}

const schema = z.object({
  email: z.email("Please enter a valid email"),
});

type FormData = z.infer<typeof schema>;

export default function ForgotPasswordPage() {
  const [serverError, setServerError] = useState("");
  const [success, setSuccess] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
  });

  async function onSubmit(data: FormData) {
    setServerError("");
    try {
      await forgotPassword(data.email);
      setSuccess(true);
    } catch (err) {
      setServerError(
        err instanceof Error ? err.message : "Failed to send reset email"
      );
    }
  }

  if (success) {
    return (
      <Card className="p-6">
        <Card.Content className="flex flex-col items-center gap-4 py-8 text-center">
          <CheckCircle size={48} className="text-[var(--app-success)]" />
          <h2 className="font-[family-name:var(--font-heading)] text-xl font-bold">
            Check your email
          </h2>
          <p className="text-sm text-[var(--app-secondary)]">
            We&apos;ve sent a password reset link to your email address.
          </p>
          <Link
            href="/login"
            className="inline-flex items-center gap-1 text-sm text-[var(--app-primary)] hover:underline"
          >
            <ArrowLeft size={14} />
            Back to sign in
          </Link>
        </Card.Content>
      </Card>
    );
  }

  return (
    <Card className="p-6">
      <Card.Header className="flex-col items-start gap-1 pb-4">
        <Card.Title className="font-[family-name:var(--font-heading)] text-2xl font-bold">
          Reset password
        </Card.Title>
        <Card.Description className="text-sm text-[var(--app-secondary)]">
          Enter your email and we&apos;ll send you a reset link
        </Card.Description>
      </Card.Header>
      <Card.Content>
        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
          {serverError && (
            <div className="rounded-lg bg-[var(--app-danger)]/10 p-3 text-sm text-[var(--app-danger)]">
              {serverError}
            </div>
          )}

          <TextField isInvalid={!!errors.email}>
            <Label>Email</Label>
            <InputGroup>
              <InputGroup.Prefix>
                <Mail size={16} className="text-[var(--app-secondary)]" />
              </InputGroup.Prefix>
              <InputGroup.Input
                type="email"
                placeholder="you@example.com"
                {...register("email")}
              />
            </InputGroup>
            {errors.email && <FieldError>{errors.email.message}</FieldError>}
          </TextField>

          <Button
            type="submit"
            variant="primary"
            isDisabled={isSubmitting}
            className="font-[family-name:var(--font-heading)] font-semibold"
          >
            {isSubmitting ? <Spinner size="sm" /> : "Send reset link"}
          </Button>
        </form>
      </Card.Content>
      <Card.Footer className="justify-center">
        <Link
          href="/login"
          className="flex items-center gap-1 text-sm text-[var(--app-primary)] hover:underline"
        >
          <ArrowLeft size={14} />
          Back to sign in
        </Link>
      </Card.Footer>
    </Card>
  );
}
