/**
 * Shared building blocks for admin pages, in the same style as the dashboard:
 * navy hero banner with a gold glow, rounded-3xl stat cards, filter chips and a slide-in panel.
 */
import { useEffect, type ComponentType, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Search, X, type LucideIcon } from "lucide-react";
import { toWhatsAppDigits, whatsappUrl } from "@/lib/whatsapp";

export const money = (n: number) => `${Math.round(n).toLocaleString()} RWF`;

export function timeAgo(iso: string) {
  const s = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  if (s < 86400 * 7) return `${Math.floor(s / 86400)}d ago`;
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

export const fullDate = (iso: string) =>
  new Date(iso).toLocaleString("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });

/** WhatsApp chat link for a customer's number in any Rwandan format. */
export function waLink(phone: string, text?: string) {
  return whatsappUrl(toWhatsAppDigits(phone), text);
}

export function initials(name?: string | null) {
  const parts = (name || "?").trim().split(/\s+/);
  return ((parts[0]?.[0] || "?") + (parts[1]?.[0] || "")).toUpperCase();
}

/* ------------------------------------------------------------------ */

export function PageHero({
  eyebrow,
  title,
  children,
  icon: Icon,
  actions,
}: {
  eyebrow: string;
  title: string;
  children?: ReactNode;
  icon: LucideIcon;
  actions?: ReactNode;
}) {
  return (
    <div className="relative overflow-hidden rounded-3xl bg-navy p-6 text-white shadow-[var(--shadow-lift)] sm:p-8">
      <div className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full bg-accent/25 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 left-1/4 h-52 w-52 rounded-full bg-accent/10 blur-3xl" />
      <Icon className="pointer-events-none absolute -bottom-6 right-6 hidden h-40 w-40 text-white/[0.04] sm:block" strokeWidth={1.2} />

      <div className="relative flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
        <div className="max-w-xl">
          <p className="text-[11px] font-bold uppercase tracking-widest text-accent">{eyebrow}</p>
          <h1 className="mt-1.5 font-sans text-2xl font-bold tracking-tight sm:text-3xl">{title}</h1>
          {children && <div className="mt-2 text-sm leading-relaxed text-slate-300">{children}</div>}
        </div>
        {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
      </div>
    </div>
  );
}

export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  tone = "gold",
  loading,
}: {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  icon: ComponentType<{ className?: string }>;
  tone?: "gold" | "navy" | "green" | "amber" | "red" | "sand";
  loading?: boolean;
}) {
  const tones = {
    gold: "bg-accent/15 text-accent-dark",
    navy: "bg-navy text-accent",
    green: "bg-emerald-50 text-emerald-600",
    amber: "bg-amber-50 text-amber-600",
    red: "bg-red-50 text-red-500",
    sand: "bg-sand-strong text-slate-600",
  };
  return (
    <div className="card group flex items-start gap-4 !rounded-3xl p-5 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[var(--shadow-lift)] sm:p-6">
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-slate-600">{label}</p>
        {loading ? (
          <div className="skeleton mt-3 h-7 w-24" />
        ) : (
          <p className="mt-2 truncate text-2xl font-bold leading-tight tracking-tight text-slate-900">{value}</p>
        )}
        {hint && <p className="mt-1.5 truncate text-xs text-slate-500">{hint}</p>}
      </div>
      <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl transition-transform group-hover:scale-105 ${tones[tone]}`}>
        <Icon className="h-5 w-5" />
      </span>
    </div>
  );
}

export function StatGrid({ children }: { children: ReactNode }) {
  return <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-6 lg:grid-cols-4">{children}</div>;
}

/* ------------------------------------------------------------------ */

export function SearchInput({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) {
  return (
    <label className="flex w-full items-center rounded-full border border-line bg-card px-4 py-2.5 shadow-sm transition-all focus-within:border-accent focus-within:ring-4 focus-within:ring-accent/15 md:w-72">
      <Search className="h-4 w-4 shrink-0 text-slate-400" />
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full border-none bg-transparent px-2.5 text-sm text-slate-900 outline-none placeholder:text-slate-400"
      />
      {value && (
        <button type="button" onClick={() => onChange("")} aria-label="Clear search" className="text-slate-400 hover:text-slate-700">
          <X className="h-4 w-4" />
        </button>
      )}
    </label>
  );
}

export type FilterOption = { value: string; label: string; count?: number; dot?: string };

export function FilterChips({ options, value, onChange }: { options: FilterOption[]; value: string; onChange: (v: string) => void }) {
  return (
    <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 [scrollbar-width:none]">
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button key={o.value} type="button" onClick={() => onChange(o.value)} className={`chip !py-1.5 ${active ? "chip-active" : ""}`}>
            {o.dot && <span className={`h-2 w-2 rounded-full ${o.dot}`} />}
            {o.label}
            {o.count !== undefined && (
              <span className={`rounded-full px-1.5 text-[11px] font-bold ${active ? "bg-white/15 text-white" : "bg-sand-strong text-slate-500"}`}>{o.count}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export function Toolbar({ children }: { children: ReactNode }) {
  return <div className="mb-4 mt-8 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">{children}</div>;
}

export function EmptyState({ icon: Icon, title, text, action }: { icon: LucideIcon; title: string; text?: string; action?: ReactNode }) {
  return (
    <div className="card flex flex-col items-center !rounded-3xl px-6 py-16 text-center">
      <span className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-sand-strong text-slate-400">
        <Icon className="h-7 w-7" />
      </span>
      <p className="font-sans text-base font-semibold text-slate-800">{title}</p>
      {text && <p className="mt-1 max-w-sm text-sm text-slate-500">{text}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

/** Status pill that doubles as a select, so status changes in one click. */
export function StatusSelect({
  value,
  options,
  onChange,
  className = "",
}: {
  value: string;
  options: { value: string; label: string; style: string; dot: string }[];
  onChange: (v: string) => void;
  className?: string;
}) {
  const cur = options.find((o) => o.value === value);
  return (
    <span className={`relative inline-flex items-center rounded-full ring-1 ring-inset ${cur?.style ?? "bg-slate-50 text-slate-600 ring-slate-500/20"} ${className}`}>
      <span className={`pointer-events-none absolute left-2.5 h-1.5 w-1.5 rounded-full ${cur?.dot ?? "bg-slate-400"}`} />
      <select
        value={value}
        onClick={(e) => e.stopPropagation()}
        onChange={(e) => onChange(e.target.value)}
        aria-label="Change status"
        className="cursor-pointer appearance-none rounded-full bg-transparent py-1 pl-6 pr-3 text-xs font-semibold capitalize outline-none"
      >
        {!cur && <option value={value}>{value.replace(/_/g, " ")}</option>}
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </span>
  );
}

/* ------------------------------------------------------------------ */

/** Right-hand slide-in panel for record details. */
export function SidePanel({
  open,
  onClose,
  title,
  subtitle,
  children,
  footer,
}: {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  subtitle?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);

  if (!open) return null;
  return createPortal(
    <div className="fixed inset-0 z-50">
      <div className="overlay" onClick={onClose} />
      <aside
        role="dialog"
        aria-modal="true"
        className="absolute inset-y-0 right-0 flex w-full max-w-lg animate-slide-in-right flex-col bg-background shadow-2xl sm:m-3 sm:rounded-3xl sm:border sm:border-line"
      >
        <div className="flex items-start gap-3 border-b border-line-soft px-5 py-4 sm:px-6">
          <div className="min-w-0 flex-1">
            <h2 className="truncate font-sans text-lg font-bold tracking-tight text-slate-900">{title}</h2>
            {subtitle && <div className="mt-0.5 text-xs text-slate-500">{subtitle}</div>}
          </div>
          <button onClick={onClose} className="icon-btn" aria-label="Close">
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-6">{children}</div>
        {footer && <div className="flex flex-wrap gap-2 border-t border-line-soft px-5 py-4 sm:px-6">{footer}</div>}
      </aside>
    </div>,
    document.body,
  );
}

export function Section({ title, description, icon: Icon, children, action, id }: {
  title: string;
  description?: string;
  icon?: LucideIcon;
  children: ReactNode;
  action?: ReactNode;
  id?: string;
}) {
  return (
    <section id={id} className="card scroll-mt-24 !rounded-3xl p-5 sm:p-7">
      <div className="mb-6 flex items-start gap-3">
        {Icon && (
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-navy text-accent">
            <Icon className="h-5 w-5" />
          </span>
        )}
        <div className="min-w-0 flex-1">
          <h2 className="font-sans text-lg font-bold tracking-tight text-slate-900">{title}</h2>
          {description && <p className="mt-0.5 text-sm text-slate-500">{description}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

/** Large centered pop-up window for admin tools (Status, Manage). */
export function Modal({
  open,
  onClose,
  title,
  subtitle,
  icon: Icon,
  children,
  wide,
}: {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  subtitle?: ReactNode;
  icon?: LucideIcon;
  children: ReactNode;
  wide?: boolean;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);

  if (!open) return null;
  return createPortal(
    <div className="fixed inset-0 z-[90] flex items-end justify-center sm:items-center sm:p-4">
      <div className="overlay" onClick={onClose} />
      <div
        role="dialog"
        aria-modal="true"
        className={`relative flex max-h-[94dvh] w-full animate-pop-in flex-col overflow-hidden rounded-t-3xl border border-line bg-background shadow-2xl sm:rounded-3xl ${wide ? "max-w-6xl" : "max-w-3xl"}`}
      >
        <div className="relative flex items-center gap-3 overflow-hidden bg-navy px-5 py-4 text-white sm:px-6">
          <div className="pointer-events-none absolute -right-16 -top-20 h-48 w-48 rounded-full bg-accent/25 blur-3xl" />
          {Icon && (
            <span className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-accent text-navy shadow-lg shadow-accent/30">
              <Icon className="h-5 w-5" />
            </span>
          )}
          <div className="relative min-w-0 flex-1">
            <h2 className="truncate font-sans text-lg font-bold tracking-tight">{title}</h2>
            {subtitle && <div className="truncate text-xs text-slate-300">{subtitle}</div>}
          </div>
          <button onClick={onClose} className="relative rounded-full p-2 text-white/70 transition-colors hover:bg-white/10 hover:text-white" aria-label="Close">
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto">{children}</div>
      </div>
    </div>,
    document.body,
  );
}
