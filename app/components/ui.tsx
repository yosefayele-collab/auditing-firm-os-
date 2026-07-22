import { Tick } from "./Tick";

type StatusTone = "verified" | "pending" | "risk" | "info" | "neutral";

// Maps any domain status string to a visual tone + label.
export function toneForWorkpaper(status: string): StatusTone {
  switch (status) {
    case "approved": return "verified";
    case "reviewed": return "verified";
    case "in_review": return "pending";
    case "submitted": return "pending";
    case "needs_changes": return "risk";
    case "draft": return "neutral";
    default: return "info";
  }
}

export function toneForSeverity(severity: string): StatusTone {
  switch (severity) {
    case "critical": return "risk";
    case "high": return "risk";
    case "medium": return "pending";
    case "low": return "verified";
    default: return "neutral";
  }
}

export function toneForTask(status: string): StatusTone {
  switch (status) {
    case "completed": return "verified";
    case "needs_changes": return "risk";
    case "waiting_for_review": return "pending";
    case "waiting_for_client": return "info";
    case "in_progress": return "info";
    default: return "neutral";
  }
}

const toneVar: Record<StatusTone, { bg: string; fg: string }> = {
  verified: { bg: "var(--verified-bg)", fg: "var(--verified)" },
  pending: { bg: "var(--pending-bg)", fg: "var(--pending)" },
  risk: { bg: "var(--risk-bg)", fg: "var(--risk)" },
  info: { bg: "var(--info-bg)", fg: "var(--info)" },
  neutral: { bg: "var(--surface-raised)", fg: "var(--text-muted)" },
};

export function Badge({
  tone,
  label,
  showTick = false,
}: {
  tone: StatusTone;
  label: string;
  showTick?: boolean;
}) {
  const c = toneVar[tone];
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium whitespace-nowrap"
      style={{ background: c.bg, color: c.fg }}
    >
      {showTick && tone === "verified" && (
        <span className="tick h-3 w-3" style={{ color: c.fg }}>
          <Tick />
        </span>
      )}
      {label.replace(/_/g, " ")}
    </span>
  );
}

export function Card({
  children,
  className = "",
  onClick,
}: {
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
}) {
  return (
    <div
      onClick={onClick}
      className={`rounded-2xl border p-5 ${onClick ? "cursor-pointer transition-colors hover:border-[var(--verified)]" : ""} ${className}`}
      style={{ background: "var(--surface)", borderColor: "var(--border)" }}
    >
      {children}
    </div>
  );
}

export function Button({
  children,
  onClick,
  variant = "primary",
  disabled = false,
  type = "button",
  size = "md",
}: {
  children: React.ReactNode;
  onClick?: () => void;
  variant?: "primary" | "ghost" | "danger";
  disabled?: boolean;
  type?: "button" | "submit";
  size?: "sm" | "md";
}) {
  const base =
    "rounded-lg font-medium transition-opacity disabled:opacity-50 disabled:cursor-not-allowed";
  const sizing = size === "sm" ? "px-3 py-1.5 text-xs" : "px-4 py-2 text-sm";
  const styles: Record<string, React.CSSProperties> = {
    primary: { background: "var(--verified)", color: "var(--bg)" },
    ghost: { background: "transparent", color: "var(--text-muted)", border: "1px solid var(--border)" },
    danger: { background: "var(--risk-bg)", color: "var(--risk)" },
  };
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`${base} ${sizing}`}
      style={styles[variant]}
    >
      {children}
    </button>
  );
}

export function EmptyState({ message, action }: { message: string; action?: React.ReactNode }) {
  return (
    <div
      className="rounded-2xl border border-dashed p-10 text-center"
      style={{ borderColor: "var(--border)" }}
    >
      <p className="text-sm" style={{ color: "var(--text-muted)" }}>{message}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-medium" style={{ color: "var(--text-muted)" }}>
        {label}
      </span>
      {children}
    </label>
  );
}

const inputClass = "w-full rounded-lg border px-3 py-2 text-sm outline-none";
const inputStyle: React.CSSProperties = {
  background: "var(--surface-raised)",
  borderColor: "var(--border)",
  color: "var(--text-primary)",
};

export function TextInput(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={inputClass} style={inputStyle} />;
}

export function TextArea(props: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea {...props} className={inputClass} style={inputStyle} rows={4} />;
}

export function Select(props: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return <select {...props} className={inputClass} style={inputStyle} />;
}
