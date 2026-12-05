# 3.7 Testing and Validation — PATNEX Version B_2

## Scope and evidence

Validation was limited to checks run against the current local Version B_2 files. Checks completed: local-reference inspection of the root page and all 15 HTML pages, plus Node.js syntax checks for all 14 JavaScript files. A live browser session could not be started because the environment denied opening a local server socket. Interactive feature outcomes are therefore marked **Not tested**, not successful.

## 3.7.1 Functional Testing

| Test | Action performed | Actual result | Status |
|---|---|---|---|
| Pattern Editing | No interactive edit/add/delete/curve operation was run. | Runtime behavior of pattern-piece editing is unverified. JavaScript syntax checks do not confirm editing works. | Not tested |
| Measurement Adjustment | No measurement was changed in the running application. | Whether measurements update pattern geometry is unverified. | Not tested |
| Size Grading | No grading rule was applied to a project. | Generated sizes and rule accuracy are unverified. | Not tested |
| Pattern Validation | No validation was run against a live pattern. | Missing-piece/data detection and warning display are unverified. | Not tested |
| Seam Allowance | No allowance was applied to a live pattern piece. | Display and geometry of the allowance are unverified. | Not tested |
| Project Management | No project was created, saved, and reopened in the UI. | Persistence across reload/reopen is unverified. | Not tested |
| File Export | No export was triggered from the application. | Export generation and output-file contents are unverified. | Not tested |
| Local asset and page references | Inspected `href` and `src` references in the root page and all 15 page files. | Zero missing local references after correcting root `index.html` paths. | Passed |
| JavaScript syntax | Ran `node --check` on all 14 files in `assets/js`. | All 14 passed syntax parsing. This checks syntax only, not runtime behavior. | Passed |

## 3.7.2 Integration Testing

| Scenario | Procedure | Actual result | Status |
|---|---|---|---|
| Measurements → pattern geometry → grading → validation → save/export | Change measurements, inspect the pattern, apply grading, run validation, then save and export the same project. | Not executed because the local browser/server session was blocked. Data consistency across these steps remains unverified. | Not tested |
| Project save → reopen → verify edits | Make a pattern or measurement change, save, reopen the project, and compare its values and geometry. | Not executed; persistence and cross-feature data transfer remain unverified. | Not tested |

## 3.7.3 Usability Testing

No moderated or unmoderated user session, task timing, completion-rate measurement, or participant feedback was collected. Ease of opening a project, navigating the workspace, selecting/editing a piece, changing measurements, and finding tools is therefore **not evaluated**. A follow-up usability round should ask representative users to complete these tasks and record completion, errors, time, and comments before proposing interface changes.

## 3.7.4 Testing Limitations

These results apply only to the checks listed above and to the current Version B_2 files. Static reference and syntax checks do not prove that interactive features work correctly. Live browser testing was blocked because the environment refused a local server socket. No evidence was collected for production accuracy, military-standard compliance, fit, material behavior, manufacturing readiness, or size-grading accuracy. Such claims require separate domain review and validation against approved specifications and physical or production samples.

## Defects and follow-up

- **Fixed:** Root `index.html` used a `base` path and asset paths suited to a file inside `pages/`; these references were corrected so assets resolve from the version root.
- **Open:** Run the functional and integration scenarios above in a browser-enabled environment, capture observed results, and update each status with evidence.
- **Open:** Conduct usability sessions and document participants, tasks, observations, and resulting UI changes if feedback is gathered.

## Test execution update — 2026-12-05

Attempted to begin live testing by checking for a local server, checking available browser sessions, opening the B_2 `index.html` in a separate Chrome window, and controlling the existing Edge window. No project server or test results were present. The existing Edge window was minimized and computer-use control could not access it; the separate Chrome launch did not expose a controllable test tab. The environment had also denied opening a local server socket. No interactive test action was completed in this attempt. Functional, integration, and usability tests remain **Not tested**; do not treat them as passed.

To proceed with genuine interactive testing, the B_2 application needs to be opened in a controllable browser session (or an approved local test server/browser environment). Preserve existing user projects and use a clearly disposable test project for create/edit/save/delete/export checks.

## Attempted live test session — 2026-12-05

**Environment discovery:** Version B_2 is a static HTML/CSS/JavaScript application with 15 pages under `pages/`, a root `index.html`, and local engines for geometry, measurements, grading, validation, seam allowances, project management, and export. No server process, listening port, or existing test results were found. Python and Node are installed; Playwright/Puppeteer/jsdom are not available.

**Attempts and observed blockers:**
1. Started a local Python HTTP server at `127.0.0.1:8766` with the B_2 directory as its root. Python exited immediately with `PermissionError: [WinError 5] Access is denied` while changing into the OneDrive project directory. Granting read access and network permission did not resolve it.
2. Tried opening the project through the system default browser. The existing Edge PATNEX window was minimized and not controllable through the available desktop interface.
3. A separate Chrome launch did not provide an isolated controllable page. The visible Chrome window was an Overleaf session; automatic review rejected navigating that tab because unsaved work could be disrupted.
4. The isolated in-app browser rejected `file://` URLs; its policy permits only HTTP/HTTPS. No permitted local server could be started.

**Tests executed interactively:** None. No pattern, measurement, grading, validation, seam allowance, project registry, or export actions were performed. Functional, integration, and usability test statuses remain **Blocked** (not Passed or Failed).

