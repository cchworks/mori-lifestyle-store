import { useId } from "react";
import { cn } from "@/lib/utils";

const fieldBase = [
  "w-full rounded-md border-2 border-ink-400 bg-surface px-4 text-body text-fg",
  "placeholder:text-fg-subtle",
  "transition-[border-color,box-shadow] duration-150",
  "hover:border-ink-600",
  "focus-visible:border-primary focus-visible:shadow-[0_0_0_4px_var(--color-sakura-100)] focus-visible:outline-none",
  "disabled:cursor-not-allowed disabled:border-line disabled:bg-surface-muted disabled:text-fg-subtle",
  "aria-invalid:border-danger aria-invalid:focus-visible:shadow-[0_0_0_4px_var(--color-danger-soft)]",
];

export function Input({ className, ...props }: React.ComponentProps<"input">) {
  return <input data-slot="input" className={cn(fieldBase, "h-12", className)} {...props} />;
}

export function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return <textarea data-slot="textarea" className={cn(fieldBase, "min-h-28 py-3", className)} {...props} />;
}

export function Select({ className, children, ...props }: React.ComponentProps<"select">) {
  return (
    <div className="relative">
      <select data-slot="select" className={cn(fieldBase, "h-12 appearance-none pr-11", className)} {...props}>
        {children}
      </select>
      <svg
        viewBox="0 0 24 24"
        aria-hidden
        className="pointer-events-none absolute top-1/2 right-4 size-4 -translate-y-1/2 fill-none stroke-fg"
        strokeWidth={2.5}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="m6 9 6 6 6-6" />
      </svg>
    </div>
  );
}

export function Checkbox({ className, label, ...props }: React.ComponentProps<"input"> & { label: React.ReactNode }) {
  return (
    <label className={cn("group inline-flex cursor-pointer items-center gap-3 text-body", className)}>
      <span className="relative grid size-6 place-items-center">
        <input
          type="checkbox"
          className="peer size-6 cursor-pointer appearance-none rounded-sm border-2 border-ink-400 bg-surface transition-colors checked:border-primary checked:bg-primary hover:border-ink-600 focus-visible:outline-offset-2"
          {...props}
        />
        <svg
          viewBox="0 0 24 24"
          aria-hidden
          className="pointer-events-none absolute size-4 scale-50 fill-none stroke-white opacity-0 transition-all duration-150 ease-bounce peer-checked:scale-100 peer-checked:opacity-100"
          strokeWidth={3.5}
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M5 12.5 10 17 19 7" />
        </svg>
      </span>
      {label}
    </label>
  );
}

interface FormFieldProps {
  label: string;
  hint?: string;
  error?: string;
  required?: boolean;
  className?: string;
  /** Receives the props that wire up label, hint and error for a11y. */
  children: (field: {
    id: string;
    "aria-describedby"?: string;
    "aria-invalid"?: true;
    "aria-required"?: true;
  }) => React.ReactNode;
}

export function FormField({ label, hint, error, required, className, children }: FormFieldProps) {
  const id = useId();
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(" ") || undefined;

  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <label htmlFor={id} className="font-display text-body-sm font-bold text-fg-strong">
        {label}
        {required && (
          <span className="ml-0.5 text-primary" aria-hidden>
            *
          </span>
        )}
      </label>
      {children({
        id,
        "aria-describedby": describedBy,
        "aria-invalid": error ? true : undefined,
        "aria-required": required ? true : undefined,
      })}
      {hint && !error && (
        <p id={hintId} className="text-body-sm text-fg-muted">
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} className="flex items-center gap-1.5 text-body-sm font-semibold text-danger">
          <svg viewBox="0 0 16 16" aria-hidden className="size-4 shrink-0 fill-current">
            <path d="M8 1a7 7 0 1 0 0 14A7 7 0 0 0 8 1Zm-.75 3.5h1.5v5h-1.5v-5ZM8 12.25a.9.9 0 1 1 0-1.8.9.9 0 0 1 0 1.8Z" />
          </svg>
          {error}
        </p>
      )}
    </div>
  );
}
