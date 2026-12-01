import { XIcon } from "lucide-react";
import { Dialog as BaseDialog } from "@base-ui-components/react/dialog";
import { cn } from "~/lib/cn";

export function Dialog(props: React.ComponentProps<typeof BaseDialog.Root>) {
  return <BaseDialog.Root {...props} />;
}

export const DialogClose = BaseDialog.Close;

export function DialogContent({
  className,
  ...props
}: React.ComponentProps<typeof BaseDialog.Popup>) {
  return (
    <BaseDialog.Portal>
      <BaseDialog.Backdrop
        data-slot="dialog-overlay"
        className="fixed inset-0 z-50 bg-overlay transition-opacity duration-150 ease-out data-ending-style:opacity-0 data-starting-style:opacity-0"
      />
      <BaseDialog.Popup
        data-slot="dialog-content"
        className={cn(
          // 02_Whitelabel Base › Popup (Web): r16, no border, the DS shadow, sections
          // padded 16/24 and the CTAs 16/24/24/24 with no band behind them.
          "fixed top-1/2 left-1/2 z-50 flex max-h-[calc(100dvh-48px)] w-[440px] max-w-[calc(100vw-48px)] -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-2xl bg-surface shadow-modal transition-[opacity,translate,scale] duration-[180ms] ease-out outline-none data-ending-style:translate-y-[calc(-50%+10px)] data-ending-style:scale-[0.97] data-ending-style:opacity-0 data-starting-style:translate-y-[calc(-50%+10px)] data-starting-style:scale-[0.97] data-starting-style:opacity-0",
          className,
        )}
        {...props}
      />
    </BaseDialog.Portal>
  );
}

export function DialogHeader({
  className,
  children,
  showClose = true,
  ...props
}: React.ComponentProps<"div"> & { showClose?: boolean }) {
  return (
    <div
      data-slot="dialog-header"
      // Centred, like a confirmation: title and description in the middle,
      // the close button out of the way in the corner.
      className={cn(
        "relative flex shrink-0 flex-col items-center px-10 pt-6 text-center",
        className,
      )}
      {...props}
    >
      <div className="flex min-w-0 flex-col items-center gap-1">{children}</div>
      {showClose ? (
        <BaseDialog.Close
          data-slot="dialog-close"
          aria-label="Close"
          className="absolute top-4 right-4 flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-xs text-ink-muted transition-control outline-none hover:bg-fill-active hover:text-ink focus-visible:focus-ring"
        >
          <XIcon size={16} aria-hidden="true" />
        </BaseDialog.Close>
      ) : null}
    </div>
  );
}

export function DialogTitle({
  className,
  ...props
}: React.ComponentProps<typeof BaseDialog.Title>) {
  return (
    <BaseDialog.Title
      data-slot="dialog-title"
      className={cn(
        "font-sans text-lg font-semibold text-ink-heading",
        className,
      )}
      {...props}
    />
  );
}

export function DialogDescription({
  className,
  ...props
}: React.ComponentProps<typeof BaseDialog.Description>) {
  return (
    <BaseDialog.Description
      data-slot="dialog-description"
      className={cn(
        "font-sans text-sm text-ink-muted",
        className,
      )}
      {...props}
    />
  );
}

export function DialogBody({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="dialog-body"
      // A field's control takes the dialog's width, whatever width the form
      // gave it on the page.
      className={cn(
        "flex min-h-0 flex-col gap-2 overflow-y-auto px-6 py-4 [&_[data-slot=field]>:is([data-slot=input],[data-slot=input-wrap],[data-slot=select-trigger],[data-slot=textarea],[data-slot=input-group])]:w-full",
        className,
      )}
      {...props}
    />
  );
}

export function DialogFooter({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="dialog-footer"
      // The choices share the width equally.
      className={cn(
        "flex shrink-0 gap-2 px-6 pt-4 pb-6 [&>*]:flex-1",
        className,
      )}
      {...props}
    />
  );
}
