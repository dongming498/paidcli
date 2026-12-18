# PaidCLI quickstart

PaidCLI is a starter kit for selling a command-line or agent tool. This page is the public quickstart. After purchase, unzip the kit and follow the steps below to get it running, connect your own Polar catalog, and build your first release.

## What you need

- **Node.js 20 or newer.** The kit has zero runtime dependencies and no build step.
- **A Polar organization.** Polar is the merchant of record and handles checkout, tax, receipts, license keys, files, and payouts. The free sandbox is enough for testing; production requires Polar's account review.
- **A place to host the static storefront.** GitHub Pages, Cloudflare Pages, Netlify, or any static host works.
- The kit ZIP and license key from your Polar purchase.

## 1. Unzip and verify

```sh
unzip paidcli-kit-1.0.0.zip -d paidcli-kit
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

You can also validate your downloaded archive before unzipping: `MANIFEST.txt` inside the ZIP lists the SHA-256 hash and size of every included file. The manifest for the current release is also summarized in the [changelog](../CHANGELOG.md).

## 2. Connect your Polar catalog

The kit ships with the live PaidCLI demo catalog so `upgrade`, `audit`, and the storefront work out of the box as a reference. For your own product, replace those values.

1. Create a **License Keys** benefit with three activations and customer self-service deactivation enabled. Copy its ID.
2. Create a **File Downloads** benefit and upload your built ZIP. Copy its ID.
3. Create a **one-time product** with both benefits attached, then create a **checkout link**. Copy the link.
4. Edit `src/product.js`:

   ```js
   export const PRODUCT = Object.freeze({
     // ...
     organizationId: 'YOUR_ORGANIZATION_ID',
     benefitId: 'YOUR_LICENSE_BENEFIT_ID',   // the License Keys benefit
     checkoutUrl: 'https://polar.sh/...',    // your checkout link
     useActivations: true,
     // ...
   });
   ```

The full walkthrough, including sandbox testing and production approval, is in [Polar setup](polar-setup.md). For a test run without editing the file, use the environment overrides:

```sh
PAIDCLI_API_BASE_URL=https://sandbox-api.polar.sh \
PAIDCLI_ORGANIZATION_ID=your-org-id \
PAIDCLI_BENEFIT_ID=your-benefit-id \
PAIDCLI_CHECKOUT_URL=https://sandbox.polar.sh/... \
node bin/paidcli.js audit . --json
```

Never put a Polar access token or webhook secret in `src/product.js` or anywhere in the CLI. The license flow uses only Polar's public customer-portal endpoints.

## 3. Run the demo flow

```sh
# Without a license: free preview, 2 checks visible
node bin/paidcli.js audit .

# Machine-readable preview for CI
node bin/paidcli.js audit . --json

# Open checkout
node bin/paidcli.js upgrade --print

# Activate a key on this device after purchase
node bin/paidcli.js license activate PAID-...
node bin/paidcli.js license status --json

# With a license: full report, all 10 checks and fixes
node bin/paidcli.js audit . --json

# Release the device
node bin/paidcli.js license deactivate --json
```

The cache lives in your OS user-config directory (`%APPDATA%\paidcli` on Windows, `~/Library/Application Support/paidcli` on macOS, `${XDG_CONFIG_HOME:-~/.config}/paidcli` on Linux). Set `PAIDCLI_HOME` to use a different directory, which is handy for testing multiple devices.

## 4. Make it yours

The paid kit contains the full guidance in `docs/customize.md`. The short version:

- Rename the binary in `package.json` and help text.
- Keep `src/core/` and `src/commands/license.js`. They implement activation, validation, bounded offline grace, revocation, local and remote deactivation, and JSON output.
- Replace the demo `src/commands/audit.js` with your own paid feature. Gate it like this:

```js
const entitlement = await manager.status();

if (!entitlement.licensed) {
  out.out('This feature requires Pro. Run `your-cli upgrade` to unlock it.');
  return 1;
}

// Your real value lives here.
```

`manager.status()` returns `licensed`, `plan`, `status`, `source`, and timing fields. It uses a fresh cache when possible, revalidates stale state online, falls back to a bounded offline grace window only for network failures, timeouts, 429, or 5xx responses, and removes the local license when Polar rejects it.

The bundled storefront template is the site in `site/`. Update the copy, price, checkout link (including the `$29` examples if you change price), terms, privacy page, and support links.

## 5. Package and deliver

```sh
npm test
node bin/paidcli.js audit . --json
npm run pack:kit
```

`npm run pack:kit` writes `release/paidcli-kit-<version>.zip` plus a `MANIFEST.txt` with SHA-256 checksums. The build is reproducible: the same inputs produce the same archive hash. It excludes `.env*`, `node_modules`, `.git`, `release`, coverage, and existing archives. Review the manifest before every upload.

Upload the ZIP to your Polar File Downloads benefit. Buyers then receive the download and license key automatically in the customer portal and confirmation email.

## 6. Go-live checklist

- [ ] `npm test` passes.
- [ ] Sandbox purchase works end to end with a test card; both key and ZIP are delivered.
- [ ] A fresh install shows the free preview; activating a key unlocks Pro.
- [ ] Three activations work; the fourth gets a clear error; deactivation frees a slot.
- [ ] A revoked key is denied at the next validation.
- [ ] Offline use shows a notice during grace and is denied after expiry.
- [ ] Your site's price, product name, license, refund policy, and support link match Polar.
- [ ] The production organization is approved for live payments.
- [ ] No access tokens, `.env` files, local license caches, or customer data are in the ZIP or repo.

## Public docs and support

- [Polar setup](polar-setup.md)
- [Security and licensing model](security.md)
- [Live storefront](https://dongming498.github.io/paidcli/)
- [Issues and support](https://github.com/dongming498/paidcli/issues)

The complete kit includes additional private guides: customization, a launch playbook, and templates for terms, refunds, and privacy. PaidCLI is an independent kit and is not affiliated with or endorsed by Polar.
