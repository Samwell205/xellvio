# Roadmap

## Admin screen redesign
- [x] Refresh review queue, tenant accounts, campaigns and finance presentation without changing operational rules.
- [x] Check all four signed-in screens, review filters, account action menu and campaign search at 1280px/390px; review light/dark appearance checked. No approvals, sending, billing or account mutations performed.

## International one-way / two-way SMS
- [x] One-way/two-way choice on Set up SMS; one-way sender name ready at once with honest neutral-name ("ServiceSMS") wording; registration no longer offered and no longer depends on the old international sub-account
- [x] Two-way: automatic number purchase on the international route at $50 one-time + $30/month (only where our cost is lower), replies into Inbox, hourly SQL renewal, one unpaid notice, removal after 7 unpaid days; no refund code
- [x] Restricted countries: United Kingdom by default plus an admin list on Tenant senders; refused before sending and skipped in campaigns before any charge
- [ ] Publish, fund the carrier account (balance $8.13; a Netherlands number costs us $31) and verify one real purchase and reply — needs owner funding; no number bought and no money moved in testing
- [ ] Owner to add the other restricted countries to the admin list — only visible in the owner's carrier portal

## International SMS: Infobip
- [x] Verify the saved Infobip account without sending messages; account balance check succeeded ($8.13 USD).
- [x] Route SMS outside USA/Canada, including UK, through Infobip after existing sending safeguards; preserve USA/Canada and MMS paths.
- [x] Keep stable IDs, authenticated delivery callbacks and direct lookup-only receipt recovery; 64 focused regressions passed; authenticated empty callback accepted and unsigned callback refused; independent review found no critical/high defects.
- [ ] Publish and verify real SMS delivery — requires publication and an owner-authorized, subscribed test destination; no real SMS sent for testing.

## November 29 missing SMS replies investigation
- [x] Audit live inbound replies, sender routing, persistence, inbox reads and current platform errors; findings and audit boundaries in docs/inbox-audit-2026-11-29.md.
- [x] Correct reproduced reply loss or visibility defects; atomic retry-safe persistence, lookup-only recovery, released-owner exclusion, visible read errors and persistent lead state; 20 regressions pass.
- [x] Trace Maltida's missing replies and check the same issue across other businesses; 14 assigned numbers audited over seven days, nine INFO replies restored for Maltida and 58 replies for other businesses. Owner declined identifying the two test phones; do not request them again.
- [x] Verify Maltida's authenticated inbox and Leads readback on desktop/513px; INFO visible, no page errors/overflow, repeated recovery creates no duplicates, balances unchanged.
- [ ] Publish permanent inbox recovery and verify a new real handset reply — publication authorization and a real tenant reply required; historical replies already restored.

## November 19 owner actions
- [x] Reinstate THE CONJURE, reset warnings, unlink the actual assigned +1 833 588 3713 (pool retained), and persist final-warning reply in #1061; balance $16.1406 unchanged. Inbox delivery not independently verified.
- [x] Hide local registration and receptionist navigation, direct pages and public marketing without changing sending rules; admin redirect and homepage checked. Website changes require publishing.
- [x] Redesign Email sending domain; 18 regression tests pass. Actual authenticated empty state and populated read-only fixture checked at desktop/390px, copy succeeds and no overflow/errors.
- [ ] Verify add/check/save through a real tenant session — owner session is admin-only; no tenant impersonation or domain mutation performed.

## NETIO US test sending and ticket #1053
- [x] Remove unrelated profile provisioning from approved dedicated-number US tests and campaign preparation; 19 regressions passed, build OK.
- [x] Send an accurate reply through ticket #1053; persisted reply verified after admin-page reload and database readback, ticket not resolved.
- [ ] Publish correction and verify NETIO's real test acceptance — awaiting publish authorization and a tenant-authorized destination; no SMS sent or balances changed.

## Public website readability redesign
- [x] Apply a consistent readable type scale and compact navigation across public website pages, preserving existing content and Xellvio branding.
- [x] Rework article layout with a clear title, readable contents navigation and generously spaced article text (20px desktop / 18px phone).
- [x] Check six core pages at 375/390/768/1280/1440 widths and 18 additional public pages at phone/desktop widths; article anchors, menus and appearance verified, no runtime errors. Unpublished.

