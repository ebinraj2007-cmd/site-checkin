"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { inputClass } from "./ui";

// A choice kept in the page's address. "" (the first option) takes it out again.
export function ParamSelect({ name, label, value, options }: { name: string; label: string; value: string; options: { value: string; label: string }[] }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  return (
    <select
      aria-label={label}
      value={value}
      onChange={(e) => {
        const next = new URLSearchParams(params);
        if (e.target.value) next.set(name, e.target.value);
        else next.delete(name);
        router.push(`${pathname}?${next}`);
      }}
      className={`${inputClass} py-2 text-sm`}
    >
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  );
}
