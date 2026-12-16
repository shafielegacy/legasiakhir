# Legasi Akhir 2027 · 1.0.0

Closed by default. Static site in site/ for /legasiakhir/. No payment, upload, receipt or source backend. Adapted event hero, poster and style from the approved 0.2.2 baseline. Separate review of pending session changes informed the choice of memory-only browser credentials and expiring server entries. No upstream PR applied.

## QA setup under the official owner only

1. Use the existing private Legasi Akhir 2027 spreadsheet and folder. In Extensions → Apps Script inspect for an existing bound project before creating one. Name it Legasi Akhir 2027. Install gas/Code.gs and manifest. No public Drive sharing.
2. Check Google Cloud for the dedicated project first. Create only if missing. Configure Google Auth Platform branding, testing audience and a Web OAuth client with exact JS origin https://shafielegacy.github.io (or isolated QA origin). Add approved testers. A dedicated origin is preferred before live use since other Pages apps share the host.
3. Script Properties only: SHEET = dedicated file ID, CLIENT = Web client ID, SECRET = unique random 32+ byte secret, ADMIN_SUB = verified official Google subject from the owner's identity profile, TEST_EMAIL = controlled lowercase participant address, MODE = QA. Leave QA_APPROVED absent. Never store token samples. QA_Peserta and QA_Audit are isolated from Peserta and Audit. Use synthetic names only. Changing SECRET changes owner keys.
4. Authorize spreadsheet, outbound Google key retrieval and mail scopes. Deploy a versioned Web app executing as owner with anonymous transport for OTP only after configuring QA. Every data request is authorized by the server. Check Apps Script BigInt, JWKS, locks and response redirects on real runtime. Google participants require Gmail or Workspace, other addresses use OTP. Five sends/hour/address, 50/hour total, 60s resend, five tries, 5 min code, 15 min OTP session. Cache eviction requires signing in again.
5. Set only public mode QA, client ID and dedicated /exec endpoint in site/config.js for QA. Publish only site/ to approved QA host. Verify browser traffic, Google and OTP for same test email, single QA row, access isolation, audit and official Google admin. Verify no live rows changed. Record URLs and deployment version privately. All real checks NOT VERIFIED. No public opening until explicit QA signoff. LIVE requires server MODE=LIVE and QA_APPROVED=yes and matching frontend mode.
6. Roll back by setting MODE=CLOSED, archiving deployment, restoring closed frontend and reverting the merge. Keep private audit and registration tabs intact.

## Tests

Run node test/portal.cjs from repo root. With Playwright and Chromium installed, run BROWSER_TEST=1 CHROME=/path/to/chromium node test/portal.cjs. Both passed in cloud with local mocks, synthetic RSA signatures, fake mail, test clock and in-memory sheets. Chromium routes intercept the site, mock GIS and POST. Poster loading and service worker excluded. No real Google consent, messages, spreadsheet registration or production deployment tested.