**Practical way to unblock:** In a separate terminal on the user's machine, run `cd /d C:\Users\rubro\OneDrive\Desktop\Patnex\version-b_2` and `py -m http.server 8766 --bind 127.0.0.1`, then open `http://127.0.0.1:8766/` in a separate browser window or fresh in-app browser tab. Keep the Overleaf tab untouched. Once that URL is available in a controllable browser session, execute the tests using a disposable test project; ask a human participant to perform usability tasks if required. Stop the local server after testing.

## Interactive results — correct Version B_2 path, 2026-12-05

The server on `http://127.0.0.1:8765/` served the PATNEX parent folder; the correct Version B_2 entry point was `http://127.0.0.1:8765/version-b_2/`. The UI confirmed `PATNEX STUDIO · VERSION B_2` and displayed the military uniform design workspace. Testing used an in-app browser tab and a project named `QA Disposable Test`; no existing external project was deliberately opened.

| Test | Actual steps | Expected result | Actual result | Status | Issue / correction |
|---|---|---|---|---|---|
| Pattern Editing | In Pattern Editor, clicked Duplicate, renamed the copy to `QA Edited Piece`, and saved geometry. | New piece appears with the edited name and remains after reopening. | A fifth piece appeared as `QA Edited Piece`; after saving and reopening the QA project it was still listed. The list's displayed count remained 4 while five piece buttons appeared. | **Failed** (core edit persisted; count display inconsistent) | Piece counter appears stale by one. Investigate after approval; no code changed during testing. |
| Measurement Adjustment | Duplicated the demonstration measurement profile; changed chest from 96 to 100 cm; saved; checked the profile preview; navigated to Pattern Editor and back. | Saved measurement remains available and produces an observable pattern update. | Fit-reference preview showed 100 cm immediately after save. Pattern geometry remained at its initial 8-vertex / 8-edge outline. On returning to Measurements the copied profile was absent and the list returned to 2 profiles. | **Failed** | Profile save did not persist through navigation in this run, and the measurement change did not update pattern geometry. |
| Size Grading | Selected vertex `V-FS-FR-01-1`; entered DX=15 and DY=12; targeted size L; clicked Apply rule and checked L overlay. | Derived L outline differs at the selected vertex by the entered DX/DY. | Rule inputs reset to DX=0, DY=0, target S after Apply. The L outline path exactly matched the M base path; the UI said physical DX/DY unavailable. | **Failed** | Physical calibration/unit unavailable and the grading rule did not produce visible geometry change. |
| Pattern Validation | Opened the Front panel boundary, ran Validate piece, inspected boundary and result list; then closed the boundary. | Open boundary is detected and clearly reported as a validation issue. | UI showed Boundary: Open (7 edges), then report included “Front panel is an open boundary. Close the boundary if a closed pattern piece is required.” It was classified as info; 0 errors, 0 warnings. Closed the boundary afterward; UI reported “Boundary closed,” 8 edges. | **Passed** (detection); severity is informational | No defect for detection. Consider whether an open boundary should be a warning/error based on intended production rules. |
| Seam Allowance | Enabled “Enable seam allowance” on the test piece; inspected status and output. | Allowance geometry appears around the piece at the selected distance. | Status changed to Enabled, but UI stated “Project calibration is required before seam allowance is generated”; no offset could be verified. | **Blocked** | Calibrate project/reference distance, then rerun. |
| Project Management | Created `QA Disposable Test` through New Project; duplicated/renamed a piece, saved geometry; opened My Projects and reopened the project. | Project and edits persist after reopening. | Project appeared in project library with 5 pattern pieces; reopening returned to `QA Disposable Test` and `QA Edited Piece` remained. | **Passed** | Prototype stores data in this browser, not on a server (as UI states). |
| File Export | Attempted to open Export & Print after the preceding tests. | Export action creates a file that can be reopened and checked. | Server connection was refused before the page loaded; no export was started and no file was created. | **Blocked** | Restart server and open the version-specific route, then run export and inspect the downloaded file. |
| Integration: measurement → pattern → grading → validation → save/export | Changed a copied measurement; inspected geometry; attempted a grading rule; validated an open boundary; saved/reopened QA project. | Each step consumes the preceding result without losing data; export reflects the saved result. | Validation and save/reopen worked on the QA project. Measurement profile disappeared on navigation; geometry did not change from the measurement; grading did not alter L geometry; export could not run after server disconnect. | **Failed** | Cross-feature propagation is not demonstrated; export remains blocked. |
| Integration: save → reopen | Saved geometry and reopened `QA Disposable Test` from My Projects. | Saved edits are present after reopen. | QA project and renamed fifth piece were present after reopen. | **Passed** | Project library showed 5 pieces, while editor counter showed 4. |
| Usability | No independent human participant was available; agent operated the browser. | Participant completes tasks; completion time, errors, and comments are recorded. | No participant data collected. | **Not tested** | Requires a real participant; agent interaction is not a usability study. |

### Run interruption and remaining tests

The server connection at port 8765 was refused when opening Export & Print. Export and subsequent browser checks (including full curve-edit behavior) were not completed. Restart from the PATNEX parent directory using `py -m http.server 8765 --bind 127.0.0.1`, then use the specific B_2 URL `http://127.0.0.1:8765/version-b_2/`. Avoid the parent gallery URL when running B_2 tests. Continue with export formats and file integrity, seam allowance after calibration, grading after establishing supported physical calibration, actual curve/point editing, and a human usability session.

No application source files or design were changed during these tests. A disposable QA project was created in the isolated test browser; it was left intact when the server stopped, and no user projects were deleted.
