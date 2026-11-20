# AcholiWeb project direction

## Implementation status

Local prototype **0.1.0** is implemented. The complete automated check passed on 15 November 2026: typechecking, 18 integration checks, production build and 11 headless browser journeys. Independent standards/spec review is complete, with no remaining findings; human and cultural acceptance remain pending. The original interview below records accepted intent. Current behavior, reference departures and verification are recorded in the repository README and docs/verification/completion.md.

## Confirmed context

Confirmed by the user on 15 November 2026:

- AcholiWeb is an experiment undertaken on behalf of someone else.
- This experiment is unlikely to become the final product.
- The existing HTML is a useful starting point, particularly for UI/UX exploration.
- There is latitude to experiment and take shortcuts. Individual shortcuts still
  need to be identified as they are selected.
- Record the corners cut and what would be needed to restore them if the work
  is developed further.
- The supplied HTML and SRS are reference material while our own project
  documentation is established. Their requirements, architecture and design
  choices are not automatically accepted decisions for this experiment.
- The first milestone is an interactive demonstration for stakeholder feedback,
  with meaningful backend work and several hundred synthetic people.
- Navigation, forms and workflows may change substantially. Explain why each
  deliberate departure from the references helps the experiment.
- Use synthetic people, relationships, businesses and sample documents.
- Keep everything locally runnable. Hosting is outside the current scope.
- First scope: registration and shared family records, member discovery and
  restricted-information requests, professional/business profiles and business
  discovery. Defer BOQ/project libraries, AI/voice, live payments and internal
  staff HR until this core can be tried.
- Distinguish people from member accounts. Share a person's identity across
  family records; a person may exist without an account.
- Start with 500 synthetic people and a repeatable reset to the original
  starting dataset. Persistent edits must feed through to searches/directories.
- Visualisations were requested by the future product owner. Dataset variation
  must make them useful. Start with a person-centred family explorer, current
  residence versus ancestral/home-area overview, and skills/business breakdowns.
  Further visualisation exploration follows the working prototype.
- Main users are expected to be Acholi people. Spouses may have other naming
  traditions across the worldwide diaspora. Synthetic names must accommodate
  this variety; research Acholi context to inform relevant names.
- Accepted stack: TypeScript, React/Vite, Fastify and SQLite through Node's
  built-in SQLite module, explicit SQL migrations, Vitest and headless Playwright.
- An account-linked person controls their own record. Records without linked
  accounts have a designated steward, initially their creator. A demo
  administrator may correct records or reassign stewardship. Collaborative edit
  proposals and formal disputes are deferred.
- Quick, efficient creation of clearly identified member accounts is required.
  Seed purpose-built review accounts with recognisable scenarios, including
  multiple spouses and stewardship. Use password-free demo switching; quick
  creation links an existing accountless person or creates a new person with
  minimal details. Clearly distinguish account-bearing people, person-only
  records and curated review scenarios.
- Reset restores people, relationships, accounts, businesses and requests to the
  versioned starting dataset after confirmation. Normal startup preserves edits;
  per-action undo and historical versions are deferred.
- Store parent-child and current/past spouse links with optional dates. Allow
  unknown relatives and children without a recorded marriage; derive grandparents
  through parent links. Changes involving records outside the actor's editing
  authority require the demo administrator.
- Restrict email, phone and minor identities across searches, graphs and API
  responses. Minor means under 18; uncertain-age child records remain restricted
  until adult status is established. Adult names remain discoverable to members.
  The account holder/steward approves or denies named, requester-specific grants
  and can revoke them. Use anonymous placeholders for hidden minor identities;
  automated grant expiry is deferred.
- A person can have several skills/professions and manage several businesses;
  each business initially has one managing account. Availability is yes/no.
  Shared business editing and date calendars are deferred.
- Simulate subscription through an account flag. Professional/business creation
  and editing require it; all member accounts can browse. Population/family
  editing and permission decisions remain free. Switching subscription off
  preserves access to the member's own saved professional/business records.

## Reference material

Both files remain in `E:/Projects/acholiweb`:

- `Acholiland_Development_Resources_v0.8.html`
- `Acholiland_Digital_Resource_Platform_SRS_v0.3.docx`

The source review found that the HTML demonstrates registration, directories,
subscription gating, consent, portfolios, support and staff administration.
Its browser-local storage, sample directories, simulated roles/payments/consent,
filename-only BOQs, image counts and scripted support are reference prototype
behavior. The implemented subset and deliberate departures are recorded below and in the repository docs/reference-departures.md; the reference behavior is not a description of the delivered backend.

