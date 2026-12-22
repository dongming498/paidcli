# License Policy Sandbox — PaidCLI Lab

A static, zero-dependency interactive demo: move the **device limit** and **offline grace** sliders, click a scenario, and see what your CLI user would experience under PaidCLI's license rules — Pro or Free.

> Interactive simulation. Runs entirely in your browser. No license key or network call needed.
> This page does **not** validate a real license and does **not** call Creem. The PaidCLI Starter Kit ships the real implementation.

## Files

| File | Purpose |
| --- | --- |
| `index.html` | Page structure (header, hero, controls, terminal, policy JSON, CTA, footer) |
| `styles.css` | Responsive dark ink + lime styling (two columns on desktop, single column ≤ 760 px) |
| `app.js` | DOM controller; renders everything from `window.LicensePolicy` using `textContent` only |
| `logic/policy.js` | UMD pure policy engine (Node `require` + browser global) — not modified by the UI work |
| `test/policy.test.js` | Node assertions for the engine — **owned by the lead controller; tests will be added/updated there** |

## How to open it

Double-click `index.html`, or serve the folder locally:

```powershell
python -m http.server 8000   # then open http://localhost:8000/
```

No build step, no npm install, no external libraries, no analytics, no network requests.

## How to run the tests

The engine tests are a self-contained Node script (no dependencies):

```powershell
node test/policy.test.js
```

It prints the number of tests passed and exits `0` on success. The test file is supplied and maintained by the lead controller; the UI files here do not depend on it.

## What the UI does

- Two sliders: **Device limit** 1–5 (default 3) and **Offline grace** 1–14 days (default 7).
- Six scenario buttons generated from `LicensePolicy.SCENARIOS`; the active one is highlighted, and each button shows a Pro/Free hint for the current policy.
- A simulated terminal (`~/yourtool — zsh`) showing the engine's `lines`, plus a Pro/Free verdict badge, `headline`, `explanation`, and plan/status/exit metadata. The result panel is `aria-live="polite"`.
- A "Take the policy with you" card with the pretty-printed `policyToJson` output and a **Copy policy JSON** button (Clipboard API with a `textarea` + `execCommand` fallback; shows `Copied ✓` for ~1.6 s, or a graceful failure message).
- Keyboard support: sliders and buttons are native controls; arrow keys / Home / End move through the scenario list.

## Assets and fallbacks

- `styles.css` optionally imports `../assets/fonts/fonts.css`; if that file is missing (local sandbox), the system font stacks in `:root` are used and nothing breaks.
- The header mark uses `../assets/mark.svg`; if it fails to load, `app.js` swaps in a text badge.
- When copying files into `https://paidcli.com/sandbox/`, keep the relative paths (`./logic/policy.js`, `./app.js`, `../assets/...`).

## Limitations

- Policy-level simulation only: it mirrors PaidCLI v1.2.0 behavior at a rule level, not network or license-validation code.
- Terminal lines are illustrative; no real license key appears anywhere, and no request leaves the browser.
- Copy-to-clipboard depends on browser permissions; the page degrades to a manual-selection message instead of failing.
