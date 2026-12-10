"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod/v4";
import { useTheme } from "next-themes";
import {
  Button,
  Card,
  TextField,
  Label,
  InputGroup,
  FieldError,
  Modal,
  Select,
  ListBox,
  ListBoxItem,
  Spinner,
  useOverlayState,
} from "@heroui/react";
import { User, Mail, AlertTriangle, Sun, Moon, Monitor } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { updateProfile, deleteAccount } from "@/lib/api/auth";
import { useToast } from "@/hooks/use-toast";

const schema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  email: z.email("Please enter a valid email"),
});

type FormData = z.infer<typeof schema>;

export default function SettingsPage() {
  const { user, signOut, refreshUser } = useAuth();
  const { theme, setTheme } = useTheme();
  const router = useRouter();
  const { success, error: showError } = useToast();
  const deleteModal = useOverlayState();
  const [deleting, setDeleting] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: user?.name ?? "",
      email: user?.email ?? "",
    },
  });

  async function onSave(data: FormData) {
    try {
      await updateProfile(data);
      refreshUser();
      success("Profile updated");
    } catch {
      showError("Failed to update profile");
    }
  }

  async function handleDeleteAccount() {
    setDeleting(true);
    try {
      await deleteAccount();
      signOut();
      router.push("/login");
    } catch {
      showError("Failed to delete account");
    } finally {
      setDeleting(false);
      deleteModal.close();
    }
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-6">
      <h1 className="mb-6 font-[family-name:var(--font-heading)] text-2xl font-bold">
        Settings
      </h1>

      <Card className="mb-6">
        <Card.Header>
          <Card.Title className="font-[family-name:var(--font-heading)] font-semibold">
            Profile
          </Card.Title>
        </Card.Header>
        <Card.Content>
          <form onSubmit={handleSubmit(onSave)} className="flex flex-col gap-4">
            <TextField isInvalid={!!errors.name}>
              <Label>Name</Label>
              <InputGroup>
                <InputGroup.Prefix>
                  <User size={16} className="text-[var(--app-secondary)]" />
                </InputGroup.Prefix>
                <InputGroup.Input {...register("name")} />
              </InputGroup>
              {errors.name && <FieldError>{errors.name.message}</FieldError>}
            </TextField>

            <TextField isInvalid={!!errors.email}>
              <Label>Email</Label>
              <InputGroup>
                <InputGroup.Prefix>
                  <Mail size={16} className="text-[var(--app-secondary)]" />
                </InputGroup.Prefix>
                <InputGroup.Input type="email" {...register("email")} />
              </InputGroup>
              {errors.email && <FieldError>{errors.email.message}</FieldError>}
            </TextField>

            <Button
              type="submit"
              variant="primary"
              isDisabled={isSubmitting}
              className="self-start font-[family-name:var(--font-heading)] font-semibold"
            >
              {isSubmitting ? <Spinner size="sm" /> : "Save changes"}
            </Button>
          </form>
        </Card.Content>
      </Card>

      <Card className="mb-6">
        <Card.Header>
          <Card.Title className="font-[family-name:var(--font-heading)] font-semibold">
            Appearance
          </Card.Title>
        </Card.Header>
        <Card.Content>
          <Select
            selectedKey={theme ?? "system"}
            onSelectionChange={(key) => setTheme(key as string)}
            className="max-w-xs"
            aria-label="Select theme"
          >
            <Label>Theme</Label>
            <Select.Trigger>
              <Select.Value />
              <Select.Indicator />
            </Select.Trigger>
            <Select.Popover>
              <ListBox>
                <ListBoxItem id="light" textValue="Light">
                  <div className="flex items-center gap-2">
                    <Sun size={16} />
                    Light
                  </div>
                </ListBoxItem>
                <ListBoxItem id="dark" textValue="Dark">
                  <div className="flex items-center gap-2">
                    <Moon size={16} />
                    Dark
                  </div>
                </ListBoxItem>
                <ListBoxItem id="system" textValue="System">
                  <div className="flex items-center gap-2">
                    <Monitor size={16} />
                    System
                  </div>
                </ListBoxItem>
              </ListBox>
            </Select.Popover>
          </Select>
        </Card.Content>
      </Card>

      <Card className="border border-[var(--app-danger)]">
        <Card.Header>
          <Card.Title className="font-[family-name:var(--font-heading)] font-semibold text-[var(--app-danger)]">
            Danger Zone
          </Card.Title>
        </Card.Header>
        <Card.Content>
          <p className="mb-4 text-sm text-[var(--app-secondary)]">
            Permanently delete your account and all associated data. This action
            cannot be undone.
          </p>
          <Button variant="danger" onPress={deleteModal.open}>
            Delete account
          </Button>
        </Card.Content>
      </Card>

      <Modal state={deleteModal}>
        <Modal.Backdrop />
        <Modal.Container>
          <Modal.Dialog>
            <Modal.Header>
              <div className="flex items-center gap-2">
                <AlertTriangle size={20} className="text-[var(--app-danger)]" />
                <Modal.Heading>Delete account</Modal.Heading>
              </div>
            </Modal.Header>
            <Modal.Body>
              <p>
                This will permanently delete your account, all documents, and
                chat history. This action <strong>cannot be undone</strong>.
              </p>
            </Modal.Body>
            <Modal.Footer>
              <Button variant="ghost" onPress={deleteModal.close}>
                Cancel
              </Button>
              <Button
                variant="danger"
                onPress={handleDeleteAccount}
                isDisabled={deleting}
              >
                {deleting ? "Deleting..." : "Delete my account"}
              </Button>
            </Modal.Footer>
          </Modal.Dialog>
        </Modal.Container>
      </Modal>
    </div>
  );
}
