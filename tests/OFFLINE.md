# Offline cache regression checks

Run `node tests/offline-cache.cjs`. This executes only the landing/cache UI
scripts with simulated AppCache events; it never runs exploit code or payloads.
Cases cover slow initial installation, download completion, disconnected
manifest checks with an existing cache, missing/obsolete caches, update reloads,
unsupported firmware, and exact query-string navigation entries.

After staging changed source files, run `python tools/refresh-cache.py`, review
and stage the changed manifests. A manifest must change whenever cached content
changes, or consoles may continue using the previous installed version.

2026-12-06: HTTP audit checked 313 deployed URLs (13 manifests): all returned
HTTP 200 and all manifests used text/cache-manifest. This is not a physical
PS4 test. One content comparison ran concurrently with a local cache-page edit;
the differing file was a local change, not a missing deployed resource.

Physical PS4 14.02 acceptance check: open /ps4/1402/ online and wait until the
cache installation completes. Close the browser, disconnect the Internet, then
reopen that same URL. Repeat via /ps4/ after its separate menu cache has installed.
The browser must reach the locally cached run page. A failed manifest update
must not be reported as loss of an otherwise installed cache.

Follow-up audit, 2026-12-06: 51 simulated scenarios now include first-install
checks/downloads lasting longer than 60 seconds for 5.05, 1300 and 1352, plus
CSSFontFace latest/stable update selection and offline status. The 14.00 landing
page also handles an already-IDLE cache when the completion event has passed.
`python tests/check-manifests.py` checks all 13 manifests, 713 resource/fallback
entries and the syntax of 53 UI/inline scripts without executing payloads.
The 6.72 manifest and scripts passed the static checks; it has manual launch and
does not use the affected automatic-start watchdog. Physical-console testing
is still required for each firmware; these checks do not emulate a PS4 browser.
