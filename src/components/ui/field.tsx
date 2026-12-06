import type { InputHTMLAttributes, SelectHTMLAttributes, TextareaHTMLAttributes, ReactNode } from "react";

const control =
  "w-full min-h-11 rounded-[var(--radius-control)] border border-line-strong bg-surface px-3 text-[15px] text-ink placeholder:text-muted/80 aria-[invalid=true]:border-danger";

type Common = { label: string; name: string; error?: string[]; hint?: ReactNode; className?: string };

function Wrap({ label, name, error, hint, className = "", children }: Common & { children: ReactNode }) {
  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      <label htmlFor={`f-${name}`} className="text-[13px] font-medium text-ink">
        {label}
      </label>
      {children}
      {hint && !error?.length ? (
        <p id={`f-${name}-hint`} className="text-[13px] text-muted">
          {hint}
        </p>
      ) : null}
      {error?.length ? (
        <p id={`f-${name}-err`} className="text-[13px] text-danger">
          {error[0]}
        </p>
      ) : null}
    </div>
  );
}

function aria(name: string, error?: string[], hint?: ReactNode) {
  return {
    id: `f-${name}`,
    "aria-invalid": error?.length ? true : undefined,
    "aria-describedby": error?.length ? `f-${name}-err` : hint ? `f-${name}-hint` : undefined,
  };
}

export function TextField({ label, name, error, hint, className, ...rest }: Common & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <Wrap label={label} name={name} error={error} hint={hint} className={className}>
      <input name={name} className={`${control} py-2`} {...aria(name, error, hint)} {...rest} />
    </Wrap>
  );
}

export function MoneyField(props: Common & InputHTMLAttributes<HTMLInputElement>) {
  return <TextField inputMode="numeric" placeholder="Rp 0" autoComplete="off" {...props} />;
}

export function SelectField({
  label,
  name,
  error,
  hint,
  className,
  options,
  placeholder,
  ...rest
}: Common & SelectHTMLAttributes<HTMLSelectElement> & { options: { value: string; label: string }[]; placeholder?: string }) {
  return (
    <Wrap label={label} name={name} error={error} hint={hint} className={className}>
      <select name={name} className={`${control} py-2 pr-8`} {...aria(name, error, hint)} {...rest}>
        {placeholder !== undefined ? <option value="">{placeholder}</option> : null}
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </Wrap>
  );
}

export function TextAreaField({ label, name, error, hint, className, ...rest }: Common & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <Wrap label={label} name={name} error={error} hint={hint} className={className}>
      <textarea name={name} rows={4} className={`${control} py-2 leading-relaxed`} {...aria(name, error, hint)} {...rest} />
    </Wrap>
  );
}
