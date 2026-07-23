# Audit OS — Client Demo

A self-contained, fully clickable demo of the Audit Operations Platform.
**No backend, no database** — all data lives in memory and resets on refresh.
Built to *show* clients the product; it is not the live system.

## What it is (and isn't)

- **Is:** the real UI, running on realistic sample data (an Ethiopian audit
  firm with four engagements, workpapers mid-review, findings, tasks, and
  document requests). Every screen is clickable and the review chain is fully
  interactive.
- **Isn't:** a real system. Nothing is saved — refresh the page and it resets.
  Don't use it for actual audit work or sell it as live. The full-stack build
  (separate package) is what gets deployed for real use.

## Deploy it (pick one — both give you a shareable link)

### Vercel (easiest)
1. Push this folder to a GitHub repo (or use the Vercel CLI).
2. On vercel.com: New Project → import the repo → Deploy. No environment
   variables needed.
3. You get a URL like `audit-os-demo.vercel.app` to send to clients.

With the CLI instead:
```
npm i -g vercel
vercel        # from inside this folder, follow the prompts
```

### Netlify
1. New site → import the repo (or drag-drop after `npm run build`).
2. Build command: `npm run build`. Publish: handled by the Next.js plugin.
3. Deploy — you get a shareable URL.

### Run locally first (optional)
```
npm install
npm run dev
```
Open http://localhost:3000.

## What differs by role (this is the demo's main point)

| | Partner | Manager | Senior Auditor | Auditor |
|---|---|---|---|---|
| Sees | Whole firm | Whole firm | Only their engagements | Only their engagements |
| Nav items | 8 | 8 | 6 | 5 |
| Add clients / engagements | Yes | Yes | No | No |
| Assign tasks | Yes | Yes | No | No |
| Raise findings | Yes | Yes | Yes | No |
| Review workpapers | Yes | Yes | No | No |
| **Final approval** | **Yes** | No | No | No |

Switching roles genuinely changes the sidebar, the data, and the available
buttons — not just a heading.

## How to demo it to a client

1. On the login screen, **choose a role** — start as **Yonas Alemu (Auditor)**.
2. Go to **Workpapers → "Revenue — cut-off testing"** (or any submitted one).
   As the auditor, notice you *can't* approve it.
3. Click **Switch role** (bottom-left) and come back as **Selamawit Bekele
   (Partner)**. Now the **Approve** button appears. This is the core selling
   point: the system enforces who can do what in the review chain — no one
   skips a stage, a junior can't sign off their own work.
4. Walk through the **Dashboard** (it changes between partner and staff
   views), **Findings register**, **Tasks** board, and **Document requests**
   to show the breadth.

## Notes

- **Fonts** load from Google Fonts at build time; works on Vercel/Netlify and
  any machine with internet.
- The demo login has no passwords — it's a role picker on purpose, so clients
  can freely explore each perspective.
- PDF report downloads are placeholders here; the full system generates real
  formatted PDFs.
