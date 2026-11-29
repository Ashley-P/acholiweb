# GoAcholi256 Roadmap

GoAcholi256 0.11.0 is a local stakeholder prototype with synthetic records, persistent registries, family and business consent workflows, and nine visualisations. The work below has no assigned release or schedule. [Current prototype](../README.md)

## v0.9.0 review items

- Require dual agreement for removal of relationships.
  - **Agreed direction.** For a relationship between two accounts, either account can request removal. The request counts as that account’s approval. The other account can approve or decline, following the spouse proposal flow. Remove the link only when both agree. Marking a spouse relationship as Past remains a separate action that keeps the link in the family history.
- Add sibling relatives.
- Support multiple stewards. [Existing roadmap item](#record-control-and-discovery)
- Automatically propagate information access.
- Make information access time-limited.
  - **Agreed direction.** The person granting access sets the expiry date. For a person without an account, their steward sets the expiry date on their behalf.
- Update the family tree.
- Add more detailed business profiles.
- Support proof of skills.
- Add a calendar.
- Reorganise Family Explorer.
- Confirm project credits, any accreditation and copyright wording for the Credits page.
- Connect the suggestion box to a team-monitored feedback destination.
- **Delivered in 0.11.0.** Overview uses layout A with the v5.0 blue-and-gold light and dark themes and the elephant flag. The earlier six palettes and crest are retained in the comparison prototype. [Palette prototype](../src/client/palette-refinement-prototype.html)

## Hosted demo beta

Prepare a production privacy notice for the actual hosted operator, data flows and retention. Arrange local cultural review of the v5.0 editorial copy and establish ceremony media permissions before publishing the material.

The stakeholder responded positively to the demo and wants to test it with real participants. Polish the demo first and agree which v0.9.0 review items should be addressed before testing.

Bring forward deployment of the demo and account creation so testers can sign in with their own accounts. The tester group and tasks are open. [Proposed record-claim flow](#record-control-and-discovery)

**Agreed direction.** The first hosted beta uses individual email invitations with self-service sign-up. Each link is single-use, expires and is tied to the invited email address. The team can resend or revoke invitations. Use a managed provider for sign-in and account recovery, with passkeys where supported, a fallback for testers and MFA for administrators.

Administrators use separate, individually assigned sign-ins for registry-wide actions. Audit logs support review of steward, business-manager and administrator actions. [Hosted registry permissions and audit decision](adr/0007-hosted-registry-permissions-and-audit.md)

The proposed first milestone is that a tester can follow an invitation, create and sign in to their account, and complete one agreed task on the hosted demo. [Restoration work before broader use](reference-departures.md#restoration-work-before-broader-use)

### Development and beta updates

The hosted beta starts with the real registry. Keep synthetic records in development. Use separate environments and SQLite data directories. Build and test new changes in development. The hosted beta runs an explicitly approved release.

Update the hosted beta during a short maintenance window. Stop the beta app and back up its database before applying the update or any migrations. Start the updated app with the beta data, verify sign-in and one agreed tester task, then reopen access.

## Record control and discovery

- **Record claims at sign-up.** In the proposed flow, an invitee can request control of their existing accountless person record. The request goes to the assigned steward for review. Approval links the member account to that same person record and transfers control to the member. What evidence the steward needs to verify the claimant's identity is open. [Record control](adr/0003-record-control-and-restricted-information.md)
- **Multiple stewards for an accountless person record.** Added to the roadmap on 20 November 2026. All assigned stewards have equal permissions on the record and can act independently, including approving a record claim. Open questions include who can appoint or remove stewards and how changes in control affect pending requests and existing grants with multiple stewards. The current prototype supports one steward per accountless person record. [Hosted registry permissions and audit decision](adr/0007-hosted-registry-permissions-and-audit.md)
- **Account takeover onboarding.** Show a new account holder the existing information-sharing grants and pending decisions when they take control of an existing person record. [Project direction](<design/Project Direction.md#future-onboarding-review-after-taking-control>)
- **First-account onboarding.** Offer an interactive tour when someone first creates an account, so they can find their way around and try their first tasks.
- **Relative discovery.** Explore richer search and profile cards to help people distinguish similar names. [Project direction](<design/Project Direction.md#future-relative-discovery>)
- **Multiple business managers.** All assigned managers have equal permissions for their business and can act independently. The current prototype supports one manager per business. [Hosted registry permissions and audit decision](adr/0007-hosted-registry-permissions-and-audit.md)
- **Business associations and visibility.** Explore associations involving accountless people or minors, anonymous staffing counts and broader sharing. [Consent delivery brief](consent-delivery-brief.md#document-later--excluded-now)

## Visualisation proposals

- Explore finding a recorded connection path between two people, recoverable exploration history, named bookmarks and additional motion treatments. [Group carry trial](group-carry-trial.md#proposals-awaiting-decisions)
- Saved views and exports are deferred. [Visualisation limits](visualisations.md#data-and-presentation)

## Stakeholder review

- Review usability, visual design, assistive technology and cultural fit. The Extended family trial surfaced two specific review topics: keeping the current lineage legible in deep trees and making dense family networks easier to read. [Consent delivery brief](consent-delivery-brief.md) · [Group carry trial](group-carry-trial.md) · [Extended family trial](extended-family-trial.md)

## Production decisions

Hosting or handling real participants would require verified identities, stronger security and data governance, and operational backups. The supplied SRS also describes fuller census and professional records, live payments, BOQ and project portfolios, support and staff administration. Their inclusion would require a separate scope decision. [Reference departures and restoration work](reference-departures.md)
