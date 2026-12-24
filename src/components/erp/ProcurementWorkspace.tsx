import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { ClipboardList, FilePlus2, PackageCheck, Truck } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

const tabs = [
  { id: "orders", label: "Purchase orders", to: "/procurement", icon: ClipboardList },
  { id: "new-po", label: "New purchase order", to: "/procurement/new", icon: FilePlus2 },
  { id: "grn", label: "Goods receipt (GRN)", to: "/procurement/grn", icon: PackageCheck },
  { id: "gate-in", label: "Gate entry", to: "/procurement/gate-in", icon: Truck },
] as const;

export function ProcurementWorkspace({
  active,
}: {
  active: (typeof tabs)[number]["id"];
}) {
  return (
    <nav aria-label="Procurement pages" className="flex gap-1 overflow-x-auto border-b border-border">
      {tabs.map((tab) => {
        const selected = tab.id === active;
        return (
          <Link
            key={tab.id}
            to={tab.to}
            aria-current={selected ? "page" : undefined}
            className={cn(
              "-mb-px inline-flex min-h-10 shrink-0 items-center gap-2 border-b-2 px-3 text-[13px] font-medium transition-colors",
              selected
                ? "border-primary text-primary"
                : "border-transparent text-muted-foreground hover:text-foreground",
            )}
          >
            <tab.icon className="size-3.5" />
            {tab.label}
          </Link>
        );
      })}
    </nav>
  );
}

export function Field({
  label,
  children,
  hint,
  className,
}: {
  label: string;
  children: ReactNode;
  hint?: string;
  className?: string;
}) {
  return (
    <label className={cn("block min-w-0 space-y-1.5", className)}>
      <span className="label-caps text-[10px]">{label}</span>
      {children}
      {hint && <span className="block text-[11px] text-muted-foreground">{hint}</span>}
    </label>
  );
}

export function SelectField({
  label,
  value,
  onValueChange,
  options,
  placeholder,
}: {
  label: string;
  value: string;
  onValueChange: (value: string) => void;
  options: { value: string; label: string }[];
  placeholder: string;
}) {
  const id = label.toLowerCase().replaceAll(/[^a-z0-9]+/g, "-");
  return (
    <Field label={label}>
      <Select value={value} onValueChange={onValueChange}>
        <SelectTrigger id={id} aria-label={label} className="h-10 rounded-sm bg-surface">
          <SelectValue placeholder={placeholder} />
        </SelectTrigger>
        <SelectContent>
          {options.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </Field>
  );
}

export const inputClass =
  "reference-input h-10 rounded-sm border-border bg-surface text-[13px]";

export function WorkflowNotice({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-sm border border-info/20 bg-info-soft px-3 py-2 text-xs leading-5 text-foreground">
      {children}
    </div>
  );
}