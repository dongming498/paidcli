# CLI Launch Readiness Grader — PaidCLI Lab

Free, zero-dependency static self-assessment for developers who sell CLI or agent tools. Answer ten yes/no questions; get a readiness score, a grade, and the fixes to prioritize before launch.

**Live target:** https://paidcli.com/grader/ (deployed by DSH from `paidcli-public/grader/`).

## Files

- `index.html` — semantic page structure, local fonts, no third-party requests.
- `styles.css` — PaidCLI Lab dark/lime editorial style, desktop two-column layout, mobile single-column with score card first.
- `logic/grader.js` — pure UMD logic (browser `window.PaidCLIGrader`, Node `require`): `CHECKS`, `DEFAULT_CHECKED`, `GRADE_BANDS`, `normalize`, `evaluate`, `formatActionList`.
- `app.js` — DOM rendering, checkbox toggles, reset sample/clear all, accessible copy-to-clipboard with `execCommand` fallback.
- `test/grader.test.js` — Node test suite (9 tests).
- `assets/fonts/` — local Instrument Serif, Inter, JetBrains Mono (OFL).

## Scoring

- 10 checks; each checked item = 10 points; score 0–100.
- Grade bands: A 90–100, B 75–89, C 60–74, D 40–59, F 0–39.
- Default sample: 6/10 checked = 60/100, Grade C, 4 priority fixes (Supported runtime declared, Buyer/contributor docs, Release automation, Publishing boundaries).
- `Reset sample` returns to the 6-checked sample; `Clear all` sets 0/100 Grade F.

## Run & test locally

Open `index.html` in a browser (works from `file://`), or serve the folder with any static server. Pure logic tests:

```powershell
node paidcli-growth-lab/grader/test/grader.test.js
```

Result at build time: **9 tests passed, 0 failed**.

Browser QA (`paidcli-growth-lab/qa/qa-grader.mjs`, headless Edge + Playwright, local HTTP): **19/19 checks passed** — default state, toggling all checks to 100/A, Clear all to 0/F, clipboard action list, keyboard Space toggle, desktop 1440px and mobile 390px no horizontal overflow, mobile score card before quiz, no console/page errors, CTA links and disclosure. Screenshots: `paidcli-growth-lab/qa/grader-desktop.png`, `grader-desktop-100.png`, `grader-mobile.png`; machine-readable results: `qa-grader-results.json`.

## Honest boundaries

- This grader is a **self-assessment**: it does not read a repository, run a CLI, inspect package metadata, or send answers anywhere. It is not the actual CLI audit.
- The real 10-check audit, concrete fixes, JSON output for CI, Creem checkout, licensing, device limits and offline grace ship in **PaidCLI Starter Kit — $29 one time** (https://www.creem.io/product/prod_3VlNM39O22SjZfMULZmWKz).
- Related free demo: License Policy Sandbox — https://paidcli.com/sandbox/.
- No fake customer counts, reviews, or revenue. Footer says `Made with AI assistance`.
- Built locally by DSH after the AgentHub MiniMax build job failed due to a network connection termination (`mcode exec failed: The run failed: terminated`) on the campus network. No Codex or Antigravity was used. The brief is at `paidcli-growth-lab/brief/grader-build.md`.
