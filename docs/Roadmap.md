# AcholiWeb Roadmap

AcholiWeb 0.10.0 is a local stakeholder prototype with synthetic records, persistent registries, family and business consent workflows, and nine visualisations. The work below has no assigned release or schedule. [Current prototype](../README.md)

## v0.9.0 review items

- Require dual agreement for removal of relationships.
- Add sibling relatives.
- Support multiple stewards. [Existing roadmap item](#record-control-and-discovery)
- Automatically propagate information access.
- Make information access time-limited.
- Update the family tree.
- Add more detailed business profiles.
- Support proof of skills.
- Add a calendar.
- Reorganise Family Explorer.
- Label individuals in Community Network.
- Update Constellations controls and legend.
- Show residence by country in Connections Flow.
- Confirm project credits, any accreditation and copyright wording for the Credits page.
- Connect the suggestion box to a team-monitored feedback destination.
- redesign overview page

## Record control and discovery

- **Multiple stewards for an accountless person record.** Added to the roadmap on 20 November 2026. Decide who can appoint or remove a steward, which profile edits and consent decisions each steward can make, how disagreements are resolved, and how pending requests and existing grants are handled when stewardship changes or the person takes control. The current single-steward decision remains the baseline for that design. [Record control](adr/0003-record-control-and-restricted-information.md) · [Consent workflows](adr/0005-controller-consent-and-named-grants.md)
- **Account takeover onboarding.** Show a new account holder the existing information-sharing grants and pending decisions when they take control of an existing person record. [Project direction](<design/Project Direction.md#future-onboarding-review-after-taking-control>)
- **First-account onboarding.** Provide a guide or tour when someone first creates an account, so they can find their way around and try their first tasks.
- **Relative discovery.** Explore richer search and profile cards to help people distinguish similar names. [Project direction](<design/Project Direction.md#future-relative-discovery>)
- **Business associations and visibility.** Explore associations involving accountless people or minors, anonymous staffing counts and broader sharing. [Consent delivery brief](consent-delivery-brief.md#document-later--excluded-now)

## Visualisation proposals

- Explore finding a recorded connection path between two people, recoverable exploration history, named bookmarks and additional motion treatments. [Group carry trial](group-carry-trial.md#proposals-awaiting-decisions)
- Saved views and exports are deferred. [Visualisation limits](visualisations.md#data-and-presentation)

## Stakeholder review

- Review usability, visual design, assistive technology and cultural fit. The Extended family trial surfaced two specific review topics: keeping the current lineage legible in deep trees and making dense family networks easier to read. [Consent delivery brief](consent-delivery-brief.md) · [Group carry trial](group-carry-trial.md) · [Extended family trial](extended-family-trial.md)

## Production decisions

Hosting or handling real participants would require verified identities, stronger security and data governance, and operational backups. The supplied SRS also describes fuller census and professional records, live payments, BOQ and project portfolios, support and staff administration. Their inclusion would require a separate scope decision. [Reference departures and restoration work](reference-departures.md)
