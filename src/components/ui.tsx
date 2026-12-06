import type { ButtonHTMLAttributes, ReactNode } from "react";
import { cn } from "./cn";

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "ink" | "line" | "ghost";
};

export function Button({ variant = "primary", className, type = "button", ...props }: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(
        "inline-flex min-h-12 items-center justify-center gap-2 px-8 text-[11px] font-medium tracking-[0.22em] uppercase transition-opacity disabled:opacity-40",
        variant === "primary" && "bg-ink text-paper hover:opacity-90",
        variant === "ink" && "bg-ink text-paper hover:opacity-90",
        variant === "line" && "border border-ink bg-transparent text-ink",
        variant === "ghost" && "text-ink underline underline-offset-4",
        className,
      )}
      {...props}
    />
  );
}

export function Panel({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <section className={cn("rounded-2xl border border-line bg-surface", className)}>{children}</section>
  );
}

export function Kicker({ children }: { children: ReactNode }) {
  return <p className="text-xs font-medium tracking-widest text-muted uppercase">{children}</p>;
}

export function PageIntro({
  kicker,
  title,
  lede,
  action,
}: {
  kicker: string;
  title: string;
  lede?: string;
  action?: ReactNode;
}) {
  return (
    <header className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
      <div className="max-w-2xl">
        <Kicker>{kicker}</Kicker>
        <h1 className="mt-2 font-display text-4xl leading-tight text-ink md:text-5xl">{title}</h1>
        {lede ? <p className="mt-3 text-base leading-relaxed text-muted">{lede}</p> : null}
      </div>
      {action}
    </header>
  );
}

export function ScoreValue({ value, size = "md" }: { value: number; size?: "md" | "lg" }) {
  return (
    <span
      className={cn(
        "font-display tabular-nums leading-none",
        size === "lg" ? "text-5xl" : "text-3xl",
        value >= 70 ? "text-copper" : "text-ink",
      )}
    >
      {value}
    </span>
  );
}
