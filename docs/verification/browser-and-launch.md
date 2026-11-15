# Browser and launch verification

Checks run headless on 15 November 2026. The built app is served by Fastify against a disposable database on loopback port4173. Browser automation uses explicit `headless: true`; no browser, trace viewer or report window was opened on the user's desktop. The sandbox denied loopback sockets, so real-HTTP/browser checks used the tool's approved escalation path. Fastify injection tests do not require that socket access.

## Observed regression cycles

**Business-sector drilldown.** `npm run test:e2e -- tests/e2e/journeys.spec.ts` reproduced the actual UI bug: the Businesses tab had `aria-pressed="false"` after selecting a business-sector bar. The shared chart callback omitted the destination tab. Separate explicit skill/business facets now open the correct tab and exact category/skill. The same check passed after the fix.

**Development-proxy mutation.** A hidden `node scripts/dev.mjs` smoke run started Vite5173 and Fastify3001 with a disposable database. A POST with the matching browser Origin received403. Ranked hypotheses were rewritten Host, an incorrect backend comparison, and a probe-origin difference. Inspection of the installed Vite implementation confirmed string proxy shorthand enables changeOrigin. The minimized permanent `tests/dev-proxy.test.ts` kept the actual checked-in proxy shape and substituted only isolated ports: expected201, received403 (red), then201 after setting changeOrigin:false (green). The original documented development launch/write/read smoke passed afterward. The backend origin restriction was preserved. Both developer processes were stopped; no debug instrumentation was added.

## Rendered inspection

Headless captures were inspected as saved pixels, not inferred from a successful build. Initial desktop overview/family captures were1440 pixels wide (viewport1440×1000), with full-page content; the mobile overview used390×844. Composition, text wrapping, navigation, charts, family groups and content geometry were readable without main-document horizontal overflow. A clipped decorative letter in the mobile hero was observed and the narrow-screen artwork was subsequently hidden. Final captures are refreshed by the final browser suite.

Native dialog opening/closing preserves focus within the dialog and returns it to the launching action. The desktop/mobile representative journey asserts zero uncaught page errors and no document overflow. Touch-device feel, screen-reader behavior, human usability, visual approval and cultural review are unverified.

One early geography test assumed the seed had an identity-visible person with an empty residence. The seed had empty home areas instead, so the locator timed out; this was a test-fixture error, not evidence of a product defect. The test now explicitly creates an adult with no recorded residence before checking that drilldown.

The final complete results and links are recorded in completion.md. Historical failures above are retained as diagnosis evidence rather than presented as current failures.
