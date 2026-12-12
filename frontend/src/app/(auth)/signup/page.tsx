"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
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
import { Mail, Lock, User, Eye, EyeOff, CheckCircle } from "lucide-react";
import { signup } from "@/lib/api";
import { useAuth } from "@/hooks/use-auth";

const schema = z
  .object({
    name: z.string().min(2, "Name must be at least 2 characters"),
    email: z.email("Please enter a valid email"),
    password: z.string().min(8, "Password must be at least 8 characters"),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords don't match",
    path: ["confirmPassword"],
  });

type FormData = z.infer<typeof schema>;

export default function SignupPage() {
  const router = useRouter();
  const { setUser } = useAuth();
  const [showPassword, setShowPassword] = useState(false);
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
      const result = await signup({ name: data.name, email: data.email, password: data.password });
      setUser(result.user);
      setSuccess(true);
      setTimeout(() => router.push("/documents"), 1500);
    } catch (err) {
      setServerError(err instanceof Error ? err.message : "Signup failed");
    }
  }

  if (success) {
    return (
      <Card className="p-6">
        <Card.Content className="items-center gap-4 py-8 text-center">
          <CheckCircle size={48} className="text-[var(--app-success)]" />
          <h2 className="font-[family-name:var(--font-heading)] text-xl font-bold">
            Account created!
          </h2>
          <p className="text-sm text-[var(--app-secondary)]">
            Redirecting you to your documents...
          </p>
        </Card.Content>
      </Card>
    );
  }

  return (
    <Card className="p-6">
      <Card.Header className="flex-col items-start gap-1 pb-4">
        <Card.Title className="font-[family-name:var(--font-heading)] text-2xl font-bold">
          Create an account
        </Card.Title>
        <Card.Description className="text-sm text-[var(--app-secondary)]">
          Start chatting with your documents
        </Card.Description>
      </Card.Header>
      <Card.Content>
        <form noValidate onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
          {serverError && (
            <div className="rounded-lg bg-[var(--app-danger)]/10 p-3 text-sm text-[var(--app-danger)]">
              {serverError}
            </div>
          )}

          <TextField isInvalid={!!errors.name}>
            <Label>Name</Label>
            <InputGroup>
              <InputGroup.Prefix>
                <User size={16} className="text-[var(--app-secondary)]" />
              </InputGroup.Prefix>
              <InputGroup.Input placeholder="Your name" {...register("name")} />
            </InputGroup>
            {errors.name && <FieldError>{errors.name.message}</FieldError>}
          </TextField>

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

          <TextField isInvalid={!!errors.password}>
            <Label>Password</Label>
            <InputGroup>
              <InputGroup.Prefix>
                <Lock size={16} className="text-[var(--app-secondary)]" />
              </InputGroup.Prefix>
              <InputGroup.Input
                type={showPassword ? "text" : "password"}
                placeholder="At least 8 characters"
                {...register("password")}
              />
              <InputGroup.Suffix>
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="text-[var(--app-secondary)]"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </InputGroup.Suffix>
            </InputGroup>
            {errors.password && (
              <FieldError>{errors.password.message}</FieldError>
            )}
          </TextField>

          <TextField isInvalid={!!errors.confirmPassword}>
            <Label>Confirm Password</Label>
            <InputGroup>
              <InputGroup.Prefix>
                <Lock size={16} className="text-[var(--app-secondary)]" />
              </InputGroup.Prefix>
              <InputGroup.Input
                type={showPassword ? "text" : "password"}
                placeholder="Repeat your password"
                {...register("confirmPassword")}
              />
            </InputGroup>
            {errors.confirmPassword && (
              <FieldError>{errors.confirmPassword.message}</FieldError>
            )}
          </TextField>

          <Button
            type="submit"
            variant="primary"
            isDisabled={isSubmitting}
            className="font-[family-name:var(--font-heading)] font-semibold"
          >
            {isSubmitting ? <Spinner size="sm" /> : "Create account"}
          </Button>
        </form>
      </Card.Content>
      <Card.Footer className="justify-center">
        <p className="text-sm text-[var(--app-secondary)]">
          Already have an account?{" "}
          <Link
            href="/login"
            className="font-medium text-[var(--app-primary)] hover:underline"
          >
            Sign in
          </Link>
        </p>
      </Card.Footer>
    </Card>
  );
}
