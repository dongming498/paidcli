# PaidCLI quickstart

PaidCLI is a starter kit for selling a command-line or agent tool. This page is the public quickstart. After purchase, unzip the kit and follow the steps below to get it running, connect your own Creem catalog, and build your first release.

## What you need

- **Node.js 20 or newer.** The kit has zero runtime dependencies and no build step.
- **A Creem store.** Creem is the merchant of record and handles checkout, tax, receipts, license keys, files, and payouts. The free sandbox is enough for testing; live payments require Creem's seller verification (KYC or KYB) and a payout account. For individuals in mainland China, Creem lists Alipay as the payout method.
- **A place to host the static storefront.** GitHub Pages, Cloudflare Pages, Netlify, or any static host works.
- The kit ZIP and license key from your Creem purchase.

## 1. Unzip and verify

```sh
unzip paidcli-kit-1.1.1.zip -d paidcli-kit
cd paidcli-kit

# Run the offline test suite (37 tests, local mock only)
npm test

# Check the binary
node bin/paidcli.js --help
node bin/paidcli.js --version

# Audit the kit itself: 10/10 checks, 100/100
node bin/paidcli.js audit .
```

`npm test` runs the tests in separate processes. If your environment blocks child processes, use `npm run test:single` to run the same suite in one process.

You can also validate your downloaded archive before unzipping: `MANIFEST.txt` inside the ZIP lists the SHA-256 hash and size of every included file. The manifest for the current release is summarized in the [changelog](../CHANGELOG.md).

## 2. Connect your Creem catalog

The kit ships with the PaidCLI sandbox catalog so `upgrade`, `audit`, and the storefront work out of the box as a reference. For your own product, replace those values in `src/product.js`.

1. In Creem (dashboard or API), create a one-time product: price `2900` in cents for $29.00 USD, currency `USD`, tax category `digital-goods-service`, with a **licenseKey** feature with `activation_limit: 3` and `expiry: null`.
2. Upload your built ZIP to Creem (`POST /v1/files` → upload the bytes → `POST /v1/files/{id}/confirm`), then attach it as a **file** feature on the product.
3. In the product's **Delivery** section, turn on **“Let apps check keys without an API key”**. It starts off and must be enabled separately in test mode and in live mode.
4. Copy the store ID (`sto_...`), product ID (`prod_...`), and product checkout URL into `src/product.js`:

   ```js
   export const PRODUCT = Object.freeze({
     // ...
     apiBaseUrl: 'https://api.creem.io',        // test: https://test-api.creem.io
     storeId: 'sto_YOUR_STORE',
     productId: 'prod_YOUR_PRODUCT',
     checkoutUrl: 'https://www.creem.io/payment/prod_YOUR_PRODUCT',
     // ...
   });
   ```

The full walkthrough — with request payloads, sandbox testing, live-mode steps, and China payout details — is in [Creem setup](creem-setup.md). For a test run without editing the file, use the environment overrides:

```sh
PAIDCLI_API_BASE_URL=https://test-api.creem.io \
PAIDCLI_STORE_ID=sto_your_store \
PAIDCLI_PRODUCT_ID=prod_your_product \
PAIDCLI_CHECKOUT_URL=https://www.creem.io/test/product/prod_your_product \
node bin/paidcli.js audit . --json
```

Never put a Creem API key or webhook secret in `src/product.js` or anywhere in the CLI. The license flow uses only Creem's public `/v1/client/licenses/*` endpoints, which take the license key alone.

## 3. Run the demo flow

```sh
# Without a license: free preview, 2 checks visible
node bin/paidcli.js audit .

# Machine-readable preview for CI
node bin/paidcli.js audit . --json

# Print the configured checkout URL
node bin/paidcli.js upgrade --print

# Activate a key on this device after purchase
node bin/paidcli.js license activate <key>
node bin/paidcli.js license status --json

# With a license: full report, all 10 checks and fixes
node bin/paidcli.js audit . --json

# Release the device
node bin/paidcli.js license deactivate --json
```

The cache lives in your OS user-config directory (`%APPDATA%\paidcli` on Windows, `~/Library/Application Support/paidcli` on macOS, `${XDG_CONFIG_HOME:-~/.config}/paidcli` on Linux). Set `PAIDCLI_HOME` to use a different directory, which is handy for testing multiple devices.

Every first activation creates a new Creem device instance, even with the same device name. The CLI stores the returned instance ID and refuses a second local `activate` while a license is already active, so it does not waste slots.

## 4. Make it yours

The paid kit contains the full guidance in `docs/customize.md`. The short version:

- Rename the binary in `package.json` and help text.
- Keep `src/core/` and `src/commands/license.js`. They implement activation, validation, bounded offline grace, disabled/expired/deactivated handling, wrong-product rejection, local and remote deactivation, and JSON output.
- Replace the demo `src/commands/audit.js` with your own paid feature. Gate it like this:

```js
const entitlement = await manager.status();

if (!entitlement.licensed) {
  out.out('This feature requires Pro. Run `your-cli upgrade` to unlock it.');
  return 1;
}

// Your real value lives here.
```

`manager.status()` returns `licensed`, `plan`, `status`, `source`, and timing fields. It uses a fresh cache when possible, revalidates stale state online, falls back to a bounded offline grace window only for network failures, timeouts, 429, or 5xx responses, and removes the local license when Creem says the key, device instance, or product is not active.

The bundled storefront template is the site in `site/`. Update the copy, price, checkout link, terms, privacy page, and support/legal links.

## 5. Package and deliver

```sh
npm test
node bin/paidcli.js audit . --json
npm run pack:kit
```

`npm run pack:kit` writes `release/paidcli-kit-<version>.zip` containing `MANIFEST.txt` with a SHA-256 checksum for every file. The build is reproducible: the same inputs produce the same archive hash. It excludes `.env*`, `node_modules`, `.git`, `release`, coverage, and existing archives. Review the manifest before every upload.

Upload the ZIP to Creem and confirm it, then attach the confirmed file ID to the product as a `file` feature. Buyers then receive the download and license key on Creem's confirmation page, in their receipt, and in the customer portal.

## 6. Go-live checklist

- [ ] `npm test` passes and the kit audits at 100/100.
- [ ] A sandbox purchase works with Creem's test card `4111 1111 1111 1111`; both the key and ZIP are delivered.
- [ ] **“Let apps check keys without an API key”** is on for the product in the matching environment.
- [ ] A fresh install shows the free preview; activating a key unlocks Pro.
- [ ] Three activations work; the fourth gets a clear error; deactivation frees a slot.
- [ ] A disabled or expired key is denied at the next validation; a deactivated device is denied even though Creem returns HTTP 200.
- [ ] Offline use shows a notice during grace and is denied after expiry.
- [ ] Your site's price, product name, license, refund policy, and support email match Creem, and the site uses your own custom domain (Creem does not accept `github.io` or other free hosting subdomains).
- [ ] Your live Creem account is verified, live mode has its own product, file feature, license switch, and link, and any preview notices have been removed.
- [ ] No API keys, `.env` files, local license caches, or customer data are in the ZIP or repo.

## Public docs and support

- [Creem setup](creem-setup.md)
- [Security and licensing model](security.md)
- [Live storefront](https://dongming498.github.io/paidcli/)
- [Issues and support](https://github.com/dongming498/paidcli/issues)

The complete kit includes additional private guides: customization, a launch playbook, and templates for terms, refunds, and privacy. PaidCLI is an independent kit and is not affiliated with or endorsed by Creem.
