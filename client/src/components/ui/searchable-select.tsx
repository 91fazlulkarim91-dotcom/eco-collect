"use client";

import { useId, useState, type KeyboardEvent } from "react";
import { Input } from "@/components/ui/input";

export type SearchableOption = {
  value: string;
  label: string;
  searchText?: string;
};

type SearchableSelectProps = {
  label: string;
  placeholder: string;
  options: SearchableOption[];
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  noResultsText?: string;
  error?: string;
};

function SearchableSelect({
  label,
  placeholder,
  options,
  value,
  onChange,
  disabled = false,
  noResultsText = "No matching options.",
  error,
}: SearchableSelectProps) {
  const listId = useId();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const selected = options.find((option) => option.value === value);
  const normalizedQuery = query.trim().toLocaleLowerCase();
  const filtered = options.filter((option) =>
    `${option.label} ${option.searchText ?? ""}`.toLocaleLowerCase().includes(normalizedQuery),
  );

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Escape") {
      setOpen(false);
      setQuery("");
    } else if (event.key === "Enter" && open && filtered[0]) {
      event.preventDefault();
      onChange(filtered[0].value);
      setOpen(false);
      setQuery("");
    } else if (event.key === "ArrowDown") {
      setOpen(true);
    }
  }

  return (
    <div
      className="relative grid gap-2 text-sm font-medium"
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) {
          setOpen(false);
          setQuery("");
        }
      }}
    >
      <label htmlFor={`${listId}-input`}>{label}</label>
      <Input
        id={`${listId}-input`}
        role="combobox"
        aria-autocomplete="list"
        aria-controls={listId}
        aria-expanded={open}
        aria-label={label}
        aria-required="true"
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${listId}-error` : undefined}
        autoComplete="off"
        disabled={disabled}
        placeholder={placeholder}
        value={open ? query : selected?.label ?? ""}
        onFocus={() => {
          setQuery("");
          setOpen(true);
        }}
        onChange={(event) => {
          setQuery(event.target.value);
          setOpen(true);
        }}
        onKeyDown={handleKeyDown}
      />
      {open && !disabled ? (
        <ul
          id={listId}
          role="listbox"
          aria-label={label}
          className="absolute inset-x-0 top-full z-30 mt-1 max-h-60 overflow-y-auto rounded-xl border border-border bg-card p-1 shadow-lg"
        >
          {filtered.length ? filtered.map((option) => (
            <li key={option.value} role="option" aria-selected={option.value === value}>
              <button
                type="button"
                className="w-full rounded-lg px-3 py-2 text-left text-sm font-normal hover:bg-secondary focus-visible:bg-secondary focus-visible:outline-none"
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => {
                  onChange(option.value);
                  setOpen(false);
                  setQuery("");
                }}
              >
                {option.label}
              </button>
            </li>
          )) : (
            <li className="px-3 py-2 text-sm font-normal text-muted-foreground">{noResultsText}</li>
          )}
        </ul>
      ) : null}
      {error ? <p id={`${listId}-error`} role="alert" className="text-xs leading-relaxed text-destructive">{error}</p> : null}
    </div>
  );
}

export { SearchableSelect };
