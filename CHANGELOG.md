# Changelog

## v1.2.0 — 2026-12-19

### Changed

- **Live production defaults.** `src/product.js` now points to the Creem live API (`https://api.creem.io`), live store `sto_r60khBiXXPZJIWWoqaXdf`, live product `prod_3VlNM39O22SjZfMULZmWKz`, and checkout <https://www.creem.io/product/prod_3VlNM39O22SjZfMULZmWKz>. All seven storefront purchase links use the live product; JSON-LD availability is `InStock`.
- **Custom domain.** The storefront canonical, Open Graph, Twitter, sitemap, robots, README, and docs now use **https://paidcli.com/**; GitHub Pages serves the site at the apex domain with `www` CNAME to `dongming498.github.io`.
- Storefront preview banner and FAQ entry about sandbox mode removed; storefront pages show v1.2.0.
- Version bumped to 1.2.0 in `package.json`, `src/product.js`, CLI output, tests, docs, and storefront.
- Documentation now describes the shipped defaults as the PaidCLI live catalog, with live-vs-test guidance retained.

### Release artifact

- File: `paidcli-kit-1.2.0.zip`
- Size: 432,169 bytes (52 files including `MANIFEST.txt`)
- SHA-256: `73b6a52c5549a973b4294c1a2e521c321e9322bbdd6b28c6c90767766a525745`
- Creem live file ID: `file_5VRmhVdF2LcetniOsHYmmf`, attached to live product `prod_3VlNM39O22SjZfMULZmWKz` (license feature `12afe316-c335-4356-a5b4-e18486450d90`, file feature `1f727056-8ffe-4dfe-b17d-e560d8f69248`).
- Tested: 37/37 tests pass, source and extracted archive audit at 100/100; live ZIP differs from the earlier sandbox delivery only in live configuration/docs/domain updates.

### Launch status

- Storefront: <https://paidcli.com/> on GitHub Pages.
- Creem review: first submission returned `Changes requested — inaccessible website` because `paidcli.com` was still on registry `client hold`. The domain is now active and resolves; the site is being submitted for re-review. **Live payments remain disabled until Creem approves the account.**

## v1.1.1 — 2026-12-18

### Added

- Dedicated **Refund Policy** page (`refund.html`) with clear 14-day refund terms, request steps, Creem processing, and chargeback guidance.
- Public support email **1952281921@qq.com** shown on the storefront footer, contact links, FAQ, terms, privacy, license, refund policy, and README. The site shows the same contact used for Creem seller details.
- Support and refund links in the legal footer navigation on the storefront pages.

### Changed

- Version bumped to 1.1.1 in `package.json`, `src/product.js`, CLI output, storefront, and docs.
- Quoted and public support instructions now reference the support email as well as GitHub Issues.

### Release artifact

- File: `paidcli-kit-1.1.1.zip`
- Size: 432,140 bytes (52 files including `MANIFEST.txt`)
- SHA-256: `529b633faeb93eae8873e314568011fd4db0d95139abe6872e1a38cd5d60230b`
- Creem sandbox file ID: `file_NQpZakbgmrmQp9i6px31J`, attached to sandbox product `prod_1dHGdrk2M3VIaCdfhVdJv4` in place of v1.1.0.

### Verification and live status

- 37/37 tests pass; extracted archive passes 37/37 and the self-audit scores 100/100.
- The Creem sandbox store has been claimed and renamed **PaidCLI2**. The test-mode product now shows “PaidCLI2” as the provider on the checkout page.
- The product switch **“允许应用在没有 API 密钥的情况下检查密钥”** (let apps check keys without an API key) was enabled and saved in test mode on 2026-12-18.
- **Not live yet:** Creem seller verification (KYC, China/Alipay individual payout), live mode product/file/license switch, custom domain, and real payments. The storefront keeps a preview notice until those are complete.

## v1.1.0 — 2026-12-18

**Creem edition.** The kit's monetization layer moved from Polar to Creem so sellers in mainland China have a payout route: Creem's payout list includes China, with individual sellers paid via Alipay. No customer had purchased the previous prelaunch build; it was replaced before launch.

### Changed

- License client now uses Creem's public `/v1/client/licenses/activate`, `/validate`, and `/deactivate` endpoints. It sends the license key and device instance ID only; no API key ships in the CLI.
- `src/product.js` now configures `apiBaseUrl`, `storeId`, `productId`, and `checkoutUrl`. Shipped defaults point at the PaidCLI Creem sandbox store.
- Environment overrides renamed to `PAIDCLI_STORE_ID` and `PAIDCLI_PRODUCT_ID`; API base and checkout overrides remain.
- License handling uses Creem license instances (`instanceId`), checks HTTP 200 statuses explicitly (`active`, instance `active`, matching `product_id` and `store_id`), and releases a slot if activation returns a key for the wrong product.
- Storefront, README, setup/security/launch guides, and legal templates now describe Creem checkout, file features, license-key features, and the “Let apps check keys without an API key” switch.
- Public docs now include the Creem setup guide, including mainland China payout details: individual payouts via Alipay (50,000 CNY per payout; roughly 300,000–600,000 CNY per year), business payouts via local bank account.

### Included

- Node.js 20+ CLI with zero runtime dependencies and no build step.
- Commands: `audit`, `upgrade`, `license activate`, `license status`, `license deactivate`, `version`, `help`.
- Demo launch audit: ten checks for CLI packages, two visible in the free preview, all ten and fixes with Pro.
- Human-readable and `--json` output; consistent exit codes; global `--no-color` and `NO_COLOR` support.
- Responsive storefront template with pricing, FAQ, terms, privacy, and commercial license pages; self-hosted fonts.
- 37 tests using Node's built-in test runner and a local stateful Creem mock.
- Reproducible ZIP builder (`npm run pack:kit`) with SHA-256 manifest.
- CI matrix for Node 20/22/24 on Linux plus Windows and macOS; tag-triggered GitHub Release workflow.
- Guides: Creem setup, customization, security and licensing model, launch playbook, terms/privacy/refund templates.
- Commercial license for unlimited own and client products; no resale of the kit source as a template.

### Release artifact

- File: `paidcli-kit-1.1.0.zip`
- Size: 429,228 bytes (51 files including `MANIFEST.txt`)
- SHA-256: `e8fe47473fc7237508349fd541d4f6a6ed05125ec6b58bf477ccf85359b8d59b`

The same inputs rebuild to the same archive hash. The ZIP is stored in the Creem sandbox as file `file_4WZU5ieVHytWfeNaeX9mLs` and attached to sandbox product `prod_1dHGdrk2M3VIaCdfhVdJv4`.

### Sandbox catalog (test mode, not yet live)

- Store: `sto_r60khBiXXPZJIWWoqaXdf` (unclaimed sandbox; claim at <https://creem.io/claim> before 2026-12-25)
- Product: `prod_1dHGdrk2M3VIaCdfhVdJv4` — $29 USD one-time, `digital-goods-service`
- Checkout preview: <https://www.creem.io/test/product/prod_1dHGdrk2M3VIaCdfhVdJv4>
- Features: `licenseKey` (3 device activations, no expiry) and `file` (`paidcli-kit-1.1.0.zip`)
- **Not yet live:** seller verification, live API key, live product/file/link, and the product's client-license switch still need the human store owner. Checkout is test mode until then.