## Support maintenance correction and NETIO #1052
- [x] Exclude unpublished/expired maintenance notices from support AI context; 4 regression tests pass, build OK. Publish required for the live AI correction.
- [x] Send NETIO an evidence-based reply through ticket #1052; admin reply verified in the saved thread. Sending failure remains unconfirmed pending destination/attempt details.

## Integrated blog CMS
- [x] Claude image uploads: byte/link tool extracted; 16 tests passed; real admin image storage, draft readback and local PNG response verified; test records removed. Actual Claude canvas export/tool call remains dependent on Claude access and republishing.
- [x] Database tests cover scheduling (deadline, early, time zones, reschedule, cancel, retries, errors, no idle job) and writer/editor/admin/customer permissions
- [x] Reuse existing content tables; add secure categories, revisions, redirects, publishing schedules, media metadata, settings and consented subscriptions
- [x] Admin blog loads; staff access management with confirmation and audited server permissions added; settings and real analytics load without browser errors
- [x] Add database-backed public blog, article/category/tag pages, Resources integration and SEO/sitemaps; public empty blog renders, latest build OK
- [x] Signed-in draft, actual image upload, preview, publish, listing/search/category, public image/SEO, edit readback, mobile no-overflow, unpublish 404 and sitemap removal verified; 10 publishing/security tests pass
- [x] Registration attribution uses the existing growth session and real signup-completed events; per-article visitors and CTA clicks available; temporary QA visits are counted as real test traffic
- [x] Scheduling now arms only the next UTC deadline, with up to one minute delay, bounded batches, locking and five-attempt retry/error records; zero blog jobs when no scheduled articles exist
- [x] Popular articles section (real 30-day unique visitors) and internal-traffic exclusion; ops/deploy checklist in docs/blog-operations.md
- [x] ChatGPT publishing: admin keys (hashed, revocable), create/update/publish API with image import, setup link and instructions; verified end-to-end
- [ ] Live browser checks as real writer/editor/customer accounts, true parallel-worker test, end-to-end upload/sitemap automation

## Google Sheets and ticket #1047
- [ ] Connect per-tenant Google Sheets, map columns and sync consent-confirmed contacts into existing SMS lists — Google connection setup required
- [x] Diagnose ticket #1047: three cannabis-flagged test attempts on November 11 triggered repeat-abuse suspension; reported cause without lifting it or replying

## Campaign accounting reconciliation
- [x] Campaign report uses actual tenant debits ($324.0495), includes submitted failures, labels estimates and partial prices, and never claims confirmed profit from estimated surcharges
- [x] Recovered all 19,349 submitted campaign message prices ($162.7552, excluding surcharges); lookup-only recovery available for other campaigns, no resend or wallet changes
- [x] Identified 31 post-claim personalization blocks ($0.5115) and eight carrier validation refusals ($0.2430); new planning skips restricted personalization before charging
- [x] Signed-in populated report/recovery checked on desktop/phone; 31 regression tests and build passed
- [ ] Publish report, price-sync and pre-charge planning corrections — explicit publish authorization required
- [ ] Resolve historical $0.7545 debit discrepancy — no refunds authorized; campaign-specific surcharge reconciliation remains unavailable from message prices

## Current monitoring corrections
- [x] International provisioning safeguards: preserve owned accounts on credential failures, claim concurrent retries, recover exact parent-owned accounts before creation, and prevent false sender approval/registration; 15 tests passed, build OK. No accounts closed, messages sent or live sender records changed; unpublished.
- [ ] Restore live international capacity — eight businesses have no child account because the international parent's account limit is reached; needs an owner-requested limit increase. Monitoring finding remains unresolved until live setup/sending is verified.
- [x] Reinstatement saves a new warning cutoff with active status, retaining audit history; first/third warning, 90-day window, failed save and admin-only tests passed. No real tenant reopened or SMS sent; publish required.
- [x] Confirmed and removed global region blocking inferred from individual rejections; legacy block settings are no longer read or written
- [x] Restored all-route estimated cost/margin, separated recorded prices, and made recorded-price margin unavailable when any submitted price is missing; exports are labeled estimates
- [x] 31 regressions and build passed; populated signed-in campaign report checked on desktop/phone without sending, retrying, or charging; publish required for deployment
- [x] Flagged contacts now build planning rows through campaign-plan-rows.ts with every queued-row column (is_mms included), so one flagged contact can no longer reject the whole planning batch; 3 new regressions plus 117 sending/screening tests and build passed; publish required

