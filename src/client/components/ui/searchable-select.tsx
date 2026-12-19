"use client";

import Select, { type SingleValue, type StylesConfig } from "react-select";

export interface SelectOption<TValue extends string | number = string> {
  value: TValue;
  label: string;
}

interface SearchableSelectProps<TValue extends string | number = string> {
  id?: string;
  instanceId: string;
  options: SelectOption<TValue>[];
  value: TValue | "" | null;
  onChange: (value: TValue | null) => void;
  placeholder?: string;
  noOptionsMessage?: string;
  isClearable?: boolean;
  isDisabled?: boolean;
  ariaLabel?: string;
  className?: string;
  size?: "sm" | "md";
}

function buildSelectStyles<TValue extends string | number>(
  size: "sm" | "md",
): StylesConfig<SelectOption<TValue>, false> {
  const minHeight = size === "sm" ? "38px" : "40px";
  const fontSize = size === "sm" ? "0.75rem" : "0.875rem";

  return {
    control: (base, state) => ({
      ...base,
      minHeight,
      fontSize,
      fontWeight: 600,
      borderRadius: "0.75rem",
      borderColor: state.isFocused ? "#3b5ccc" : "#e2e8f0",
      boxShadow: state.isFocused ? "0 0 0 2px rgba(59, 92, 204, 0.14)" : "none",
      backgroundColor: state.isDisabled ? "#f8fafc" : "#ffffff",
      "&:hover": {
        borderColor: state.isFocused ? "#3b5ccc" : "#cbd5e1",
      },
      cursor: state.isDisabled ? "not-allowed" : "pointer",
    }),
    valueContainer: (base) => ({
      ...base,
      padding: "2px 10px",
    }),
    input: (base) => ({
      ...base,
      margin: 0,
      padding: 0,
      color: "#0f172a",
    }),
    singleValue: (base) => ({
      ...base,
      color: "#0f172a",
    }),
    placeholder: (base) => ({
      ...base,
      color: "#94a3b8",
      fontWeight: 500,
    }),
    indicatorSeparator: (base) => ({
      ...base,
      backgroundColor: "#e2e8f0",
    }),
    dropdownIndicator: (base) => ({
      ...base,
      color: "#64748b",
      padding: "6px 8px",
      "&:hover": {
        color: "#1e3a8a",
      },
    }),
    clearIndicator: (base) => ({
      ...base,
      color: "#94a3b8",
      padding: "6px 6px",
      "&:hover": {
        color: "#dc2626",
      },
    }),
    menu: (base) => ({
      ...base,
      zIndex: 80,
      borderRadius: "0.75rem",
      border: "1px solid #e2e8f0",
      boxShadow: "0 12px 28px rgba(15, 23, 42, 0.12)",
      overflow: "hidden",
      marginTop: "6px",
    }),
    menuList: (base) => ({
      ...base,
      padding: "4px",
    }),
    option: (base, state) => ({
      ...base,
      fontSize,
      fontWeight: state.isSelected ? 700 : 500,
      borderRadius: "0.5rem",
      padding: "8px 10px",
      cursor: "pointer",
      backgroundColor: state.isSelected
        ? "#1e3a8a"
        : state.isFocused
          ? "#eef2ff"
          : "transparent",
      color: state.isSelected ? "#ffffff" : "#0f172a",
      "&:active": {
        backgroundColor: state.isSelected ? "#1e3a8a" : "#dbeafe",
      },
    }),
    noOptionsMessage: (base) => ({
      ...base,
      fontSize,
      color: "#64748b",
      padding: "10px",
    }),
  };
}

export function SearchableSelect<TValue extends string | number = string>({
  id,
  instanceId,
  options,
  value,
  onChange,
  placeholder = "Pilih...",
  noOptionsMessage = "Tidak ada pilihan yang cocok",
  isClearable = false,
  isDisabled = false,
  ariaLabel,
  className,
  size = "md",
}: SearchableSelectProps<TValue>) {
  const selectedOption =
    value === null || value === ""
      ? null
      : (options.find((option) => option.value === value) ?? null);

  return (
    <Select<SelectOption<TValue>, false>
      inputId={id}
      instanceId={instanceId}
      className={className}
      aria-label={ariaLabel}
      options={options}
      value={selectedOption}
      onChange={(next: SingleValue<SelectOption<TValue>>) =>
        onChange(next ? next.value : null)
      }
      placeholder={placeholder}
      noOptionsMessage={() => noOptionsMessage}
      isSearchable
      isClearable={isClearable}
      isDisabled={isDisabled}
      styles={buildSelectStyles<TValue>(size)}
      menuPosition="fixed"
    />
  );
}
