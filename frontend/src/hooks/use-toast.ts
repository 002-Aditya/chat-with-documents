"use client";

import { Toast } from "@heroui/react";

export function useToast() {
  return {
    success: (message: string) => {
      Toast.toast.success(message);
    },
    error: (message: string) => {
      Toast.toast.danger(message);
    },
    warning: (message: string) => {
      Toast.toast.warning(message);
    },
    info: (message: string) => {
      Toast.toast.info(message);
    },
  };
}
