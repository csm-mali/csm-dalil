# V93 — backup reliability and confirmed synchronization (development only)

Branch: `feature/v93-backup-reliability`. Based on the official V92 commit 13d3893fe6941f79ff94e10b192643c87f6a137e. This candidate retains V92 public release metadata until the owner approves the full V93 release. Do not merge/deploy or change production Firebase rules or data yet.

## Changes
- Operational backup reads each supported collection directly from the server, including hidden institution records and all news rather than a partial visible listener. It rejects cached or unconfirmed reads, authorization changes, read errors, and missing referenced photos when photos are requested.
- The file explicitly states scope and exclusions; timestamp is recorded only after complete preparation and requesting download. The application cannot verify that the browser successfully saved the file. Reads are not an atomic point-in-time database snapshot.
- A missing verified institution must be created in pending status before finalizing the original record, matching current rules. Both operations are server-confirmed transactions, with a conflict check on the staged record. An interruption can leave a pending record; no success is claimed until the final commit. Old records without status are restored as pending when newly created. Existing records are still overwritten only by the existing explicit restore confirmation.
- Ordinary form and quick-entry messages no longer equate requesting a save with confirmation. The status label distinguishes pending writes, confirmed operations and failures in the current session. A reload may hide previous session error indicators; real-device offline/reconnection testing remains required.
- Rules, auth, private mosque profile gate, update version, existing features and production database are unchanged.

## Remaining before release
- Verify production rules match the reviewed rules without deploying anything automatically.
- Prepare a separate authorized disaster recovery plan for Firebase accounts and roles, logs, reports, counters, scope and private records. The operational JSON (including contact details) is not encrypted and must be stored securely. It is not a substitute for a protected full export.
- Test restoration only in an isolated project, including interrupted network, concurrent edits and restore on empty database; test mobile + desktop offline queues and browser download completion.
- Review privacy boundary, card/photo exposure, scoped roles and shared-device caching independently.
- Review changes with the owner before any merge, metadata bump or release.
