import React from "react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

// Select (Radix) com API simples; valores sempre string e sem "" (use um valor sentinela).
export function Escolha({
  value,
  onChange,
  options,
  label,
  placeholder,
  disabled,
  className = "w-full",
  id,
}) {
  return (
    <Select value={String(value ?? "")} onValueChange={onChange} disabled={disabled}>
      <SelectTrigger id={id} aria-label={label} className={className}>
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent position="popper" className="max-h-72">
        {options.map((o) => (
          <SelectItem key={o.value} value={String(o.value)} className="min-h-11">
            {o.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
