import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode } from "react";

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={`rounded-2xl border border-border/80 bg-card px-5 py-6 ${className}`}
    >
      {children}
    </div>
  );
}

export function Button({
  children,
  className = "",
  variant = "primary",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "danger" | "ghost";
}) {
  const variants = {
    primary:
      "bg-accent text-background hover:opacity-90 active:scale-[0.99]",
    secondary:
      "border border-border bg-transparent text-foreground hover:bg-accent-soft",
    danger: "bg-danger text-white hover:opacity-90",
    ghost: "bg-transparent text-muted hover:text-foreground",
  };

  return (
    <button
      className={`inline-flex min-h-11 items-center justify-center rounded-full px-5 py-2.5 text-sm font-medium tracking-tight transition disabled:cursor-not-allowed disabled:opacity-40 ${variants[variant]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

export function Input({
  className = "",
  ...props
}: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={`w-full rounded-xl border border-border bg-background px-4 py-3 text-[15px] outline-none transition placeholder:text-muted/60 focus:border-foreground/30 ${className}`}
      {...props}
    />
  );
}

export function Label({ children }: { children: ReactNode }) {
  return (
    <label className="mb-2 block text-[13px] font-medium tracking-wide text-muted">
      {children}
    </label>
  );
}

export function Select({
  className = "",
  children,
  ...props
}: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      className={`w-full appearance-none rounded-xl border border-border bg-background px-4 py-3 text-[15px] outline-none transition focus:border-foreground/30 ${className}`}
      {...props}
    >
      {children}
    </select>
  );
}

export function Alert({
  children,
  variant = "info",
}: {
  children: ReactNode;
  variant?: "info" | "error" | "success";
}) {
  const variants = {
    info: "border-border bg-accent-soft text-foreground",
    error: "border-danger/20 bg-danger/5 text-danger",
    success: "border-success/20 bg-success/5 text-success",
  };

  return (
    <div className={`rounded-xl border px-4 py-3 text-[14px] leading-relaxed ${variants[variant]}`}>
      {children}
    </div>
  );
}
