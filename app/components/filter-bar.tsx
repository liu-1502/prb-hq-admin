import { Children } from "react";
import { cn } from "~/lib/cn";
import {
  SearchIcon,
} from "lucide-react";
import { Input, InputGroup, InputPrefix } from "~/components/ui/input";

/**
 * The filters over a list. Two filters side by side are set apart by a short
 * light-grey rule; the rule is drawn on the left of the second, so it never
 * hangs at the end of a line when the bar wraps, and a line's first filter
 * loses it to the clip. An action pushed to the end (`ml-auto`, "New dish")
 * gets no rule: it is not a filter, and a rule before a lone filter's button
 * reads as a stray mark. On a phone, where they stack, no rule.
 */
export function FilterBar({ children }: { children: React.ReactNode }) {
  const items = Children.toArray(children);
  return (
    // 4px of room all round inside the clip, for the focus rings.
    <div className="-mx-1 mb-3 -mt-1 flex flex-wrap items-center gap-3 overflow-hidden px-1 py-1">
      {items.map((item, index) => (
        <div
          key={index}
          className={cn(
            "relative flex items-center has-[>.ml-auto]:ml-auto",
            index > 0 &&
              "before:absolute before:top-1/2 before:-left-[6.5px] before:h-6 before:w-px before:-translate-y-1/2 before:bg-line-hair has-[>.ml-auto]:before:hidden max-sm:before:hidden",
          )}
        >
          {item}
        </div>
      ))}
    </div>
  );
}

/** Filters that belong together (From and To), with no rule between them. */
export function FilterGroup({ children }: { children: React.ReactNode }) {
  return <div className="flex flex-wrap items-center gap-3">{children}</div>;
}

export function SearchInput({
  value,
  onChange,
  placeholder,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
}) {
  return (
    // At least 256px, and wide enough for its placeholder after the
    // magnifier and the clear button (36px each), so the hint is never cut
    // ("Event type, e.g. login_failure"). `ch` at the field's 14px.
    <InputGroup
      className="max-w-full text-sm"
      style={{
        width: `max(16rem, calc(${placeholder.length}ch + 4.5rem + 2px))`,
      }}
    >
      <InputPrefix>
        <SearchIcon />
      </InputPrefix>
      <Input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
      />
    </InputGroup>
  );
}
