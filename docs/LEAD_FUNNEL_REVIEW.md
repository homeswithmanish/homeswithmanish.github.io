# HomesWithManish inbound lead funnel (draft, December 22, 2026)

## Objective
Turn existing local education into a measurable, consent-based inquiry. Connect content to a focused CTA; do not buy lists, scrape contacts, auto-message, enroll real estate inquiries into marketing, or automatically transfer them to Loans With Manish. Use MOSO and Loan Factory-approved routes and preserve consumer choice.

## Campaign map
Use tags on the homepage request URL (for example: `https://homeswithmanish.com/?utm_source=instagram&utm_medium=social&utm_campaign=true_monthly_cost#contact`). These are fixed labels only; do not attach visitor details. A tag on an article does not automatically carry across navigation; for attribution, use a campaign link directly to the request form or measure the article separately. No new cookies or client storage.

| Topic or lead offer | Visitor intent | CTA | Campaign slug |
| --- | --- | --- | --- |
| True monthly cost (HOA and special taxes) | Buyer | Ask for a property cost comparison | true_monthly_cost |
| San Ramon seller checklist | Seller | Request a pricing conversation | seller_checklist |
| First-time buyer checklist | Buyer | Ask for the free guide | buyer_checklist |
| Rental property worksheet | Investor | Request a deal review | investment_review |
| Local market report | Buyer/Seller | Request a city report | market_report |
| Relocation guidance | Buyer | Request local comparison | relocation_guide |
| Open house QR (when an active listing is available) | Buyer | Request property details | open_house |

## Measurement
GA4: lead_submit_attempt, lead_submit_unconfirmed, generate_lead only on a matching positive acknowledged request; newsletter_signup is separate. Contact taps, calculator events and MOSO search clicks are interest, not leads. Never transmit form entries, including names, email, phone, messages or entered amounts, to GA4. Campaign tags are allowlisted in the client and server. Google Sheets Leads: existing 11 columns are preserved, appending six named metadata columns only if free; Timestamp and Status remain authoritative. Request ID deduplicates retries, not unrelated inquiries. Newsletter opt-in is separate and suppressed addresses are not silently reactivated. Lead triage: classify Buyer/Seller/Investor/Newsletter/Other; New → Replied → Consultation scheduled → Active → Closed or Nurture (permission-based). Keep mortgage records inside approved Loan Factory systems; do not sync personal or loan data into an unapproved system.

## Release checklist (hold until verified)
1. Review marketing copy, privacy language and consent with broker. Review the existing newsletter audience and unsubscribe handling before sending drafts; reconcile existing opt-outs. Never send bulk campaigns using the inquiry list.
2. Back up Apps Script and Leads/Newsletter sheets. Verify columns L:Q are empty or exactly the documented metadata headers; abort on conflicting data. Keep old script deployment/version for rollback. Deploy a separate staging Apps Script backed by a test sheet, not the production sheet. Verify current backend and access policy. Run local tests (`npm test`); no live lead submissions in CI.
3. Use a private website preview configured to that staging endpoint. Submit explicitly authorized synthetic hero, contact, duplicate retry, newsletter, opt-out, and guide tests. Confirm exactly one sheet row per request ID, correct status, campaign, draft/notification receipt, and zero false success on JSON error. In a real browser verify CORS simple POST redirect and acknowledgement. The endpoint must actually return success and matching requestId. If unavailable, use a broker-approved same-origin proxy and repeat tests; do not revert to opaque success. No private data in logs.
4. Test phone/keyboard/mobile layout, email fallback, consent, analytics, and guide links. If acknowledgement fails, keep form data, display unconfirmed status and contact fallback. Do not count as a confirmed lead. Ensure all legacy open-house and lead paths continue working.
5. Obtain explicit release approval. Deploy backend first, then publish website with reviewed endpoint. Test end-to-end with authorized synthetic data and monitor fail/unconfirmed rate; if broken, roll back both versions together. Do not publish changes without approval.
6. Weekly: note impressions, nonbranded search clicks, landing sessions, confirmed inquiries excluding spam/duplicates, booked consults, signed clients, and closed deals. Track separately by brand and actual source; don't estimate unavailable conversion metrics. Review new inquiries promptly and draft replies manually; follow up pursuant to actual consent.

## Important boundaries
Honeypot, allowlist, and idempotent retry are not a CAPTCHA or comprehensive anti-abuse solution; evaluate bot traffic and introduce a broker-approved bot check if necessary. Do not send any new bulk marketing sequence until approval and opt-out process are verified. For prospective mortgage clients, direct the user to the officer's official Loan Factory profile or secure application after the user chooses that service, never to this lead sheet.