## Owner-supplied email designs
- [x] Install 52 supplied designs with hosted logos and escaped React personalization
- [x] Apply designs to existing auth, support, lifecycle, verification, billing and campaign-alert email flows without changing sending rules; generic notices retain complete event-owned copy
- [x] All eight app and six auth previews render; desktop/phone logo loading and no overflow verified; 53 regression tests pass
- [ ] Publish checked designs; actual inbox delivery remains untested without triggering a real tenant event

## Tenant notice targeting and support consolidation
- [x] Catalog tenant emails, exact lifecycle/status/support/security copy, timing, audience and variables for owner redesign in Files; unimplemented monthly/permanent/renewal notices clearly marked
- [x] Reproduce and correct first-campaign email/dashboard targeting; immutable launch history and queued-send eligibility prevent historic replay
- [x] Consolidate new duplicate unresolved requests atomically, including paid requests; add confirmed admin merge preserving private messages/attachments; no current duplicate open businesses found
- [x] Add affected-business sending/account suspension/restoration notices and announcement audience selector; optional lifecycle email never falls back to built-in app emails
- [x] 40 message tests and isolated support/launch SQL tests passed; signed-in admin support and audience selector checked, no page errors
- [ ] Full tenant-session live milestone/merge/email delivery check — owner session is admin-only; no real tenant campaign, support merge or suspension was invented for testing
- [ ] Distinct permanent suspension, verifier-specific full status emails, information-request mapping and monthly number past-due email rollout — no corresponding confirmed state/trigger in this audit; templates/status rules require a separate rollout

## Current SMS pricing update
- [x] Set US tenant pricing to $16.50 per 1,000 segments; preserve Puerto Rico at $48
- [x] Verify shared public rates and pricing tests (30 tests passed)
- [x] Design branded pricing notice and send through existing external email service; 202 accepted, three suppressed addresses excluded
- [ ] Send remaining 30 eligible tenant notices — external email service daily quota reached; requires quota reset or plan upgrade, never switch to built-in bulk sends

## Website video blending
- [x] Blend the existing homepage and login videos into light and dark page backgrounds
- [x] Verify both themes on desktop and mobile without changing sign-in behavior; videos play, no horizontal overflow or page errors

## Verifier registration alignment
- [x] Audit shared form, submission validation, category mapping and separate number accounts
- [x] Require complete validated registration, correct category mapping, phone ownership and approval refresh
- [x] Registration and carrier safeguards passed; authorized My numbers page opens without runtime errors
- [ ] Verify real registration/readback — authorized verifier has no numbers; creating one incurs a real purchase, not performed

## SMS Smart Sending and number protection
- [x] Add business default and campaign override with adjustable repeat-send window
- [x] Enforce atomic business/phone skipping before charging; suppress confirmed invalid/landline destinations, not temporary failures
- [x] Show distinct skip reasons; isolated SQL scenarios and 38 regressions passed; build OK
- [x] Automatic carrier line-type check after CSV uploads, behind a per-business toggle ($0.01 per number not checked before; manual "Check phone types" bills the same); lookups routed +1 → primary account, other countries → international account; insufficient balance refuses before spending; 4 tests passed
- [ ] Verify tenant settings save/reload and campaign override in tenant UI — requesting owner's authorized session redirects to admin; no arbitrary tenant impersonation

## Finance, billing and contact lists
- [x] Remove automatic expired-report recalculation and carrier waits from Finance; Billing reuses saved aggregates instead of downloading ledger history
- [x] Redesign Finance and Billing with focused navigation, independent optional reports and compact settings
- [x] Redesign Contact lists with search, readable rows and separate confirmed delete actions
- [x] Verify signed-in Finance/Billing, search/settings, desktop/mobile overflow and 14 regressions; build OK. Cold Finance observed 4.4–4.7s; repeat Billing navigation 1.5s. No charges or sends.
- [ ] Verify Contact lists in a tenant session — current owner session redirects tenant pages to admin; not bypassed

