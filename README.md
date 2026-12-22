<p align="center">
  <img src="./assets/mark.svg" width="72" height="72" alt="PaidCLI logo" />
</p>

<h1 align="center">PaidCLI</h1>

<p align="center"><strong>Ship the CLI. Skip the billing plumbing.</strong><br />
A production-ready starter kit for selling command-line and agent tools.</p>

<p align="center">
  <a href="https://www.creem.io/product/prod_3VlNM39O22SjZfMULZmWKz"><strong>Get PaidCLI on Creem — $29 USD once →</strong></a><br />
  <a href="https://paidcli.com/">Storefront</a> ·
  <a href="./docs/quickstart.md">Quickstart</a> ·
  <a href="./docs/creem-setup.md">Creem setup</a> ·
  <a href="./docs/security.md">Security model</a> ·
  <a href="https://github.com/dongming498/paidcli/issues">Issues</a>
</p>

![PaidCLI storefront](./assets/readme-hero.png)

## What it is

PaidCLI is a zero-runtime-dependency Node.js starter kit that adds the business layer to a CLI:

- **Creem checkout** through a product link and a static storefront.
- **License activation and validation** through Creem's public client license endpoints, which take the license key alone — no API key ships in the CLI.
- **Device activations** (three by default) using Creem license instances, with one-command device deactivation.
- **Bounded offline grace** (seven days by default) for offline users, with protection against extending grace by editing the cache.
- **Disabled, expired, and deactivated-aware** validation. Creem answers HTTP 200 even for inactive licenses, so the CLI checks key status, instance status, product ID, and store ID before granting Pro.
- **A real demo paid feature**: a 10-check launch audit for CLI packages, with two checks free and all ten plus fixes unlocked by Pro.
- **A responsive storefront template**: pricing, FAQ, terms, privacy, license, and an honest security note. No build step or trackers.
- **A dedicated refund policy page** and a real support email shown on the site, legal pages, and receipts.
- **37 offline tests** using a local, stateful Creem mock: activation limits, stale caches, disabled/expired keys, deactivated devices, grace expiry, tampering, wrong-product keys, JSON CLI flows, and more.
- **Release automation**: reproducible ZIP builder with a SHA-256 manifest, plus CI and tag-release workflows.
- **Plain-English docs**: Creem setup (sandbox to live), customization, security runbook, launch playbook, and terms/privacy/refund templates.

The complete source, tests, storefront template, and private guides are delivered as a ZIP through Creem after purchase. This public repository holds the storefront and the free evaluation docs.

## Who it is for

- Indie developers with a useful CLI or agent tool who want to charge for it without building checkout, licensing, and policy pages from scratch.
- Small teams that want to read, modify, and own the monetization code instead of renting a closed dashboard.
- Consultants who want a clean paid tier for tools they build for clients.
- **Sellers in mainland China** who need a merchant-of-record path that can pay out there: Creem lists China and pays individual sellers through Alipay.

It is **not** a promise of sales or passive income, a no-code app or full SaaS boilerplate, or server-side DRM. Client-side checks stop casual sharing; a determined user can patch JavaScript they control. The [security model](./docs/security.md) explains this plainly.

## What a buyer gets

| Layer | Included |
| --- | --- |
| CLI | `audit`, `upgrade`, and `license activate / status / deactivate` in human and `--json` modes |
| Licensing | Creem instance-based activation, periodic revalidation, device limits, disabled/expired/deactivated handling, seven-day bounded offline grace, local and remote deactivation |
| Customization | Single-file product configuration, environment overrides for test and live, documented gating patterns |
| Storefront | The template behind the live site: responsive HTML/CSS/JS, pricing, FAQ, terms, privacy, commercial license |
| Quality | 37 `node:test` tests with a local Creem mock; no account, network, or credentials needed |
| Delivery | Reproducible ZIP builder, manifest with SHA-256 for every file, CI matrix, tag-triggered GitHub Release workflow |
| Launch | Step-by-step Creem setup, security notes, launch playbook, terms/refund/privacy templates |

## What the demo looks like

After unzipping the kit (Node.js 20+):

```sh
npm test
# 37 tests, 37 pass, 0 fail

node bin/paidcli.js audit . --json
# Without a license: plan "free", 2 checks revealed, 8 locked

node bin/paidcli.js upgrade --print
# Prints your configured Creem product checkout URL

node bin/paidcli.js license activate <key>
node bin/paidcli.js license status --json
# {"licensed": true, "plan": "pro", ...}

node bin/paidcli.js audit . --json
# With Pro: plan "pro", all 10 checks, fixes for failures
```

