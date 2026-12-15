import { Input as BaseInput } from "@base-ui-components/react/input";
import { XIcon } from "lucide-react";
import { useRef } from "react";
import { cn } from "~/lib/cn";

/** The field's look, for inputs another component renders (a combobox's). */
export const INPUT_CLASSES =
  // DS states: Default border_neutral · Typing border_brand · Error
  // border_error · Disable bg_neutral_50. Hover is not in the DS (derived).
  "control w-full min-w-0 border border-line-input bg-surface font-sans font-normal text-ink transition-control outline-none placeholder:text-ink-muted hover:border-line-input-hover focus-visible:border-accent-500 disabled:cursor-not-allowed disabled:border-disabled-line disabled:bg-fill-hover disabled:text-ink-disabled aria-invalid:border-error data-invalid:border-error";

/** Types that get no clear button: the browser draws its own control there. */
const NO_CLEAR = new Set([
  "date",
  "time",
  "datetime-local",
  "month",
  "week",
  "number",
  "password",
  "hidden",
  "file",
  "color",
  "range",
  "checkbox",
  "radio",
]);

/** Layout classes (width, flex, margins) go on the wrapper, the rest on the field. */
const LAYOUT = /^(?:[\w-]+:)*-?(?:w-|min-w-|max-w-|flex-|basis-|grow|shrink|self-|col-|row-|m[trblxy]?-)/;

/**
 * A text field. While it has focus and holds something, a clear button (×)
 * sits at its end and empties it in one press, focus staying in the field
 * (app.css shows it). Fields the user can't type in, and date, time, number
 * and password fields, have none. Every field has a placeholder; one left
 * without gets a blank so the clear button can tell an empty field.
 */
export function Input({
  className,
  type,
  disabled,
  readOnly,
  placeholder,
  ref,
  clearable: allowClear = true,
  ...props
}: React.ComponentProps<typeof BaseInput> & {
  /** False when the field has its own control at the end (show password). */
  clearable?: boolean;
}) {
  const inner = useRef<HTMLInputElement | null>(null);
  const clearable =
    allowClear &&
    disabled !== true &&
    readOnly !== true &&
    !NO_CLEAR.has(type ?? "text");

  if (!clearable)
    return (
      <BaseInput
        ref={ref}
        data-slot="input"
        type={type}
        disabled={disabled}
        readOnly={readOnly}
        placeholder={placeholder}
        className={cn(INPUT_CLASSES, className)}
        {...props}
      />
    );

  const classes = (typeof className === "string" ? className : "")
    .split(/\s+/)
    .filter(Boolean);
  const layout = classes.filter((c: string) => LAYOUT.test(c)).join(" ");
  const own = classes.filter((c: string) => !LAYOUT.test(c)).join(" ");

  const clear = () => {
    const el = inner.current;
    if (el === null) return;
    // Set the value as typing would, so the form's onChange sees it.
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")
      ?.set?.call(el, "");
    el.dispatchEvent(new Event("input", { bubbles: true }));
    el.focus();
  };

  return (
    <span data-slot="input-wrap" className={cn("relative flex w-full min-w-0", layout)}>
      <BaseInput
        ref={(el: HTMLInputElement | null) => {
          inner.current = el;
          if (typeof ref === "function") ref(el);
          else if (ref != null) (ref as React.RefObject<HTMLInputElement | null>).current = el;
        }}
        data-slot="input"
        type={type}
        placeholder={placeholder ?? " "}
        className={cn(INPUT_CLASSES, "pr-9", own)}
        {...props}
      />
      <button
        type="button"
        tabIndex={-1}
        data-slot="input-clear"
        aria-label="Clear"
        // Keep the focus in the field.
        onMouseDown={(event) => event.preventDefault()}
        onClick={clear}
        className="absolute top-1/2 right-2 hidden size-6 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-ink-muted transition-control hover:bg-fill-active hover:text-ink"
      >
        <XIcon size={16} aria-hidden="true" />
      </button>
    </span>
  );
}

export function InputGroup({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="input-group"
      className={cn(
        // An icon prefix needs 36px; a word ("RM") needs 44px, or the
        // placeholder runs into it ("RMe.g. 12.90").
        "relative flex w-full items-center has-[[data-slot=input-prefix]]:[&_[data-slot=input]]:pl-9 has-[[data-slot=input-prefix][data-text]]:[&_[data-slot=input]]:pl-11 has-[[data-slot=input-suffix]]:[&_[data-slot=input]]:pr-11",
        className,
      )}
      {...props}
    />
  );
}

export function InputPrefix({
  className,
  children,
  ...props
}: React.ComponentProps<"span">) {
  return (
    <span
      data-slot="input-prefix"
      data-text={typeof children === "string" || undefined}
      className={cn(
        "pointer-events-none absolute left-3 z-10 flex items-center font-sans text-sm text-ink-muted [&_svg]:size-4",
        className,
      )}
      {...props}
    >
      {children}
    </span>
  );
}

export function InputSuffix({
  className,
  ...props
}: React.ComponentProps<"span">) {
  return (
    <span
      data-slot="input-suffix"
      className={cn(
        "pointer-events-none absolute right-3 z-10 font-sans text-sm text-ink-muted",
        className,
      )}
      {...props}
    />
  );
}
