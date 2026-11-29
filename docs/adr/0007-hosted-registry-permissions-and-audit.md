---
status: accepted
---

# Hosted registry permissions and audit

Accepted on 23 November 2026 for the hosted registry. Implementation is pending. This decision builds on the prototype's [record-control rules](0003-record-control-and-restricted-information.md) and [consent workflows](0005-controller-consent-and-named-grants.md).

## Administrator sign-ins

Each administrator uses a separate, individually assigned sign-in for registry-wide administrative actions. Require MFA for that sign-in, preferably a passkey. The administrator uses their ordinary member account for personal use and any assigned stewardship or business management. They have a single person record in the registry. This keeps registry-wide powers out of everyday sessions.

## Stewards and business managers

All assigned stewards of a person record have the same steward permissions on that record. Each can act independently, including approving a claim to the record. All assigned managers of a business have the same business-manager permissions for that business and can act independently. An action by one steward or manager is sufficient for their side of a decision. Consent from another party is still required where the workflow calls for it.

## Audit logs

Keep an audit history of steward, business-manager and administrator actions so the team can reconcile disputes and conflicting changes. Record the individual actor, the authority they used, the affected record or business, the action, the time and what changed where applicable. Protect the history from modification or deletion through application permissions, including administrator permissions.
