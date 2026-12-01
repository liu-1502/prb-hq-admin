import { AlertDialog } from "@base-ui-components/react/alert-dialog";
import { StateIllustration } from "~/components/state-illustration";
import { Button } from "~/components/ui/button";

export function ConfirmDialog({
  title,
  description,
  confirmLabel,
  destructive = false,
  onConfirm,
  onClose,
}: {
  title: React.ReactNode;
  description: React.ReactNode;
  confirmLabel: string;
  destructive?: boolean;
  onConfirm: () => void;
  onClose: () => void;
}) {
  return (
    <AlertDialog.Root open onOpenChange={(open) => !open && onClose()}>
      <AlertDialog.Portal>
        <AlertDialog.Backdrop
          data-slot="alert-dialog-overlay"
          className="fixed inset-0 z-50 bg-overlay transition-opacity duration-150 ease-out data-ending-style:opacity-0 data-starting-style:opacity-0"
        />
        <AlertDialog.Popup
          data-slot="alert-dialog-content"
          className="fixed top-1/2 left-1/2 z-50 flex max-h-[calc(100dvh-48px)] w-[400px] max-w-[calc(100vw-48px)] -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-xl border border-line-popup bg-surface shadow-modal transition-[opacity,translate,scale] duration-[180ms] ease-out outline-none data-ending-style:translate-y-[calc(-50%+10px)] data-ending-style:scale-[0.97] data-ending-style:opacity-0 data-starting-style:translate-y-[calc(-50%+10px)] data-starting-style:scale-[0.97] data-starting-style:opacity-0"
        >
          {/* A confirmation is a centred result, as the till shows one: its
              warning illustration, the question, what follows, then the two
              choices sharing the footer. */}
          <div
            data-slot="alert-dialog-body"
            className="flex min-h-0 flex-col items-center gap-2 overflow-y-auto px-6 pt-6 pb-5 text-center"
          >
            <StateIllustration kind="warning" />
            <AlertDialog.Title
              data-slot="alert-dialog-title"
              className="font-sans text-lg font-semibold text-ink-heading"
            >
              {title}
            </AlertDialog.Title>
            <AlertDialog.Description
              data-slot="alert-dialog-description"
              className="max-w-[40ch] font-sans text-sm leading-normal text-ink-secondary"
            >
              {description}
            </AlertDialog.Description>
          </div>
          <div
            data-slot="alert-dialog-footer"
            className="flex shrink-0 justify-center gap-2 border-t border-line-hair bg-fill-hover px-5 py-4 [&>*]:flex-1"
          >
            <Button variant="plain" onClick={onClose}>
              Cancel
            </Button>
            <Button
              variant={destructive ? "destructive" : "primary"}
              onClick={onConfirm}
            >
              {confirmLabel}
            </Button>
          </div>
        </AlertDialog.Popup>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}