## Active carrier balance
- [x] Replace the obsolete balance lookup with the funded Twilio account and align saved alert settings
- [x] Signed-in billing page and Refresh now show Twilio $29.99 / Healthy; 8 account-balance regressions passed, build OK. No SMS sent or charges made.

## Toll-free purchase safeguards
- [x] Use eligible inventory for offers and both paid checkouts; reject duplicate purchases
- [x] Record assignment failures for manual payment review and alert admins across card/crypto paths
- [x] Run purchase regressions without charging, assigning or refunding real accounts — 17 tests passed; build OK. Live paid checkout not performed.

## Main-account number protection
- [x] Carrier lookup confirms main account holds only +18664725941; no tenant line or sender uses it, so no replacement needed
- [x] Main-account inventory unavailable; assignment/purchase precheck and sending guards passed 18 tests. Admin visual check blocked by persistent Loading analytics

## Current tenant assignment conflict
- [x] Repair approved number ownership constraints without moving numbers; 13 ownership/assignment tests passed
- [x] Resume +18553820888 for the owner's selected business; active/verified after reload without charging or sending

## Assignment repair
- [x] Repair the interrupted assignment without moving the approved number or charging again
- [x] Add searchable tenant email selection and verify it in admin
- [x] Resume the owner's selected assignment and check saved approval/ownership; +18553820888 active/verified for the selected tenant after reload

## Toll-free assignment isolation
- [x] Explain the rejected saved connection and verify which connection the existing number setup uses
- [x] Audit verified inventory, existing assigned numbers and business sub-accounts: seven approved Twilio numbers across four sub-accounts, one linked business
- [x] Make verified-number assignment and purchase use the receiving business sub-account; show inventory in both admin number pages
- [x] Test isolation rules and verify inventory/assigned ownership without sending messages
- [x] Owner decided (2026-10-31): leave the seven approved numbers in their current sub-accounts; moving would require re-verification
- [ ] Verify a live transfer and tenant purchase — needs the owner's chosen receiving business; no arbitrary assignment or charge

- [x] Register toll-free numbers for CorellCorp (3, own sub-account) and SAMWELL LLC (2 new + existing +1 866-472-5941)
- [ ] Ready-made number store: tenants buy an approved number, it moves to their sub-account, $5/month to keep (upfront price not set by owner)
- [ ] Link the CorellCorp/Samwell numbers to their Xellvio accounts after approval (needs their sign-in emails)
- [ ] International route: register required country sender IDs (e.g. NG/UAE) before tenants send there; add Infobip inbound (replies/STOP) support for international numbers

## Email marketing
- [x] Content step: pick Template, Design from scratch, Plain message or HTML code; templates open straight into a click-to-edit email (words, pictures, buttons/links)
- [x] Add three bold original Studio designs inspired by Really Good Emails; categorize imported/basic/original templates; checked image loading, category filter, editing and mobile layout
- [x] Fix imported template images (HTTP upgraded to HTTPS), fitted previews, concise buttons and full-size preview; signed-in library images, pagination, selection/editing and mobile overflow checked; 14 tests passed
- [x] Separate email details, template selection, editing and review into focused steps; paginate genuine imported designs and separate saved/basic tabs
- [x] Import all 60 genuine provider prebuilt designs; authenticated shared-library readback confirmed
- [ ] Verify genuine-template selection/edit/reload in tenant campaign page — authorized owner test session is admin-only and cannot enter tenant routes
- [x] Show ready-made email previews upfront with category selection and direct editing; retain saved/shared template gallery
- [x] Contacts with phone, email, or both; uploads map an Email column
- [x] Email sending domain page (add, DNS records, Check) — xellvio.com added, waiting on GoDaddy records
- [x] Email in campaign builder (subject, sender, reply-to, visual designer, persisted drafts, test send control)
- [x] Durable bulk queue, unsubscribe, signed delivery/bounce/complaint events, reports
- [x] Free/Standard/Pro reservations and confirmed prepaid monthly bundles; SQL renewals
- [x] Authenticated design/save/reload, mobile layout, unsigned endpoint rejection; 19 focused tests passed
- [ ] Live email delivery and paid renewal verification — blocked by unverified sending domain; current provider capacity is 100/day; public callbacks need publishing

