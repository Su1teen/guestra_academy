import * as D from "@radix-ui/react-dialog";
import { X } from "@/ui/icons";
import { useRef, type ReactNode } from "react";

/**
 * Dialogs here are opened from state, not from a Radix Trigger, so Radix cannot return focus
 * on close. Remember the element that had focus when the dialog opened and restore it.
 */
function useReturnFocus(open: boolean) {
  const last = useRef<HTMLElement | null>(null);
  const was = useRef(false);
  if (open && !was.current && typeof document !== "undefined") last.current = document.activeElement as HTMLElement | null;
  was.current = open;
  return (e: Event) => {
    const el = last.current;
    if (el && el.isConnected && el !== document.body) {
      e.preventDefault();
      el.focus();
    }
  };
}
import { Button, cx } from "./primitives";

export function Modal({
  open,
  onOpenChange,
  title,
  description,
  children,
  footer,
  wide,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  title: string;
  description?: ReactNode;
  children?: ReactNode;
  footer?: ReactNode;
  wide?: boolean;
}) {
  const onCloseAutoFocus = useReturnFocus(open);
  return (
    <D.Root open={open} onOpenChange={onOpenChange}>
      <D.Portal>
        <D.Overlay className="fixed inset-0 z-50 bg-overlay backdrop-blur-[2px] data-[state=open]:animate-in" />
        <D.Content
          onCloseAutoFocus={onCloseAutoFocus}
          className={cx(
            "fixed left-1/2 top-1/2 z-50 max-h-[88vh] w-[calc(100vw-32px)] -translate-x-1/2 -translate-y-1/2 overflow-y-auto overscroll-contain rounded-[28px] bg-surface p-6 shadow-pop focus:outline-none data-[state=open]:animate-in",
            wide ? "max-w-[640px]" : "max-w-[460px]",
          )}
        >
          <div className="flex items-start justify-between gap-4">
            <D.Title className="font-display text-[20px] font-bold leading-snug tracking-tight text-ink">{title}</D.Title>
            <D.Close className="-mr-2 -mt-1 rounded-full p-1.5 text-ink-muted hover:bg-surface-muted hover:text-ink" aria-label="Закрыть">
              <X className="size-4" />
            </D.Close>
          </div>
          {description ? (
            <D.Description className="mt-2 text-sm text-ink-muted">{description}</D.Description>
          ) : (
            <D.Description className="sr-only">{title}</D.Description>
          )}
          {children && <div className="mt-5">{children}</div>}
          {footer && <div className="mt-6 flex flex-wrap justify-end gap-2">{footer}</div>}
        </D.Content>
      </D.Portal>
    </D.Root>
  );
}

export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel,
  onConfirm,
  danger,
  cancelLabel = "Отмена",
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  title: string;
  description: ReactNode;
  confirmLabel: string;
  onConfirm: () => void;
  danger?: boolean;
  cancelLabel?: string;
}) {
  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title={title}
      description={description}
      footer={
        <>
          <Button variant="secondary" onClick={() => onOpenChange(false)}>
            {cancelLabel}
          </Button>
          <Button
            variant={danger ? "danger" : "primary"}
            onClick={() => {
              onConfirm();
              onOpenChange(false);
            }}
          >
            {confirmLabel}
          </Button>
        </>
      }
    />
  );
}

export function Drawer({
  open,
  onOpenChange,
  title,
  children,
  side = "left",
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  title: string;
  children: ReactNode;
  side?: "left" | "right" | "bottom";
}) {
  const onCloseAutoFocus = useReturnFocus(open);
  return (
    <D.Root open={open} onOpenChange={onOpenChange}>
      <D.Portal>
        <D.Overlay className="fixed inset-0 z-50 bg-overlay" />
        <D.Content
          onCloseAutoFocus={onCloseAutoFocus}
          className={cx(
            "fixed z-50 flex flex-col overflow-y-auto overscroll-contain shadow-pop focus:outline-none",
            side === "left" && "inset-y-0 left-0 w-[284px] max-w-[85vw]",
            side === "right" && "inset-y-0 right-0 w-[420px] max-w-[92vw] rounded-l-[28px] bg-surface",
            side === "bottom" && "inset-x-0 bottom-0 max-h-[85vh] rounded-t-[28px] bg-surface",
          )}
        >
          <D.Title className="sr-only">{title}</D.Title>
          <D.Description className="sr-only">{title}</D.Description>
          {children}
        </D.Content>
      </D.Portal>
    </D.Root>
  );
}

export const DialogClose = D.Close;
