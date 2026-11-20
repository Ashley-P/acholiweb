# AcholiWeb 0.1.1 My profile navigation

Implemented on 15 November 2026 from the approved My Profile Navigation handoff. My profile sits below Overview and above People & families in the existing responsive navigation. It opens the acting member's existing personal/contact details, family explorer and editing controls; own-record views highlight My profile.

Switching a demo identity from My profile keeps it open for the newly selected member. Switching elsewhere retains the original return to Overview. Following another person opens People & families; My profile returns directly to the acting member's own record. Existing disclosure, authority, subscription controls, saved-business locations and unsaved-work guards remain in use.

Version 0.1.1 is a discoverability fix. Seed baseline 1.0.0 and schema 1 are unchanged; no migration or reset is required. No new settings page, profile fields, permission rules or business/subscription redesign was added. The original 0.1.0 implementation note and portable handoff remain historical snapshots.

The complete npm run check passed: typechecking, all 18 integration checks, production build and all 13 headless browser journeys. New coverage exercises two identities, own/relative navigation, existing editing restrictions, keeping/discarding drafts and saving while staying in My profile. The first navigation test failed before implementation because the button was absent, then passed. Desktop and 390-pixel mobile captures were inspected. Tests used isolated data and no visible browser windows.

Independent Standards and Spec review against starting commit 3c64e9e found zero findings. Verification detail is recorded in E:/Projects/acholiweb/docs/verification/my-profile-navigation.md. Human confirmation that the shortcut improves discoverability remains pending.