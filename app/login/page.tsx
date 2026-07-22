"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { apiLogin } from "@/lib/api";
import { DEMO_USERS } from "@/lib/demoData";
import { ThemeToggle } from "@/app/components/ThemeToggle";
import { Tick } from "@/app/components/Tick";

const ROLE_BLURB: Record<string, string> = {
  partner: "Firm-wide overview, final sign-off authority",
  manager: "Assigns work, reviews and returns workpapers",
  senior_auditor: "Prepares and reviews junior work",
  auditor: "Prepares workpapers and completes tasks",
};

export default function DemoLoginPage() {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);

  async function pick(email: string) {
    setBusy(email);
    const data = await apiLogin(email);
    sessionStorage.setItem("accessToken", data.accessToken);
    sessionStorage.setItem("demoUser", JSON.stringify(data.user));
    sessionStorage.setItem("user", JSON.stringify(data.user));
    router.push("/dashboard");
  }

  return (
    <div className="flex min-h-screen items-center justify-center px-4" style={{ background: "var(--bg)" }}>
      <div className="absolute top-6 right-6"><ThemeToggle /></div>

      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-11 w-11 items-center justify-center rounded-xl" style={{ background: "var(--verified-bg)" }}>
            <span className="tick h-5 w-5" style={{ color: "var(--verified)" }}><Tick /></span>
          </div>
          <h1 className="text-2xl" style={{ fontFamily: "var(--font-display)", color: "var(--text-primary)" }}>Audit OS</h1>
          <p className="mt-1 text-sm" style={{ color: "var(--text-muted)" }}>
            Interactive demo — choose a role to explore as
          </p>
        </div>

        <div className="flex flex-col gap-2">
          {DEMO_USERS.map((u) => (
            <button
              key={u.email}
              onClick={() => pick(u.email)}
              disabled={busy !== null}
              className="rounded-xl border p-4 text-left transition-colors hover:border-[var(--verified)] disabled:opacity-60"
              style={{ background: "var(--surface)", borderColor: "var(--border)" }}
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-semibold" style={{ color: "var(--text-primary)" }}>{u.full_name}</p>
                  <p className="text-xs capitalize" style={{ color: "var(--text-muted)" }}>{u.role.replace(/_/g, " ")}</p>
                </div>
                <span className="text-xs" style={{ color: "var(--verified)" }}>
                  {busy === u.email ? "Entering…" : "Explore →"}
                </span>
              </div>
              <p className="mt-2 text-xs" style={{ color: "var(--text-faint)" }}>{ROLE_BLURB[u.role]}</p>
            </button>
          ))}
        </div>

        <p className="mt-6 text-center text-xs" style={{ color: "var(--text-faint)" }}>
          Demo data resets when you refresh. To see the review chain in action, try
          approving a workpaper as the Auditor (you can&apos;t) then as the Partner (you can).
        </p>
      </div>
    </div>
  );
}