On first activation the CLI calls Creem's public `activate` endpoint with the key and a device name, then stores the returned instance ID locally. Later checks use a fresh cache when possible; otherwise they call `validate` with the key and instance ID. Only network failures, timeouts, HTTP 429, and 5xx responses fall back to the offline grace window; a 404, a disabled or expired key, or a deactivated instance denies access and removes the local cache.

## Architecture

```text
paidcli-kit/
├─ bin/paidcli.js              # executable entrypoint
├─ src/cli.js                  # router, help, structured errors
├─ src/product.js              # the one file you configure
├─ src/commands/               # audit (demo), license, upgrade
├─ src/core/                   # args, output, store, Creem client, license manager, audit
├─ test/                       # 37 tests, one file per surface
├─ test-support/helpers.js     # local stateful Creem mock + project fixtures
├─ site/                       # storefront template
├─ docs/                       # setup, customization, security, launch
├─ scripts/package-release.mjs # reproducible ZIP builder with manifest
└─ .github/workflows/          # CI and tag-triggered release
```

## Public documentation

- **[Quickstart](./docs/quickstart.md)** — what buyers run first: verify, test, connect Creem, package, ship.
- **[Creem setup](./docs/creem-setup.md)** — create the product and license-key feature, upload and attach the ZIP, turn on public license checks, test in sandbox, go live; includes China payout details.
- **[Security and licensing model](./docs/security.md)** — no API key in the client, bounded offline grace, tamper limits, disabled/expired/deactivated handling, and what client-side licensing does not protect.
- **[License Policy Sandbox](https://paidcli.com/sandbox/)** — free interactive demo: adjust device limit and offline grace, test six scenarios, and copy the resulting policy JSON. No key or network call needed.
- **[CLI Launch Readiness Grader](https://paidcli.com/grader/)** — free 10-question self-assessment: score your CLI's launch basics, get a grade and priority fixes, copy the action list. Browser only; nothing leaves the page.
- **[Designing a license policy for CLI tools](https://paidcli.com/guides/license-policy.html)** — practical guide to device limits, bounded offline grace, tamper checks, revocation states, and a test matrix.
- **[All free tools](https://paidcli.com/tools/)** — one hub page for the sandbox, grader, and guide; shareable as a link-in-bio page.
- **[Printable CLI Launch Readiness Checklist (PDF)](https://paidcli.com/assets/cli-launch-readiness-checklist.pdf)** — two-page A4 checklist with all ten checks, grade bands, and space for priority fixes; downloadable from the grader and guide.
- **[Changelog](./CHANGELOG.md)** — release notes and archive checksums.
- **[Terms of service](https://paidcli.com/terms.html)**, **[Refund policy](https://paidcli.com/refund.html)**, and **[Privacy](https://paidcli.com/privacy.html)**.
- **Support:** email <1952281921@qq.com> or [open an issue](https://github.com/dongming498/paidcli/issues).

## Purchasing and delivery

Checkout is operated by [Creem](https://www.creem.io) as merchant of record. Creem handles payment, applicable tax, receipts, license keys, file delivery, and payouts. The price is $29 USD as a one-time purchase; the live price is always the one shown at checkout. If the kit does not work as described in its documentation, request a refund within 14 days by emailing <1952281921@qq.com> or through the issue tracker.

Credits: the kit was previously wired to Polar. It now uses Creem because Polar's payout country list does not include mainland China, while Creem supports China sellers (individuals paid via Alipay). PaidCLI is an independent product and is not affiliated with or endorsed by Creem. Customer support: <1952281921@qq.com>.

## Repository layout

```text
index.html, styles.css, app.js     # storefront served at https://paidcli.com/
terms.html, privacy.html, license.html, refund.html
assets/                            # logo, social preview, screenshots, self-hosted fonts + licenses
docs/                              # public evaluation and setup docs
LICENSE.md                         # commercial license for the PaidCLI Starter Kit
CHANGELOG.md
SECURITY.md
```

## License

The PaidCLI Starter Kit is sold under the [PaidCLI Commercial License](./LICENSE.md): one purchase covers unlimited own and client products; the kit source may not be resold or published as a template or competing product. The storefront and public docs in this repository are provided for evaluation; purchasing the kit grants the right to reuse the storefront template in your own products under that license.

## Contact

Email <1952281921@qq.com> or open an issue at <https://github.com/dongming498/paidcli/issues> for support or bug reports. Do not post license keys, payment details, or customer information in public issues.
