# AcholiWeb 0.4.1 — Population names and worldwide residences

Implemented on 16 November 2026 from the user's request for fewer duplicate names
and a much wider worldwide spread. Population baseline advances to 1.1.0;
Scenario/legacy baselines remain 1.0.0 and schema stays 2.

The Population seed now has 5,000 distinct full names rather than 245. It combines
more ordinary given names with the existing bounded Acholi components. Identity
remains the person ID; users can still create people sharing a name. Of 4,980
background records, 3,984 reside across 59 overseas cities in 42 countries and
996 in Uganda. Home areas/birthplaces stay mainly Uganda-based for a fictional
diaspora demonstration. No demographic or cultural representativeness is implied.
The 20 core scenario records, family graph and consent examples are unchanged.

Existing files are never automatically reseeded. A fresh Population file or an
administrator-confirmed Population reset adopts the new baseline; reset discards
that registry's current experiments only. Bootstrap reports the actual saved
baseline, while reset previews show the available target. The user's data and
processes were left unchanged.

The complete hidden check passed 65 integration/tooling tests and 30 browser
journeys in 47.460s. Review found and corrected reset-version wording; the checked
build and added browser case passed afterward. Both review axes have zero
remaining findings. There are 31 browser cases with passing full/focused evidence;
no second complete run is claimed. Human acceptance remains pending.

Evidence: `E:/Projects/acholiweb/docs/verification/population-variety.md`.

Local commit: `e6ecff3` on master; no push. The user's backend still reports
0.4.0. Restart it before the explicit Population reset; no reset/restart was
performed by this delivery.