## Shortcuts record

For each selected shortcut, record here what was simplified, the reason, the
behavior it permits or prevents, and the work and verification needed to restore
the fuller behavior. Record any known condition that would require revisiting it.
Keep planned shortcuts separate from shortcuts actually implemented.

**Synthetic data throughout — implemented in 0.1.0.** Invented people,
relationships and businesses allow exploration without
operating a real community registry. Results will demonstrate behavior on a
constructed dataset, not establish real population statistics, adoption or
data quality. A move to real participants would require revisiting collection,
identity, privacy, consent, correction/deletion and import processes and
verifying them before real records are introduced.

**Local delivery — implemented in 0.1.0.** Build for running on the user's
computer; no hosted deployment is currently required. This leaves shared
internet access, deployment operations and production-scale behavior
unverified. An externally accessible version would require a separate review
of deployment, access controls, backups, exposure and operating responsibilities.

**Built-in SQLite driver — implemented in 0.1.0.** Node v24.14.1 supplies
the proposed driver without installing a separate database service or native
driver dependency. Its API is experimental and synchronous. Keep database access
behind a small module; revisit the driver/concurrency strategy if hosted use or
measured query behavior warrants it. Basic in-memory availability passed; actual
file-backed application persistence and compatibility are unverified.

**Password-free demo accounts — implemented in 0.1.0.** Account creation
and switching are local review tools; backend routes still apply the selected
actor's permissions. Anyone at the local demo can select another identity, so
this does not authenticate the operator. Real authentication, verification,
recovery and exposure review must precede a move to real or hosted use.

**Reduced workflows — implemented in 0.1.0.** Use a subscription flag,
yes/no availability, one business manager and explicit reset. Payment processing,
availability calendars, shared business editing, automated grant expiry,
collaborative edit proposals, disputes, history and per-action undo are deferred.
Record these limits beside the implemented behavior and revisit each when its
full workflow is requested; do not claim those workflows have been exercised.

## Departures from the references

For each deliberate departure, record the reference behavior, our chosen
behavior, the reason, and the effect on the demonstration. Accepted model and
workflow departures are below; detailed UI decisions are delegated within
the approved scope review.

**Shared family identities — implemented in 0.1.0.** The reference
HTML stores family details inside a member's local record. We will share person
identities so multiple relatives can refer to the same person and connected
families can be explored. This adds record-matching and editing-authority
questions. See the repository ADR linked from the project MOC.

**Connected core first — implemented in 0.1.0.** The first milestone
concentrates on people/families, controlled member discovery and skills/business
discovery. The reference's BOQ/project libraries, AI/voice and internal staff HR
are deferred to make the first connected demonstration manageable. This is a
sequencing choice, not a decision to discard them from a possible future product.

## Future relative discovery

Recorded from the user's feedback on 15 November 2026: relative discovery may need to become more comprehensive because names alone can make identifying the correct person difficult. Profile cards showing information about a person are a possible future approach. The search experience, card contents and interaction design remain open for later exploration; they are not an implementation commitment or part of the current relationship-popup update.

## Future onboarding review after taking control

Confirmed during the follow-up design interview on 16 November 2026: future onboarding should make a new account holder aware of information-sharing grants and pending decisions they should review when taking control of an existing person record. Preserve this as future work; no onboarding interface, checklist or notification infrastructure is authorised for the current update. The agreed current policy is to retain explicit grants, transfer pending decisions to the current controller, and remove the former steward's automatic control-based access. The wider follow-up handoff is still being finalised; this note does not claim that policy has been implemented.

## Design interview

All four interview rounds below are accepted, including the round 4 clarification
of question 11. The user approved the complete scope and delegation on
15 November 2026 and requested a self-contained handoff for a new implementation
chat. At interview completion implementation had not started; version 0.1.0 is now implemented and automated checks passed. See [Scope Review](<Scope Review.md>) for the approved
boundaries; the final brief is saved in
[Design Handoff - AcholiWeb Local Prototype](<Design Handoff - AcholiWeb Local Prototype.md>).

Round 1 is settled:

1. **First milestone:** Interactive demonstration for feedback, with a working
   backend and several hundred fake people; not merely a screen walkthrough.
2. **Design freedom:** Substantial changes are allowed with good explanations.
3. **Data boundary:** Synthetic data throughout, consistent with decision 1.
4. **Review setting:** Keep everything locally runnable.

Round 2 is settled:

