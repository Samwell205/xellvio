# Incoming SMS audit — November 29, 2026

## Confirmed cause and scope

- Compared seven days of carrier message history against saved inbox messages for all 14 unreleased assigned toll-free numbers: 2,647 inbound records, 104 absent from inbox storage.
- Maltida had nine complete, carrier-received INFO replies absent from Xellvio. Ordinary replies reached the configured number webhook. The number had no Messaging Service and its SMS webhook was correctly configured. Default help-keyword processing is consistent with the INFO-only gap; historical request logs are unavailable, so individual HTTP forwarding attempts cannot be proved.
- Recovered 67 complete text replies with exact owning carrier account, destination, original receipt time and prior actual outbound evidence. Nine belong to Maltida (seven distinct reply phones); 58 belong to other businesses.
- Did not import 28 failed/filtered/incomplete records, five empty/picture-only records, or four records without matching outbound evidence for the current owner. Three of the latter belong to a previous owner's campaign; do not route them to the new owner.
- Carrier error 11200 also appeared on several recoverable records: forwarding failures are a second confirmed cause of reply loss. Error 30039 deliberately stops apparent machine loops; 30009 indicates incomplete inbound segments. Neither is treated as a genuine complete reply.

## Corrections

- Lookup-only recovery uses per-business time windows and page cursors, one page per inbox refresh, plus three rotating businesses in the existing receipt sweep. No new scheduled job.
- Historical recovery does not replay consent changes, external tenant webhooks, engagement flags, flows, automations, SMS sends or charges.
- `persist_inbound_sms` serializes provider-ID retries without deleting historical duplicates; executable only by trusted service handlers.
- Shared inbound routing excludes released line ownership, ignores unsent campaign rows as routing evidence, and propagates read/save failures rather than acknowledging lost replies.
- Inbox reads report errors instead of silently returning empty lists. Leads use the most recent incoming reply even after an outgoing follow-up. The initial incoming projection keeps previews available when the bounded combined history is crowded.

## Verification

- Twenty regression tests passed: INFO restore/time/ownership, duplicate detection, foreign destinations/accounts, no actual sending evidence, carrier-loop/incomplete exclusions, forwarding failure recovery, save/read failure propagation, released-owner routing, no duplicate automation replay, acting-account and inbox permission checks, lead persistence, existing opt-out safeguards.
- Signed in as Maltida and opened `/app/inbox`: restored INFO previews and an INFO conversation visibly read back; Leads showed 14 conversations; no page errors or error alerts. Checked desktop and 513×770 phone viewport, with no horizontal overflow.
- Saved INFO count: nine replies across seven phones. Repeated background recovery did not create additional rows. Recovery left every affected account's credit balance unchanged.
- Preview compilation succeeded. No real SMS sent, refunded or retried. No tenant support message sent.

## Limits and remaining work

- Permanent recovery and presentation changes require publishing; restored database replies already exist on the live platform.
- No new handset reply was invented for testing. The owner declined providing the two specific test phones; do not request them again. Existing real INFO replies provide end-to-end UI readback.
- Picture-only inbound messages remain outside this text-only inbox workflow.
- The one Project monitoring finding is separate: own-number test SMS requires a subscribed contact. It was reviewed, not changed, because removing the guard would reopen a previously selected security issue.
- This is an inbound/SMS operational audit, not proof that every billing, email, website, integration, permission and signup workflow has been exhaustively tested.