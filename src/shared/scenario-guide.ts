import type { ScenarioGuideEntry } from './registry-contracts';

/** Both registries start with this core cast; examples assume their reset baseline. */
export const SCENARIO_GUIDE: ScenarioGuideEntry[] = [
  {
    id: 'family', title: 'Family explorer', actorId: 'a-review',
    startingState: 'Henry has parents, grandparents, two current spouses, a past spouse and an adult child.',
    steps: ['Open My profile and follow a parent or child to explore the same shared records.', 'Switch to Grace Atim to inspect Sam Mwaka in the dedicated Siblings group.', 'Use Add relationship to select an existing person or create a new accountless relative.'],
    expected: 'Connections are shared records. Siblings derive from a recorded shared parent; full/half status is not inferred. Newly created relatives are stewarded by their creator.',
  },
  {
    id: 'access', title: 'Private information and field decisions', actorId: 'a-steward',
    startingState: 'Esther has a pending identity request for Sam Ocen (p005); Grace controls the decision. Grace also stewards Joy, whose child age is uncertain.',
    steps: ['Open Requests and inspect Information about versus Requested by.', 'Approve or deny Sam’s protected identity independently of contact information.', 'As Esther, open Henry and request Email and Phone together with one reason; as Henry, decide the fields separately.'],
    expected: 'A multi-field bundle counts as one pending item until every field is decided. Restricted values remain absent without the relevant named grant.',
  },
  {
    id: 'sharing', title: 'Proactive sharing and revocation', actorId: 'a-steward',
    startingState: 'Esther has an approved email grant for Grace and a proactive email grant for Grace Ayoo (p020). Ruth’s phone request for Daniel was denied.',
    steps: ['Open Requests → Shared access to inspect recipients and fields.', 'Open Grace Ayoo (p020) and use Share information to preview a named phone grant to Esther.', 'Preview Revoke all access to my information, then compare the separate revoke controls for stewarded records.'],
    expected: 'The preview names the exact subject, recipient and fields. Blanket revocation affects Grace’s own record only; stewarded people have separately scoped actions.',
  },
  {
    id: 'family-proposals', title: 'Family proposals', actorId: 'a-admin',
    startingState: 'Grace proposed a parent connection from Daniel Owor (p007) to Morgan Ellis (p018). Alex is Morgan’s steward and has the pending decision.',
    steps: ['Open Requests and inspect the proposed direction and relationship details.', 'Approve or decline the parent connection.', 'As Grace, inspect the outgoing result.'],
    expected: 'A pending claim does not appear as an established family link. Approval updates the canonical graph; declining leaves it unchanged.',
  },
  {
    id: 'corrections', title: 'Family corrections and administrator review', actorId: 'a-admin',
    startingState: 'A correction to Esther → Sam Ocen is already escalated. A separate correction to Daniel → Ruth was declined and is ready for Grace to escalate explicitly.',
    steps: ['Inspect the escalated case’s relationship details, original reason, refusal and escalation notes.', 'Keep the connection or approve the correction.', 'As Grace, find the declined Daniel → Ruth correction in outgoing requests and choose Ask administrator to review.'],
    expected: 'Incorrect-link corrections wait for agreement or administrator resolution. Marking a current spouse as Past is a separate immediate action available to either controller.',
  },
  {
    id: 'associations', title: 'Business association and role consent', actorId: 'a-requester',
    startingState: 'Esther has a Language tutor association awaiting confirmation for b003. Her confirmed b004 association is Hidden with agreed role Bookkeeper; a Coordinator role change awaits Grace’s decision.',
    steps: ['Inspect the association proposal in Requests and approve or decline it.', 'Open My saved work or Esther’s profile to inspect the Hidden association and visibility levels.', 'As Grace, inspect the pending role change; Bookkeeper stays agreed until approval.', 'Turn subscription off to try hiding/reducing visibility or ending an association.'],
    expected: 'Both parties agree on association and role. The person owns visibility. Proposing, confirming and revealing more require subscription; withdrawal and privacy reduction remain free.',
  },
  {
    id: 'subscription', title: 'Subscriptions and saved work', actorId: 'a-basic',
    startingState: 'Ruth is a non-subscriber with a saved professional profile and two businesses.',
    steps: ['Open Skills & businesses → My saved work.', 'Inspect saved records with subscription off, then turn the demo subscription on to enable editing.', 'Turn it off again and verify that the saved work remains readable.'],
    expected: 'Subscription gates commercial creation/editing rather than deleting saved records. Population/family editing and information-consent decisions remain free.',
  },
  {
    id: 'accounts', title: 'Accounts and record stewardship', actorId: 'a-steward',
    startingState: 'Daniel Owor (p007) is an adult accountless person stewarded by Grace. An unclaimed incomplete record (p017) is also available.',
    steps: ['Inspect Daniel’s person-only record and stewardship label.', 'Use Create account to link an existing accountless person or create a new minimal person.', 'Use the administrator identity to inspect stewardship reassignment for an accountless person.'],
    expected: 'Linking creates one account without duplicating the person. Control transfers, explicit grants remain, and pending decisions follow the current controller. Identity claiming is only a password-free demo simulation.',
  },
  {
    id: 'editing', title: 'Inline profile editing', actorId: 'a-review',
    startingState: 'Henry controls his own person record and can edit it directly on My profile.',
    steps: ['Choose Edit person, change a name or place, and try Save changes or Cancel editing.', 'A known invalid age change demonstrates retained input after validation failure.', 'Changing registry deliberately discards unsaved drafts without a confirmation.'],
    expected: 'Ordinary profile/navigation guards remain. Registry switching clears the editing context and keeps each registry’s persisted data separate.',
  },
  {
    id: 'reset', title: 'Reset registry', actorId: 'a-admin',
    startingState: 'Scenario demo and Population demo have separate complete baselines and saved edits.',
    steps: ['Open Demo administration and read the active registry named by Reset.', 'Confirm only when ready to discard experiments in that registry.', 'Switch registry to inspect its independently preserved state.'],
    expected: 'Reset restores only the named active registry. These examples describe the reset baseline; later experiments can change their starting conditions.',
  },
];
