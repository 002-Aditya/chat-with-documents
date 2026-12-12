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
import { Mail, Lock, Eye, EyeOff } from "lucide-react";
import { login } from "@/lib/api";
import { useAuth } from "@/hooks/use-auth";

const schema = z.object({
  email: z.email("Please enter a valid email"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

type FormData = z.infer<typeof schema>;

export default function LoginPage() {
  const router = useRouter();
  const { setUser } = useAuth();
  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState("");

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
      const result = await login(data);
      setUser(result.user);
      router.push("/documents");
    } catch (err) {
      setServerError(err instanceof Error ? err.message : "Login failed");
    }
  }

  return (
    <Card className="p-6">
      <Card.Header className="flex-col items-start gap-1 pb-4">
        <Card.Title className="font-[family-name:var(--font-heading)] text-2xl font-bold">
          Welcome back
        </Card.Title>
        <Card.Description className="text-sm text-[var(--app-secondary)]">
          Sign in to your account
        </Card.Description>
      </Card.Header>
      <Card.Content>
        <form noValidate onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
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

          <TextField isInvalid={!!errors.password}>
            <Label>Password</Label>
            <InputGroup>
              <InputGroup.Prefix>
                <Lock size={16} className="text-[var(--app-secondary)]" />
              </InputGroup.Prefix>
              <InputGroup.Input
                type={showPassword ? "text" : "password"}
                placeholder="Enter your password"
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

          <div className="flex justify-end">
            <Link
              href="/forgot-password"
              className="text-sm text-[var(--app-primary)] hover:underline"
            >
              Forgot password?
            </Link>
          </div>

          <Button
            type="submit"
            variant="primary"
            isDisabled={isSubmitting}
            className="font-[family-name:var(--font-heading)] font-semibold"
          >
            {isSubmitting ? <Spinner size="sm" /> : "Sign in"}
          </Button>
        </form>
      </Card.Content>
      <Card.Footer className="justify-center">
        <p className="text-sm text-[var(--app-secondary)]">
          Don&apos;t have an account?{" "}
          <Link
            href="/signup"
            className="font-medium text-[var(--app-primary)] hover:underline"
          >
            Sign up
          </Link>
        </p>
      </Card.Footer>
    </Card>
  );
}
