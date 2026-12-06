import Link from "next/link";

/* Small admin UI kit on the storefront tokens (DESIGN.md). Operate mode:
   dense, scannable, native controls, no decoration. */

export const inputCls =
  "h-10 w-full rounded-md border border-line bg-white px-3 text-sm text-ink placeholder:text-muted focus:border-green focus:outline-none focus-visible:ring-2 focus-visible:ring-green/25";
/** The same box sized to its content (for dropdowns in a row). */
export const inputAuto = inputCls.replace("w-full", "w-auto");
export const textareaCls =
  "w-full rounded-md border border-line bg-white px-3 py-2 text-sm text-ink placeholder:text-muted focus:border-green focus:outline-none focus-visible:ring-2 focus-visible:ring-green/25";
export const btnPrimary =
  "press inline-flex h-10 items-center justify-center gap-2 rounded-md bg-green px-4 text-sm font-semibold text-white hover:bg-green-hover disabled:cursor-not-allowed disabled:opacity-60";
export const btnSecondary =
  "press inline-flex h-10 items-center justify-center gap-2 rounded-md border border-line bg-white px-4 text-sm font-semibold text-ink hover:bg-surface disabled:cursor-not-allowed disabled:opacity-60";
export const btnDanger =
  "press inline-flex h-10 items-center justify-center gap-2 rounded-md border border-red/30 bg-white px-4 text-sm font-semibold text-red hover:bg-red/5 disabled:cursor-not-allowed disabled:opacity-60";

export function PageHeader({ title, description, actions }: { title: string; description?: string; actions?: React.ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
        {description && <p className="mt-1 text-sm text-ink-2">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function Card({ title, actions, children, className = "" }: { title?: string; actions?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <section className={`min-w-0 rounded-lg border border-line bg-white ${className}`}>
      {(title || actions) && (
        <header className="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
          {title && <h2 className="text-sm font-bold">{title}</h2>}
          {actions && <div className="text-sm">{actions}</div>}
        </header>
      )}
      {children}
    </section>
  );
}

const tones = {
  neutral: "bg-surface text-ink-2",
  green: "bg-green-tint text-green",
  blue: "bg-blue-tint text-blue",
  amber: "bg-amber-tint text-amber",
  red: "bg-red-tint text-red",
} as const;

export function Badge({ tone = "neutral", children }: { tone?: keyof typeof tones; children: React.ReactNode }) {
  return <span className={`inline-flex h-6 items-center rounded px-2 text-xs font-semibold ${tones[tone]}`}>{children}</span>;
}

export function Field({
  label,
  hint,
  htmlFor,
  children,
  className = "",
  required,
  error,
  optional,
  hideLabel,
}: {
  label: string;
  hint?: React.ReactNode;
  htmlFor?: string;
  children: React.ReactNode;
  className?: string;
  required?: boolean;
  optional?: boolean;
  error?: string;
  /** The label is still read out, just not shown (when a heading already says it). */
  hideLabel?: boolean;
}) {
  return (
    <div className={`space-y-1 ${className}`} data-error={error ? "true" : undefined}>
      <label htmlFor={htmlFor} className={hideLabel ? "sr-only" : "flex items-baseline gap-1 text-sm font-semibold"}>
        {label}
        {required && (
          <span className="text-red" aria-hidden>
            *
          </span>
        )}
        {required && <span className="sr-only">(required)</span>}
        {optional && <span className="text-xs font-normal text-muted">(optional)</span>}
      </label>
      {children}
      {error ? (
        <p id={htmlFor ? `${htmlFor}-error` : undefined} className="flex items-center gap-1 text-xs font-semibold text-red">
          {error}
        </p>
      ) : (
        hint && <p className="text-xs text-muted">{hint}</p>
      )}
    </div>
  );
}

export function EmptyRow({ cols, children }: { cols: number; children: React.ReactNode }) {
  return (
    <tr>
      <td colSpan={cols} className="px-4 py-10 text-center text-sm text-muted">
        {children}
      </td>
    </tr>
  );
}

export function TextLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="font-semibold text-blue hover:underline">
      {children}
    </Link>
  );
}

export const th = "px-4 py-2.5 text-left text-xs font-semibold uppercase tracking-wide text-muted";
export const td = "px-4 py-3 text-sm align-middle";

export const orderStatusLabel: Record<string, string> = {
  pending_payment: "Awaiting payment",
  paid: "Paid",
  packed: "Packed",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
  refunded: "Refunded",
};
export const orderStatusTone: Record<string, keyof typeof tones> = {
  pending_payment: "amber",
  paid: "blue",
  packed: "blue",
  shipped: "blue",
  delivered: "green",
  cancelled: "neutral",
  refunded: "red",
};
export const paymentLabel: Record<string, string> = {
  mtn_momo: "MTN MoMo",
  orange_money: "Orange Money",
  card: "Card",
  cash_on_delivery: "Purchase request",
};

/** Dates in Cameroon time. */
export function fmtDate(d: Date | string, withTime = true) {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "Africa/Douala",
    day: "numeric",
    month: "short",
    year: "numeric",
    ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}),
  }).format(new Date(d));
}
