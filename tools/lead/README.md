# Redesign intake candidate

Review only. No production bindings, routes, spreadsheet changes or credentials are included.
Base is redesign-2026-12 at 0437f01. Keep the submitted review build pinned.
Review the optional name field, explicit monthly opt-in and confirmation copy with Manish
and Loan Factory before release. Do not merge this branch into main independently of the redesign.

## Contract and failure handling

The shared browser client posts JSON to the same origin at /api/lead.
The homepage sends contact fields including fullName, subject and message.
The Cities form sends email, optional firstName and explicit consent.
Only a committed D1 receipt with matching source and ID can reset the form or count a conversion.
Retrying the same input in the same tab reuses its UUID when session storage works.
A new tab may create a second inquiry. Membership is unique by trimmed lowercase email.
Receipts are evidence of requests, not permission to mail every address.
Repeat signups never overwrite existing preference rows. Never use receipts as a mailing list.

Worker storage and delivery are independent. The database trigger queues sheet, owner email
and Telegram jobs atomically. The scheduler leases each job and retries failures with capped
exponential delay. A successful Telegram message contains only source and ID. A mail provider
accepting a message does not establish inbox delivery. External alerts can repeat after a crash
between sending and recording completion. Sheet writes deduplicate by Receipt under a script lock.
Owner mail uses Script Properties markers. Monitor property usage and archive completed markers
only after reconciling delivery records. No automatic consumer mail, guides or newsletter blasts.

## Isolated verification before release

1. Run `node --test tests/lead.test.mjs` with Node 24. The tests use memory SQLite, mocked
   fetch and fake Apps Script services. Run the full HTML suite in a complete checkout too.
2. In a separate sandbox only, bind DB to a new D1 database and apply schema.sql once.
   Configure worker.mjs as a module with a one-minute cron. Keep secrets separate by environment.
   Scope routing to exact /api/lead on the intended host. Preserve /api/leads, chat, listings,
   public feeds and the wildcard router. Never point a preview at production destinations.
3. Use a dedicated Apps Script project with Bridge.gs and a blank restricted spreadsheet.
   Match the headers in Bridge.gs including Receipt in Newsletter column F. Verify existing
   newsletter status conventions before migrating. Set Script Properties SHEET_ID, OWNER_EMAIL
   and a high-entropy BRIDGE_KEY. Use an isolated owner inbox. Keep the production script intact.
   Configure Worker secrets BRIDGE_KEY, BRIDGE_URL (versioned /exec URL), BOT_TOKEN and CHAT_ID.
   Check access policy for server requests. A Google access denial can still block the mirror.
4. Before enabling traffic enforce edge request limits, bot protection, least privilege,
   retention and deletion rules for personal data. Import existing unsubscribes as suppressed
   memberships with linked migration receipts before opening intake. Avoid enqueueing migration
   jobs by importing before installing the trigger. On opt-out update both D1 status and Sheet
   status. Exclude anyone suppressed in either system and reconcile before every approved mailing.
   Keep manual newsletter approval. This intake change does not implement a sending platform.
5. Alert independently on oldest pending delivery above 15 minutes and check cron health.
   Inspect without displaying contact data using
   `SELECT sink,count(*),min(created),max(attempts) FROM deliveries JOIN receipts USING(id) WHERE done IS NULL GROUP BY sink;`
   Timestamps are epoch milliseconds. Repair destination access and let pending jobs drain.
   Check the receipt against the destination before any manual replay.
6. Gate launch on isolated integration results, final copy approval and explicit deployment approval.
   Enable storage and routing before the frontend. On rollback restore the reviewed static build,
   preserve D1 and reconcile pending deliveries. Pause cron if a destination is misconfigured.
