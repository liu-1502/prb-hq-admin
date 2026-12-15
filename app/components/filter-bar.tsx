import { Children } from "react";
import { SearchIcon } from "lucide-react";
import { Input, InputGroup, InputPrefix } from "~/components/ui/input";

/**
 * The filters over a list, 12px apart with no rule between them: the fields
 * draw their own borders, and a rule between two dropdowns read as clutter.
 * An action pushed to the end (`ml-auto`, "New dish") sits on the right.
 */
export function FilterBar({ children }: { children: React.ReactNode }) {
  const items = Children.toArray(children);
  return (
    // 4px of room all round inside the clip, for the focus rings.
    <div className="-mx-1 mb-3 -mt-1 flex flex-wrap items-center gap-3 overflow-hidden px-1 py-1">
      {items.map((item, index) => (
        <div
          key={index}
          className="relative flex items-center has-[>.ml-auto]:ml-auto"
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
  minWidth = "16rem",
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  /** Narrower on a crowded bar; the placeholder is still never cut. */
  minWidth?: string;
}) {
  return (
    // At least 256px, and wide enough for its placeholder after the
    // magnifier and the clear button (36px each), so the hint is never cut
    // ("Event type, e.g. login_failure"). `ch` at the field's 14px.
    <InputGroup
      className="max-w-full text-sm"
      style={{
        width: `max(${minWidth}, calc(${placeholder.length}ch + 4.5rem + 2px))`,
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
