export function Tick({ color = "currentColor" }: { color?: string }) {
  return (
    <svg viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path
        d="M4 10.5L8 14.5L16 5.5"
        stroke={color}
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function StatusBadge({
  status,
}: {
  status: "verified" | "pending" | "risk" | "info";
}) {
  const labels: Record<string, string> = {
    verified: "Reviewed",
    pending: "Pending review",
    risk: "Needs attention",
    info: "In progress",
  };
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium"
      style={{
        background: `var(--${status}-bg)`,
        color: `var(--${status})`,
      }}
    >
      {status === "verified" && (
        <span className="tick" style={{ color: "var(--verified)" }}>
          <Tick />
        </span>
      )}
      {labels[status]}
    </span>
  );
}
