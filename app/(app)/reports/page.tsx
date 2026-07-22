"use client";
import { useState } from "react";
import { apiDownload } from "@/lib/api";
import { Card, Button } from "@/app/components/ui";

const REPORTS = [
  { path: "/api/reports/findings-register", label: "Findings register", desc: "Every finding across the firm, ordered by severity", file: "findings-register.pdf" },
  { path: "/api/reports/outstanding-requests", label: "Outstanding document requests", desc: "What clients still owe, by due date", file: "outstanding-requests.pdf" },
  { path: "/api/reports/team-workload", label: "Team workload", desc: "Open vs completed tasks per staff member", file: "team-workload.pdf" },
];

export default function ReportsPage() {
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function download(path: string, file: string) {
    setBusy(path);
    setError(null);
    try {
      const blob = await apiDownload(path);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = file;
      a.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Download failed");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="mb-1 text-2xl" style={{ fontFamily: "var(--font-display)" }}>Reports</h1>
      <p className="mb-8 text-sm" style={{ color: "var(--text-muted)" }}>
        Structured PDF exports, generated on demand
      </p>

      <div className="flex flex-col gap-3">
        {REPORTS.map((r) => (
          <Card key={r.path} className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium">{r.label}</p>
              <p className="text-xs" style={{ color: "var(--text-muted)" }}>{r.desc}</p>
            </div>
            <Button size="sm" disabled={busy === r.path} onClick={() => download(r.path, r.file)}>
              {busy === r.path ? "Generating…" : "Download PDF"}
            </Button>
          </Card>
        ))}
      </div>
      {error && <p className="mt-4 text-sm" style={{ color: "var(--risk)" }}>{error}</p>}
      <p className="mt-6 text-xs" style={{ color: "var(--text-faint)" }}>
        In this demo the downloads are placeholders. The full system generates
        real, formatted PDF reports from live engagement data.
      </p>
    </div>
  );
}