5. **First connected workflows:** Accepted registration/family records,
   member discovery and restricted-field requests, plus professional/business
   profiles and business discovery. Defer BOQ/project libraries, AI/voice,
   live payments and internal staff HR until this connected core can be tried.
6. **Person identity:** Represent each person once, share that identity across
   family relationships, and distinguish a person from an optional member
   account. A relative may exist without a login. Editing authority was settled
   in rounds 3 and 4; automated identity reconciliation is not specified.
7. **Dataset:** Accepted 500 clearly synthetic people, varied
   circumstances and deliberately selected edge cases. Provide repeatable
   generation and a reset to the same starting dataset. Distributions are
   fictional, not demographic claims. Include enough meaningful variation for
   useful visualisations. Research Acholi names/context while accommodating
   international spouses and mixed naming traditions.
8. **Backend depth:** Accepted persisted local data that survives restarts; edits,
   directories and searches operate on the same records. Round 4 settles demo
   identity and subscription simulations. Restore the original
   starting dataset after experimental edits through the repeatable reset.

Subsequent branches depend on these answers:

- Milestone and review setting → first audience, journeys, success criteria and
  delivery scope.
- Data boundary and selected journeys → family-record meaning, ownership,
  visibility, role simulation and persistence.
- Selected journeys → business/profession relationships, subscription behavior,
  availability semantics, BOQ scope and support behavior.
- Agreed behavior and shortcuts → implementation approach and verification.

Round 3 is settled, with question 11 completed by question 14:

9. **Visualisation goals:** Start with a person-centred family explorer, an
   overview of current residence versus ancestral/home areas, and skills/business
   breakdowns. Select useful questions and drill-down behavior before libraries.
10. **Editing authority:** An account-linked person controls their own record;
    an unclaimed record has a designated steward, initially its creator.
    A demo administrator can correct or reassign stewardship. Defer collaborative
    edit proposals and formal disputes.
11. **Demo identity:** Accepted with the question 14 account-creation workflow:
    labelled password-free demo switching, quick account creation and curated
    review identities. Preserve the person/account distinction.
12. **Reset meaning:** Restore the entire demo state, including people,
    relationships, accounts, businesses and requests, to the versioned starting
    dataset through a confirmed reset action. Ordinary startup preserves edits;
    per-action undo and historical versions are deferred.
13. **Stack:** TypeScript, React/Vite, Fastify and SQLite, initially through the
    installed Node runtime's built-in `node:sqlite` module. Use explicit SQL
    migrations, Vitest and headless Playwright; defer chart-library selection.
    See [Research - Local Prototype Stack](<../research/Research - Local Prototype Stack.md>) for evidence and limitations.

Round 4 is settled; the user accepted all five recommendations:

14. **Account workflow:** No-password demo identity switching, plus a quick
    Create account action that links an existing person without an account or
    creates a new person with minimal details. Distinguish account-bearing people
    from person-only records and label curated review accounts by scenario.
15. **Family links:** Explicit parent-child and current/past spouse links with
    optional dates. Children need not belong to a recorded marriage. Derive
    grandparents through parents; allow unknown relatives. Relationship changes
    involving records outside the actor's control require the demo administrator.
16. **Restricted information:** Interpret children's-name protection as protecting
    minors under 18, rather than hiding every adult who appears as somebody's
    child in the shared family tree. Keep minor identities, email and phone
    hidden across directories, graphs and API responses until a requester-specific
    grant. Self/steward approves or denies; approved access is revocable. Use
    anonymous minor placeholders; keep uncertain-age child records restricted
    until adult status is established. Defer automated grant expiry.
17. **Skills/business records:** Several skills/professions per person, several
    businesses per manager, one managing account per business initially, and
    simple yes/no availability. Defer shared business editing and date calendars.
18. **Subscription behavior:** Simulate a subscriber entitlement on demo accounts
    for professional/business creation or editing; allow all member accounts to
    browse. No payment integration. Population/family editing and permission
    decisions remain free. Turning the flag off preserves read access to the
    member's own saved professional/business records.

Research informing later decisions is in
[Research - Acholi Context for Synthetic Data](<../research/Research - Acholi Context for Synthetic Data.md>). Observed name components and
regional anchors are evidence; proposed generator distributions and flexible
name-field design are recommendations, not accepted demographic facts or schema.

The repository `GLOSSARY.md` owns settled domain definitions. The first accepted
terms are Person and Member account. Repository `docs/adr/` records decisions
with a meaningful reversal cost, a non-obvious rationale and a real trade-off;
ADR 0001 records shared person identities independently of accounts.
