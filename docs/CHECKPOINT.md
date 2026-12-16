# Legasi Akhir 2027 checkpoint

The event portal continues from the closed `portal-qa` implementation at `2c50e22`. Its source baseline is SL EventHub 0.2.2 (`ede5328`). The source branch containing storage and roster changes (`be23d98`) was reviewed separately. Public configuration remains CLOSED.

The built-in Node suite verified signed claims, role checks, OTP expiry and replay, rate limits, registration and deduplication, Google lookup, and participant data isolation against local fixtures. CI runs the built-in suite on changes to `portal-qa` and pull requests targeting either tracked branch.

Before release, verify the dedicated Drive folder and spreadsheet, bound Apps Script, and existing Cloud project under the official account. Keep configuration, signing secrets and participant records out of Git. Verify the Google and OTP flows on the real deployment with a controlled participant mailbox, confirm registration writes only to the dedicated spreadsheet, and verify Google-only access for the official admin. The current implementation requires live Apps Script compatibility verification and review of Google/Admin session lifecycle and equivalent email handling. Record approval and rollback details before changing the closed configuration.
