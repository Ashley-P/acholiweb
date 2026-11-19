# Extended family Population trial

AcholiWeb 0.9.0 adds **Extended family demo** as a separate registry. Its baseline is 1.0.0 and uses `extended-family.sqlite`. Selecting it first creates the file. The administrator's normal reset restores only the active registry. Scenario and the original Population retain their own files and baseline versions.

## Try the family

1. Restart the built app if a previous backend is running, then choose **Extended family demo** in **Registry**.
2. Open **Visualisations → More views → Family explorer**. Use **Find a person** to find `p021`, the founding ancestor used for the trial. Use **Centre on this person** if the ancestor is selected in another person's tree. Follow a child, then continue down the branch. **More relatives** reveals entries in wide branches.
3. Open **Community network** and compare the overview with the view after finding `p021` and following a child. **Return to overview** fits all 5,000 records while keeping the inspector open.

## What is in the seed

- **4,930 of 5,000 people** are connected through recorded parent–child or spouse links in one extended family across nine generations. Fifty generated standalone records and the 20 Scenario fixtures provide comparison cases.
- The seed created 768 groups of recorded children, with between one and 12 children per group. The earlier set of 172 groups averaged 6.66 children. The 596 more recent groups averaged 5.31. Some children have one recorded parent. Co-parents share family links through their children and some also have spouse links.
- The 2022 Uganda Demographic and Health Survey reports **5.2 births per woman** for the Acholi survey region and **7.1 children ever born** on average to women aged 40–49 in that region. Those numbers informed the two sets of weights. Connectivity, the historical dates, the mix of sibling sizes and the largest groups are synthetic stress-test choices. [Uganda Bureau of Statistics, table 5.2](https://www.unicef.org/uganda/media/16731/file/UDHS-2022-Report.pdf).
- The earliest 128 generated records omit birth years because the app accepts known birth years from 1900. The youngest generation includes protected minors. An ordinary viewer can follow their permitted family links using anonymous record labels.

## Headless trial

The trial followed `p021 → p025 → p033 → p116 → p279 → p483 → p841 → p1784 → p4782` in Family explorer and then followed all eight parent links back from a tree centred on `p4782`. It also centred on `p074`, used **More relatives**, and reached the twelfth recorded child. The same viewer saw all 5,000 network marks, travelled to `p021`, followed a child and returned to the overview. Its projection had 8,211 parent and spouse links and 2,116 protected identities.

At 1366 × 768, branch-by-branch exploration kept the selected card, path text and person inspector useful. By generation nine the diagram showed 66 cards across a scrollable stage. Earlier generations were outside the viewport, and the cards and labels were small at the initial fitted scale. Centre on this person made it straightforward to turn around and follow the route back. The fixture exposes the need for a clearer overview of the current lineage during deep exploration.

The network overview drew one dominant island and two smaller ones, with 52 records outside visible family links. In both the 1366 × 768 overview and the 2556 × 1276 capture with the inspector open, the dense crossing lines obscured the large family's internal structure. The finder, selected neighbourhood and link list made one-to-one navigation usable. Many unrelated edges still cross behind the selected family links.

| Interaction | Observed time |
| --- | ---: |
| Create and select the isolated registry | 0.40 s |
| Wait for all 5,000 network marks after activating the view | 3.37 s |
| Find the founder and settle the network camera | 1.24 s |
| Follow a child and settle the network camera | 0.99 s |
| Follow eight child links in the tree | 2.79 s |
| Follow eight parent links in the tree | 2.55 s |

These are single headless Chromium observations at 1366 × 768, including browser automation overhead. Network camera interactions were recorded. The child route included two screenshot captures. The timings describe this run. Human feedback on legibility and whether the interactions feel natural remains pending.

Run `npm run verify -- test:e2e --workers=1 tests/e2e/extended-family.spec.ts` with local loopback available to repeat the journey on an isolated registry. Set `ACHOLIWEB_EXTENDED_CAPTURE=1` for the optional WebM in the Playwright results directory. Screenshots and `trial.json` are written in either mode.

## Verification

- The isolated HTTP checks confirmed the connected component, nine-generation maximum, chronology where both years are recorded, protected identities and deterministic reset. The original Population file remained byte-identical during the new registry's reset test. The checkout's existing data files matched their initial hashes.
- The full gate passed typecheck, 70 HTTP and unit tests, the production build and 52 of 54 browser journeys, including the extended-family test. The two timed-out globe journeys both passed on an exact one-worker rerun. [Full gate](../.scratch/verification/2026-11-19T22-49-10.603Z-632c26f3-b790-4ac1-a596-88feaa39e50c/summary.json) · [Focused follow-up](../.scratch/verification/2026-11-19T22-52-20.934Z-4b57c27f-accf-4d4a-9536-e3dbbf4375d3/summary.json).
- The initial sandboxed registry tests hit loopback permission failures. The full gate ran with isolated loopback available. Early recorded trials corrected the target-child selector and explicitly re-rooted the tree on the founder after the network handoff. The final dedicated capture passed. [Recorded trial run](../.scratch/verification/2026-11-19T22-48-43.673Z-13154266-fb00-40c9-8cf9-76c489c5ff30/summary.json).
