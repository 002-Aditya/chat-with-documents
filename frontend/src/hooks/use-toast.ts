"use client";

import { Toast } from "@heroui/react";

export const TOAST_TIMEOUT_MS = 3000;

export function useToast() {
  return {
    success: (message: string) => {
      Toast.toast.success(message, { timeout: TOAST_TIMEOUT_MS });
    },
    error: (message: string) => {
      Toast.toast.danger(message, { timeout: TOAST_TIMEOUT_MS });
    },
    warning: (message: string) => {
      Toast.toast.warning(message, { timeout: TOAST_TIMEOUT_MS });
    },
    info: (message: string) => {
      Toast.toast.info(message, { timeout: TOAST_TIMEOUT_MS });
    },
  };
}