## Website-assisted business setup
- [x] Read public business websites and suggest editable details without saving or changing sending approvals.
- [x] Verify extraction safeguards and guided setup on desktop/phone: hoignis.com suggested House of Ignis, Marketing & advertising and admin@hoignis.com; manual answers preserved until explicit application. Twelve tests pass; signed-out access refused; no profile saved. Published runtime still requires publication and verification.

- [x] Route UK SMS through the same Twilio account as USA for the one owner-chosen business (samueldurosinmi69@gmail.com); every other business and every other country stays on Infobip
- [x] UK sender name set to TOMMY for that business only; all other countries keep their existing sender names
- [x] Send one real UK test text to +447494883871 from that business's account — the app routed it to the business's own approved number account under sender name TOMMY; the carrier refused with "Permission to send an SMS has not been enabled for the region indicated by the 'To' number" (Twilio 21408). Nothing was charged and no test record was saved.
- [x] Owner enabled United Kingdom under SMS Geo Permissions; re-ran the real UK test text to +447494883871 under sender name TOMMY — accepted by Twilio (`SM23f348bac749d4a10fec0883c64e4145`) and confirmed delivered (`$0.056` USD, 1 segment).
- [x] Checked whether the UK permission can be turned on from the app: it cannot. Twilio's own guide states SMS Geo-Permissions "can not be changed programmatically via the API for security reasons", and the account-settings endpoint returns "not found" for this account while other account settings respond normally. The account is a main, active account named SAMWELL, and its number sub-accounts inherit the parent's permissions by default, so one Console toggle at the top is enough. Only an Account Owner or Account Admin can make it.
- [x] UK texts for that business now go through its own separate UK sub-account (not the sub-account holding its USA number); real test to +447494883871 under TOMMY delivered from the new account (`SM212f9ec3fab2589d3cf6e22c9fe49d22`, `$0.056`, 1 segment).

## Whop international payments
- [x] Confirm Whop is added alongside existing methods and owner has a ready Whop business account.
- [x] Connect Whop securely; Xellvio account active, card/bank capabilities active, generated-app credential path verified.
- [x] Add authenticated, server-priced checkout and signed confirmation with an atomic single-credit function; existing methods/history unchanged. Fifteen payment regressions pass; independent review clean.
- [x] Verify a real hosted $5 checkout on desktop/phone without paying; unsigned/unconfigured endpoint refuses fulfillment. Owner session correctly redirects to admin, so tenant checkout layout not exercised.
- [x] International card / bank is hidden for Nigerian businesses and new checkouts are refused server-side using the saved business country; 19 payment tests pass, and temporary Nigerian/UK browser checks confirmed the option is hidden/shown correctly without creating a payment.
- [ ] Publish the notification endpoint and configure Whop webhook signing secret; international checkout intentionally disabled until configured.
- [ ] Verify successful/declined payment and duplicate notification end-to-end — requires signing setup and an owner-authorized payment; no customer balance changed.

## Customer Appreciation 2027 gifts
- [x] Keep package contents a surprise across the customer page, dashboard and emails; invitation preview and real customer page verified on desktop/mobile without sending emails.
- [x] Private gift links for SAMWELL, Drey Johnny and Promise Richard; claim page, one claim per customer, confirmation email, admin page for requests, delivery status and tracking. Browser-checked with a temporary test link (since removed): wrong link refused, empty form refused, claim saved, second submission did not replace it, phone width fits, admin lists the three and previews the invitation.
- [x] Package is five Xellvio customized items: T-shirt, tumbler, cap, appreciation letter, notebook and pen (owner answer 2027-01-01).
- [x] T-shirt colors are Black and White only (owner answer 2027-01-01).
- [x] Owner approved sending; all three invitations recorded as sent and their published gift pages verified.
- [x] Persistent owner-only personal gift notice on the selected customers’ dashboards; SAMWELL browser check covers reload, correct claim link and mobile layout; targeting tests pass and safety review clean.
- [ ] Real claim confirmation email delivery not yet exercised (the test suppressed it); requires a real customer claim.
- [x] Show verified invitation delivery/open activity on gift cards without resending; all three show Delivered and historical open tracking unavailable; refresh/mobile checks pass.
- [ ] Future open tracking enabled by owner approval; activation waits for CNAME emailtracking.xellvio.com → links2.resend-dns.com to verify. Original emails cannot gain tracking retroactively.
