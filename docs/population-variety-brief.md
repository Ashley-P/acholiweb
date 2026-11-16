# Population variety patch

User request: the Population demo has too many duplicated names; spread people
more widely outside Uganda, around the world. Preserve the existing registries
and workflows. Starting commit f61d6f070948bf1c79fed3dc321d4620725f8846 on master.

Routine implementation choices communicated in chat: keep the 20 core scenario
people unchanged; give the generated seed distinct full names using more given
names with the existing bounded Acholi components. Keep IDs as identity and allow
real/user-entered duplicates. Spread roughly 80% of background residences across
inhabited world regions, keeping home/birth areas mainly Uganda-based as fictional
diaspora data. This is demonstration variety, not demographic evidence.

Only fresh seeds or explicit administrator Population reset adopt the new data.
Never overwrite existing experiments on startup or reset another registry.
Version the changed Population baseline separately; bootstrap reports persisted
metadata accurately. No new charts, permissions, fields, schema or account flows.
Use existing isolated HTTP and hidden browser checks; review and commit through
the established workflow. Do not restart or reset the user's running app.
