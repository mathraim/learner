import React from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { cn } from "@/lib/cn";

interface Props {
  open: boolean;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
  width?: number;
}

export function Modal({ open, onClose, title, children, width = 520 }: Props) {
  return (
    <Dialog.Root open={open} onOpenChange={(v) => !v && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 bg-black/60 backdrop-blur-[2px] z-40" />
        <Dialog.Content
          className={cn(
            "fixed left-1/2 top-1/2 z-50 -translate-x-1/2 -translate-y-1/2",
            "surface-panel rounded-2xl shadow-panel",
            "max-w-[calc(100vw-32px)] p-5 outline-none"
          )}
          style={{ width }}
        >
          {title && (
            <div className="flex items-center justify-between mb-4">
              <Dialog.Title className="text-[15px] font-semibold tracking-[-0.01em] text-text-primary text-balance">
                {title}
              </Dialog.Title>
              <button
                onClick={onClose}
                className="inline-flex min-h-9 min-w-9 items-center justify-center rounded-lg text-text-muted transition-colors hover:bg-bg-subtle hover:text-text-primary"
                aria-label="Close dialog"
              >
                <X size={16} />
              </button>
            </div>
          )}
          <Dialog.Description className="sr-only">{title ?? "Dialog"}</Dialog.Description>
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
