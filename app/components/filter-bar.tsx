import { Children, Fragment } from "react";
import {
  SearchIcon,
} from "lucide-react";
import { Input, InputGroup, InputPrefix } from "~/components/ui/input";

/**
 * The filters over a list. Each filter (or FilterGroup) is set apart from the
 * next by a short light-grey rule; on a phone, where they stack, no rule.
 */
export function FilterBar({ children }: { children: React.ReactNode }) {
  const items = Children.toArray(children);
  return (
    <div className="mb-4 flex flex-wrap items-center gap-3">
      {items.map((item, index) => (
        <Fragment key={index}>
          {index > 0 && (
            <span
              aria-hidden="true"
              className="h-6 w-px self-center bg-line-hair max-sm:hidden"
            />
          )}
          {item}
        </Fragment>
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
    <InputGroup className="w-64">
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
