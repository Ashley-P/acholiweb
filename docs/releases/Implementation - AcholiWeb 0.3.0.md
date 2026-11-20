# AcholiWeb 0.3.0 — requests, sharing and relationship consent

Implemented on 16 November 2026 from the approved follow-up design interview and
self-contained inline handoff. The repository's docs/consent-delivery-brief.md
records the accepted scope for review. Delivery verification and independent
review are complete; human acceptance remains pending and the user's running
server still reports0.2.0, requiring a restart before trying0.3.0.

Requests now combines bundled information decisions, family/business proposals,
shared grants and updates. Sidebar counts mean actionable bundles/proposals.
Fields share one submission reason but retain separate decisions. Explicit named
grants may be requested or proactive. Group revocation previews its exact scope;
blanket revocation is the acting member's own record only, with separate controls
for each stewarded person. Explicit grants survive controller changes; pending
authority moves and former stewards lose automatic control-based access.

Family additions across controllers use proposals. Either controller may mark a
current spouse Past immediately; deleting an incorrect shared link requires
agreement or explicit administrator escalation after refusal. Siblings have a
dedicated group without inferred full/half classifications. Existing person edits
are inline with explicit Save/Cancel and existing draft protection.

Business associations are for adult member profiles, require mutual agreement on
the association and optional role, and start Hidden. The person owns visibility.
Proposing/confirming, role changes and revealing more require a subscription;
reading, declining/cancelling, hiding/reducing and ending remain free. Either side
can end an association. Pending and ended items retain involved history.

Schema 2 preserves existing edits/accounts/grants on migration; reset baseline
1.0.0 is unchanged. No user database was reset. Older prototype/handoff records
remain historical. ADR 0005 records the new controller-consent policy extending
the administrator-only rule in ADR 0003. Verification evidence is in
E:/Projects/acholiweb/docs/verification/consent-delivery.md.

Future onboarding review of inherited grants/pending decisions remains recorded
in [Project Direction#Future onboarding review after taking control](<../design/Project Direction.md#Future%20onboarding%20review%20after%20taking%20control>). Richer
relative discovery/profile cards, wider association eligibility, anonymous counts
and broader/public visibility remain future exploration, with no supporting
infrastructure implemented now. External notifications, automatic expiry,
production authentication and payments are outside this delivery.

Verification: the full attempt passed typecheck,41 integration/tooling tests and
build, with25/26 browser journeys. The remaining stale test label was corrected
and passed in a focused run. Both Spec review findings (lost refusal explanation
and missing relationship detail before approval) were fixed; nine affected HTTP
tests, typecheck/build and both affected family UI journeys then passed. There
are42 distinct integration/tooling cases and26 browser cases with passing evidence
across full/focused runs, not a claim of a later complete all-green command.
Standards had no actionable findings; both axes confirmed zero remaining.
Checks were hidden and isolated. The full attempt took about two minutes;
representative focused backend runs took a few seconds. No speed-savings claim.

Follow-up UI clarity on16 November: request groups explicitly label Information
about and Requested by; the duplicate subject name inside each request card was
removed. Shared access labels Access granted to. Profile links remain on subject
headings. Build/typecheck and three affected headless journeys passed across
focused runs; final desktop/mobile captures were inspected. The earlier dated
as-built bundle remains a historical snapshot before this label refinement.
