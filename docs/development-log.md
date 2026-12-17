# 开发日志

## Phase 0 — `chore/bootstrap`

- 日期：2026-10-20（Asia/Singapore）
- 工具链：`Get-ComputerInfo` 报告 Windows 10 Pro build 26200；Git 2.42.0.windows.2；Node v22.20.0；npm 10.9.3；pnpm 10.12.1；Rust 1.98.1；Cargo 1.98.1；VS 2022 Build Tools 17.14.37628.2；Windows SDK 10.0.26100.0；WebView2 Runtime 155.0.4283.62。
- 参考仓库：Course-Block `b0ead20ae854a7cb5432b23f23138be908d5565c`；Canvas-Helper `780001ecb7e0e74d9af44847dbbee1f80f890c94`。
- 实现：Tauri 2.12.4 + React 19.3.1/TypeScript 6.0.3/Vite 8.3.4 根工程；Rust `rusqlite` 0.38.0 数据库初始化与 version 1 migration；`get_backend_status` command；Vitest 5.0.5/Testing Library 与 ESLint 10.13.0 基础配置；限制本地资源/IPC 的 CSP；源码审计和项目文档初版。
- 验证：`pnpm install --frozen-lockfile` 成功；`pnpm lint` 成功；`pnpm test` 1 个测试成功；`pnpm build` 成功；`src-tauri` 下 `cargo fmt --check` 与 `cargo test` 成功（1 个 SQLite migration 测试）；`pnpm tauri dev` 在 CSP 收紧前打开实际 Windows 窗口并由 UI command 读出 SQLite schema version 1。CSP 收紧后再次编译并运行成功，桌面检查被物理 Escape 键中断，没有再次点击 invoke。首次 Cargo 构建时间约 5m22s。Rust linker 输出一条生成 import library 的 warning，不影响测试。
- 外部账户：未登录、未访问真实账户；`SOURCE_INSPECTED`。
- 安全：SQLite migration 不含 Token/Cookie；参考仓库未提交。
- Git：首个工程提交 `b7e00c4a44b737fa9e3ee03a0e0b35de5aeafa25`；工作目录原先 `main` 无任何提交/ref，因此先以该提交建立本地 `main`，再由最终日志提交 fast-forward 更新；不推送远端。
- 未验证项：认证和外部 API live 行为、CSP 收紧后的 invoke 点击、窗口缩放手工检查、安装包（Phase 5）。

## Phase 1 - `feat/calendar-core`

- Date: 2026-10-20 (Asia/Singapore).
- Implementation: schema v2 event and recurrence-exception tables; Rust validation and CRUD; RFC 5545 recurrence expansion with stable single-occurrence cancellation/override; timezone-aware `CalendarOccurrence` projection; TypeScript Tauri command wrappers.
- Verification: `cargo fmt --check` and `cargo test` passed (6 tests); `pnpm lint`, `pnpm test` (1 test), and `pnpm build` passed. A first query-window assertion expected a November 11 occurrence in a range ending November 5; the test range was corrected to November 12, after which all tests passed.
- External authentication/API status: not applicable to the local event layer. No mock data or credentials were used.
- Security: personal event data only; no Token/Cookie storage. SQLite keeps user-owned records in Rust-managed app data.
- Windows desktop dev launch (`pnpm tauri dev`) started successfully and generated the app executable; interactive event editing/rendering remains Phase 2.
- Implementation commit: `21d36cbf4248d9d2594eae05c7ea2f038cad1c27`.

## Phase 2 - `feat/calendar-ui`

- Date: 2026-10-20 (Asia/Singapore).
- Implementation: main-window week and month views, mini-calendar date selection, previous/next/today navigation, per-day DDL/all-day strip, event cards with overlap columns, local event create/edit/delete drawer, series and single-occurrence actions, timezone setting persisted locally, refresh/error states. All calendar content comes from the Rust SQLite commands; Canvas and SJTU remain explicitly disconnected.
- Verification: `pnpm lint`, `pnpm test` (4 UI tests), `pnpm build`, `cargo fmt --check`, and `cargo test` (6 tests) passed. `pnpm tauri dev` compiled and launched the Windows executable.
- Manual review: interactive window resize, live CRUD through the native WebView, and high-DPI layout were not manually checked in this run.
- API status: local Rust commands only; no external API or authentication was used.
- Git implementation commit: `4df3d828be436d1de01e49c86929ac3ae77413a0`.

## Phase 3 - `feat/canvas-sync`

- Date: 2026-10-20 (Asia/Singapore).
- Implementation: schema v3 Canvas course/assignment/sync cache; allowlisted Canvas HTTPS client with bounded pagination, no redirects, user verification, active course and assignment reads; user-entered tokens stored in Windows Credential Manager; offline cache query; partial sync retention and successful full-sync archival; local-only completion flags; Settings connect/test/sync/disconnect actions and calendar deadline display.
- API basis: audited helper commit `780001ecb7e0e74d9af44847dbbee1f80f890c94` and official Canvas users, courses and assignments API docs. Runtime origins restricted to `oc.sjtu.edu.cn` and `jicanvas.com` verified by that source.
- Verification: `cargo fmt --check`, `cargo test` (10 passed), `pnpm lint`, `pnpm test` (5 passed), and `pnpm build` passed. Rust tests used a local HTTP fixture for Bearer auth and Link pagination; other cache tests used isolated temporary SQLite files. No fixture feeds the app at runtime.
- Credentials/live API: no account token used. The Settings panel now allows the user to enter their own token directly into the app; no credential should be sent via chat. Live account test and Windows Credential Manager UI acceptance remain unverified.
- Known limits: section-specific `all_dates`/override projections are not implemented; deadline placement uses `due_at`. Native-window review remains outstanding.
- Git implementation commit: `c702ba8bdb0427bad6aa595187220ffc0187e608`.

## Phase 4 — `feat/sjtu-sync`

- Date: 2026-10-20 (Asia/Singapore).
- Implementation: audited the actual undergraduate/graduate login routes, request fields, response shapes, parser fields and section table in the ignored Course-Block source. Added separate Rust request/parser paths, Windows Credential Manager cookie storage, an isolated interactive WebView with cleanup, academic term/meeting cache (schema v4), cached calendar projection, partial-result preservation and successful-sync stale-row archival. Added a clearly labeled ICS fallback with term mapping, preview, weekly expansion, per-source replacement/idempotency (schema v5), stored as local personal events rather than remote-synced courses.
- Verification: `cargo fmt --check` and `cargo test` passed (17 tests); fixtures cover UG/graduate multi-meeting parsing, odd/even week expressions, room changes, no-ghost replacement, partial retention and term projection; ICS tests cover preview, term mapping and repeated source replacement. `pnpm lint`, `pnpm test` (7 passed), and `pnpm build` passed. The only Rust warning was the Windows linker reporting creation of its import library.
- Live authentication/API: no real SJTU account was used. Endpoints and fields remain `CONFIRMED_BY_SOURCE`; they are not `VERIFIED_LIVE`. User manual login and schedule comparison steps are in `docs/integration-sjtu.md`. “Saved session” reports only local credential presence.
- Security: no credentials in UI input, logs, SQLite, fixtures or Git. Cookies are read by the Rust WebView API, stored in Windows Credential Manager and temporary login-window browsing data is cleared on completion/close. ICS source content is not persisted.
- Implementation commit: `dc5d62be9696683fb137af2ba4ad6df60b8f99f9`.
- Outstanding manual acceptance: real undergraduate/graduate login, first sync and visual comparison, Credential Manager disconnect cleanup, live window resize/high-DPI review. Phase 5 packaging is next.

## Phase 5 — `release/desktop-v1`

- Date: 2026-10-20 (Asia/Singapore).
- Implementation: updated the README and added `docs/operations.md`; added Ctrl+N, Ctrl+arrow date navigation and Ctrl+1/2 view shortcuts; added a versioned SQLite JSON backup with SHA-256 and integrity validation, safe restore through a migrated temporary DB, and a retained pre-restore copy; documented direct dependency licenses in `THIRD-PARTY-NOTICES.md`. Tauri now uses the stable product name `SJTU Schedule` and defaults to an x64 NSIS installer.
- Verification: `cargo fmt --check`, `cargo test` (20 passed, including backup/restore round trip and corrupted-checksum safety); `pnpm lint`, `pnpm test` (9 passed), `pnpm build`; and the exact `pnpm tauri build` command all passed. Cargo emitted only the Windows linker import-library creation warning.
- Installer: `src-tauri/target/release/bundle/nsis/SJTU Schedule_0.1.0_x64-setup.exe`, 3,497,205 bytes (3.34 MiB), SHA-256 `5B2A7EF0DE7F2A668012859BA8E7BB9058158E843A829BF3C78F59FBB48E3E77`. The first all-target build timed out while Tauri downloaded WiX (`timeout: global`); configuring the available NSIS target lets the required unqualified build command finish and produces the installer above.
- Manual acceptance: installer installation/uninstallation, restart/persistence in the packaged WebView, native backup-download/restore interaction and high-DPI review remain unverified. Automated DB backup/restore tests pass. No real SJTU account was used; follow `docs/integration-sjtu.md` for manual authentication and schedule comparison. External credentials remain outside the backup.
- Implementation commit: `23185730f25695d18f5add2e00cfdd558abbaafe`.

## Follow-up — `fix/sjtu-login-window-diagnostics`

- Date: 2026-10-20 (Asia/Singapore).
- Investigation: the official undergraduate portal currently links to `/jaccountlogin`; a direct request redirects to the SJTU jAccount host and returns HTTP 200. This verifies the route is reachable from this machine, but does not verify interactive WebView authentication.
- Change: login-window creation and focus errors now include the underlying Windows/Tauri error so the Settings notice can distinguish a cache-directory failure from a WebView creation failure.
- ICS clarification: `.ics` is the standard iCalendar file format. The Settings importer is an optional local fallback for course files; imported entries are never marked as a live SJTU sync. It is included because the project requirements explicitly request a file-import fallback when account access or the live interface cannot be verified.
- Verification: direct official undergraduate entry and jAccount page rendered in the WebView; no credentials were entered. `pnpm tauri dev` also confirmed the async window creation fix. Authentication and course sync remain unverified live.
- Commit SHA: `30dccdbc1feddea486a32d00478d1eaeb0ca0774`.
- Outstanding: real login, schedule sync and calendar comparison still require the user's interaction; no credentials were used in development.

## Follow-up — SJTU term suggestions and single-class notes

- Date: 2026-10-20 (Asia/Singapore).
- Implementation: first teaching-week dates and teaching-week counts now prefill for SJTU terms verified from official academic-affairs notices. Unknown terms remain editable and require a date rather than using a guessed value. Added schema v6 `course_occurrence_notes`, keyed to one meeting and teaching week, a Tauri save command, detail-editor textarea, and a star on annotated week/month course cards.
- Verification: `cargo fmt --check`, `cargo test` (20 passed), `pnpm lint`, `pnpm test` (11 passed), and `pnpm build` passed. Rust fixture verifies occurrence isolation; frontend test verifies save invocation and star rendering.
- Windows packaging: `pnpm tauri build` passed and produced `src-tauri/target/release/bundle/nsis/SJTU Schedule_0.1.0_x64-setup.exe` (3,502,230 bytes; SHA-256 `B1C620EAB7A8B27CB990160E9F20F6F6D86C91CC768AEB93E511FAB92AB09DE2`).
- External verification: official SJTU notices support 2026-09-14 (2026–27 fall) and 2026-03-02 (2025–26 spring). No real SJTU account was used; schedule sync remains unverified live.
- Git SHA: `30dccdbc1feddea486a32d00478d1eaeb0ca0774`; login-window diagnostic changes were also verified and included.
- Manual acceptance: native window layout and real account schedule comparison have not been rechecked.

## Follow-up — remove duplicate weekday/date labels

- Date: 2026-10-20 (Asia/Singapore).
- Change: removed the repeated weekday/date headings from the Canvas deadline strip; the calendar's top day headers remain visible and the deadline columns remain aligned.
- Verification: `pnpm lint`, `pnpm test` (11 passed), `pnpm build`; the UI test asserts seven top headings and no bottom strip headings.
- Git SHA: `8a53530dfd9b42865ffb3ec9308e55c97c845ee9`.

## Follow-up — label and sync Canvas refresh

- Date: 2026-10-20 (Asia/Singapore).
- Change: the calendar toolbar's refresh arrow now has the visible label “刷新 Canvas 作业”. Clicking it runs the Canvas assignment sync and then reloads the local calendar cache. When no Canvas connection is configured, clicking it opens Settings with a clear connection prompt.
- Verification: `pnpm lint` passed; `pnpm test` passed (12 tests), including coverage for the label and the connected `sync_canvas` invocation; `pnpm build` passed.
- Live account sync: not performed; it requires the user's saved Canvas credentials.

## First Windows release — v0.1.0

- Date: 2026-10-20 (Asia/Singapore).
- README: added the user-provided calendar overview and Canvas assignment screenshots from `assets/`, plus a GitHub Releases download link.
- Package: rebuilt the x64 NSIS installer after the Canvas refresh label change. `src-tauri/target/release/bundle/nsis/SJTU Schedule_0.1.0_x64-setup.exe`, 3,502,777 bytes; SHA-256 `E5982AA1708A08DD977A2A18E7F4FEA76FEBA6B042176993F199BE30749E90CC`.
- Verification: `pnpm lint`, `pnpm test` (12 passed), `pnpm build`, `cargo fmt --check`, `cargo test` (20 passed), and `pnpm tauri build` passed. The Windows linker emitted its import-library creation warning; packaging completed successfully.
- Manual review: the user confirmed manual review is complete before release.

## Follow-up — click-to-add calendar events

- Date: 2026-10-21 (Asia/Singapore).
- Change: clicking an empty time slot in the weekly calendar now opens the existing event editor with the clicked date/time (rounded to a 15-minute boundary) and a one-hour duration. Event cards keep their existing click-to-open behavior; month view retains its date-selection behavior.
- Verification: added a UI test for the start and end time prefill. `pnpm lint`, `pnpm test` (13 passed), and `pnpm build` passed.

## Desktop Widget — `feat/desktop-widget`

- Date: 2026-10-21 (Asia/Singapore).
- Implementation: added a separate frameless, resizable Widget window backed by the existing SQLite calendar/SJTU/Canvas cache; one-click detail routing to the main window; optional persisted always-on-top; window bounds persistence; and a tray menu. Closing either window hides it to the tray. No account credentials or fabricated sync results are used.
- Verification: `pnpm lint`, `pnpm test` (16 passed), `pnpm build`, `cargo fmt --check`, and `cargo test` (21 passed). The final Windows `pnpm tauri build` completed and produced `src-tauri/target/release/bundle/nsis/SJTU Schedule_0.1.0_x64-setup.exe` (3,578,909 bytes; SHA-256 `F034F3D8B745CD26648C16BB1FD66C1973A26C5481E1B3DE4F6AB6A5A5DEEF58`).
- Manual acceptance remains outstanding: native tray behavior, frameless drag/resize, restore bounds after restart, always-on-top, packaged launch, and multi-display behavior. Do not describe the Widget as release-ready until those checks pass.
- Git commit: `98b41e9cf1566667de4eaff2cb62d4cd9f5fee50`.

## Widget compact glass and tray-first startup

- Date: 2026-10-21 (Asia/Singapore).
- Change: reduced default Widget size from 360×480 to 320×420, added translucent rounded styling and Tauri transparency/Mica support, and launch with the main window hidden and the Widget shown. The visible “主程序” control wakes the main window. Window-state persistence is restricted to position and size so startup visibility remains tray-first.
- Verification: `pnpm lint`, `pnpm test` (17 passed), `pnpm build`, `cargo fmt --check`, `cargo test` (21 passed), and `pnpm tauri build` passed. NSIS output: `src-tauri/target/release/bundle/nsis/SJTU Schedule_0.1.0_x64-setup.exe` (3,578,210 bytes; SHA-256 `C78DE94ED1E03136F89AF03B48CA94213D51B485BB5B0CA5C4973611B40FC130`).
- Manual visual review of transparency/Mica and startup/tray wake behavior remains required on Windows.
- Git commit: `4c3b9376b4c4c3f56b70e3e35461e429ef014436`.

## Widget visible acrylic transparency adjustment

- Date: 2026-10-21 (Asia/Singapore).
- Change: switched the transparent Widget window effect from Windows 11 Mica to Acrylic and lowered the shell/content surface opacity so the desktop behind the Widget is visibly present. Acrylic can reduce drag/resize performance on some Windows builds; see the official Tauri configuration documentation.
- Installer check: the generated NSIS script includes `MUI_PAGE_DIRECTORY`, so the current interactive setup lets users choose the install directory.
- Verification: `pnpm lint`, `pnpm test` (17 passed), `pnpm build`, `cargo fmt --check`, `cargo test` (21 passed), and `pnpm tauri build`. NSIS output: `src-tauri/target/release/bundle/nsis/SJTU Schedule_0.1.0_x64-setup.exe` (3,579,553 bytes; SHA-256 `290249D9B6989925AC20AC933919004D9592734A58567BC6BC5D40544F2B9612`). Native visual confirmation remains to be checked on the user's Windows desktop.

## Publish non-Widget v0.1.0 release

- Date: 2026-10-21 (Asia/Singapore).
- Source: existing `v0.1.0` tag at `5e8701b`; its Tauri config has only the main window, so the release does not include the Widget.
- Artifact: `SJTU.Schedule_0.1.0_x64-setup.exe`, 3,502,842 bytes; SHA-256 `6E151BD9ABB5F57E5D970C8A817C0701235981E64A88B7D6755DCEF42E063518`.
- Result: published and verified at https://github.com/S1mpleWind/sjtu-calendar/releases/tag/v0.1.0.

## Prepare v1.0.0 Widget release

- Date: 2026-10-21 (Asia/Singapore).
- Source commit: `eae214a9546de848a16bce17320bb9fd6cc11a61` (`chore(release): prepare v1.0.0`); aligned the Tauri, Cargo, and frontend versions and updated the README to describe the included Widget.
- Verification: `pnpm lint`, `pnpm test` (17 passed), `pnpm build`, `cargo fmt --check`, `cargo test` (21 passed), and `pnpm tauri build`. The packaged executable reports file/product version `1.0.0`.
- Artifact: `src-tauri/target/release/bundle/nsis/SJTU Schedule_1.0.0_x64-setup.exe`, 3,579,677 bytes; SHA-256 `4292AC2ABD9698C9E7F888890F269048813FFD57408658BBEE9B9028801C7510`.
- Result: published and verified at https://github.com/S1mpleWind/sjtu-calendar/releases/tag/v1.0.0; the uploaded asset digest matches the local SHA-256.
- Not manually verified: native Widget transparency/performance, tray startup/wake behavior, install/uninstall on a clean Windows profile, and live SJTU/Canvas authentication.
## Calendar consistency fixes — 2026-10-23

- Branch: `feat/desktop-widget`; implementation commit `c66206906821e5035e280ad776825ad0a8434c19`.
- Fixed: explicit recurrence edit scope preserves the original series anchor and full RRULE; moved single occurrences are found in their destination range without duplicate IDs. Title-only exceptions retain their dated occurrence, including a move back to the series start.
- Fixed: Canvas cache reads/completion flags use an explicitly verified account; credential changes rotate a non-secret revision and reject stale sync results. Upgrade from an unbound cache and backup restore require one Test Connection/Sync to rebind the current account; existing cached rows are retained.
- Fixed: successful backend mutations broadcast cache-change notifications to both windows; Widget follows timezone changes and discards out-of-order reads. Overnight/multi-day events appear on each overlapping date with exclusive midnight boundaries and clipped week-view segments.
- Verification: `pnpm lint`, `pnpm test` (25 passed), `pnpm build`, `cargo fmt --check`, `cargo test` (23 passed), `pnpm tauri build`, and `git diff --check` passed. Regression tests cover the defects reproduced in the review, account replacement/stale responses, restore identity reset, timezone/DST boundaries, notification cleanup, and race ordering.
- Local NSIS package: `src-tauri/target/release/bundle/nsis/SJTU.Schedule_1.0.0_c662069_x64-setup.exe`, 3,592,002 bytes; SHA-256 `83819164F60D59DCEC67587F4C4C356CBEB966E3EB0A529CDA4C23F0BCC2EFD8`.
- Not verified manually: native packaged window notification delivery/rendering and real SJTU/Canvas authentication. No credentials were read for this check; API tests use fixtures. This task creates local commits and an installer; no remote release was changed.
## Monthly DDL overview — 2026-10-24

- Branch: `feat/ddl-overview`; implementation commit `15c065fd7f919c91168c1c40eed9079b4e45a0cc`.
- UI: sidebar entry opens a month of date circles (red if any item is pending, yellow if all are complete, gray if empty). Selecting a date opens its checklist; the existing month navigation changes the requested month.
- Data: combines cached Canvas assignments with opted-in local events. The editor offers an explicit opt-in; local events count on their start date in the selected display timezone. Remote submissions/grades and local Canvas marks count as completed. Local completion is stored per original occurrence and survives restarts, recurring moves, non-recurring edits, and backups.
- Migration: schema v7 preserves prior rows and opts existing local deadline rows in once. Legacy recurrence overrides inherit the parent flag. New opt-in/completion fields contain no account credentials; backup format supports schema v7.
- Verification: `pnpm lint`, `pnpm test` (29 passed), `pnpm build`, `cargo fmt --check`, `cargo test` (27 passed), and `git diff --check` passed. Tests cover mixed-source color states, opt-in persistence, completion/uncompletion after UI reload, month navigation, timezone boundaries, v6 upgrades, repeated-instance independence, cancelled/invalid requests, and backup restoration.
- Visual acceptance remains outstanding: computer-use initialization succeeded but the native pipe was unavailable; browser inventory was empty. The temporary local preview server was stopped. No real account authentication or fabricated runtime sync success was used.
- Windows packaging: `pnpm tauri build` passed. Local NSIS installer: `src-tauri/target/release/bundle/nsis/SJTU.Schedule_1.0.0_ddl-overview_15c065f_x64-setup.exe`, 3,600,019 bytes; SHA-256 `915ED10BF1B78AAC6A24C98CE75EB6560FB9551C848B9B70A31AFADEEFF3CF77`.

## Remove ICS and prepare v1.1.0 — 2026-10-24

- Branch: `feat/ddl-overview`. User requested removal of ICS and publication of a new release.
- Removed the settings section, styles, frontend API, Tauri commands, Rust parser and obsolete import tests. Retained historical schema v5 and imported personal events for safe upgrades and backup compatibility; no user data or credentials were accessed.
- Aligned frontend/Tauri/Cargo versions to 1.1.0 and updated current user and architecture documentation. This release also includes the previously committed DDL overview and calendar consistency fixes.
- Verification: `pnpm lint`, `pnpm test` (28 passed), `pnpm build`, `cargo fmt --check`, `cargo test` (24 passed), and `git diff --check` passed. NSIS packaging and publication are recorded below after completion.
- Remaining acceptance: native Windows visual review, clean-profile install/uninstall and real Canvas/SJTU authentication were not performed. No fixture results are represented as live synchronization.
- Release workflow follows https://v2.tauri.app/distribute/ and https://cli.github.com/manual/gh_release_create (existing annotated tag with `--verify-tag` and a notes file).

### v1.1.0 packaging and publication result

- Source/tag commit: `b30092d2ec2744b5d1f86839dc890ae3a32b5ddb`; annotated tag `v1.1.0`. Pushed `feat/ddl-overview` and the new tag; existing remote branches and releases were not overwritten.
- `pnpm tauri build` passed; packaged executable product version is `1.1.0`.
- NSIS artifact: `src-tauri/target/release/bundle/nsis/SJTU Schedule_1.1.0_x64-setup.exe`, 3,586,924 bytes; SHA-256 `497CBCF5DB71EDEF1AA18D01A3DEF496610A78314102731BA04EDD479D53C090`.
- Published latest stable release: https://github.com/S1mpleWind/sjtu-calendar/releases/tag/v1.1.0. GitHub reports the asset uploaded, non-draft/non-prerelease; the asset digest matches the local SHA-256 and the remote tag resolves to the source commit above.
- Native installation and live external authentication remain unverified, as stated in the release notes.

## Canvas submitted-work completion — 2026-10-24

- Branch: `fix/canvas-submission-completion`.
- Cause: Rust sync already cached submission state/timestamp, but the week/month assignment strip only read `localCompleted`; Widget also missed completed workflow states when no timestamp was present.
- Fix: shared Canvas completion/status helpers now drive week/month checkboxes, details, the monthly DDL overview and Widget filtering. Submitted, pending-review and graded work is automatically checked; manual completion stays separate and is preserved by sync. The assignment strip shows submission state explicitly. Remote-completed checkboxes are read-only, matching the overview.
- Official reference checked: https://developerdocs.instructure.com/services/canvas/resources/assignments and https://developerdocs.instructure.com/services/canvas/resources/submissions (submission fields and include[]=submission).
- Verification: `pnpm lint`, `pnpm test` (36 passed), `pnpm build`, `cargo fmt --check`, `cargo test` (24 passed), and `git diff --check` passed. Regression tests simulate sync from unsubmitted to submitted and back, check week/month UI, preserve manual-vs-remote semantics and exclude submitted/graded/pending-review work from Widget pending deadlines.
- Actual account status: fixture verified only; no credentials were read and no live Canvas synchronization was claimed. Native Windows visual review remains outstanding. Installer result is recorded after packaging.

### Canvas completion fix packaging

- Implementation commit: `a56455e62db4358fe6c26a50210ca882a20d8d5b`. `pnpm tauri build` passed.
- Local NSIS package: `src-tauri/target/release/bundle/nsis/SJTU.Schedule_1.1.0_canvas-fix_a56455e_x64-setup.exe`, 3587884 bytes; SHA-256 `006A19A36ACDBEB395C768E0D022CF0326B936235849653B944A8C9DC2136AA3`.
- The extra filename identifies this local fix separately from the published v1.1.0 artifact. No remote release was changed by this follow-up fix.

## DDL event creation feedback and long-term notes — 2026-10-25

- Source inspection found that overview-created personal events defaulted to exclusion from the overview; successful writes could therefore look like a failed addition. Save/delete errors were shown behind the modal and Rust string errors were replaced with generic text. These defects are fixed, but they do not establish every cause of the user's intermittent report.
- Creation from overview (including Ctrl+N) now opts in by default. Editor mutations have their own pending state and synchronous submission lock; background reads no longer disable the save button or clear the modal's error. Save/delete failures retain input and show the actual error in the dialog. Moving the start beyond the end adjusts the end while preserving the prior duration; invalid ordering is explained before submission.
- Schema v9 adds long-term item notes with an empty default for existing rows. Notes may be entered during creation or edited on active/archived items, remain through archive/restore, and are included in SQLite backups. API validation limits notes to 4000 characters.
- Verification: `pnpm lint`, `pnpm build`, `cargo fmt`, `cargo check`, and `git diff --check` passed. No test suite or native UI interaction was run for this change. No release was published.

## Weekly Todo — 2026-11-25

- Added a sidebar destination with the current week expanded first and prior weeks collapsed below. Every week has a plus button for manual tasks; task titles expand to editable titles and details. Completion is persisted independently per week.
- Schema v10 adds weekly_todo_weeks and weekly_todos. The backend derives Monday in the selected display timezone, creates skipped weeks and carries forward only incomplete items, including details. Each lineage is unique per week; rollover/copy operations use one immediate transaction to avoid duplicate inheritance under concurrent reads/writes. Historical edits do not retroactively modify later copies.
- Reads on opening/focus, successful mutations, and a one-minute interval keep an open weekly page current across a week boundary. Existing history survives restarts and SQLite backup/restore. No runtime demo data is used.
- Verification: pnpm lint, pnpm build, cargo fmt, cargo check and git diff --check passed. No tests were added or run; native interactive acceptance and a real clock transition were not exercised. No installer or remote release was changed in this task.
- API references consulted: https://docs.rs/rusqlite/latest/rusqlite/enum.TransactionBehavior.html and https://docs.rs/chrono/latest/chrono/trait.Datelike.html; compilation used the project's locked dependencies.

### Weekly Todo interaction adjustment — 2026-11-25

- Single-clicking a task title expands/collapses its detail area without repeating title/details field labels. Double-clicking edits the title in place; Enter/blur saves, Escape cancels, and F2 provides keyboard access.
- Double-click cancels the pending single-click action/restores the prior expanded state. Title saves are guarded against duplicate Enter/blur requests and preserve any unsaved details draft. Details save separately.
- Verification: pnpm lint, pnpm build and git diff --check passed. Native mouse/keyboard acceptance and automated tests were not run; no remote release was changed.

### Weekly Todo automatic detail saving — 2026-11-25

- Removed detail placeholders and Save/Cancel controls. Details save after a 600 ms pause, on blur, and when leaving the row; failed saves retain the draft with an error. Creation retains only its Add action; the plus button or Escape closes its input area.
- Title, details and completion updates now use optional field patches. Writes are serialized so autosaving details cannot overwrite a concurrent title/completion change; background saves leave typing and completion controls available.
- Verification: pnpm lint, pnpm build, cargo fmt, cargo check and git diff --check passed. Tests/native interactions were not run. No remote release was changed.

### Weekly Todo completed-item order and styling — 2026-11-27

- Weekly queries now order completed items first, then retain creation order within completed/pending groups. Unchecking returns an item to its pending position. New pending tasks remain at the bottom; the add form is also placed below existing tasks.
- Completed titles and both collapsed/expanded details use light gray. Checkboxes use a muted gray-green fill/checkmark, with a visible keyboard focus outline and native fallback under forced colors.
- Verification: pnpm lint, pnpm build, cargo fmt, cargo check and git diff --check passed. Native visual review and tests were not run. No release or remote push was performed.

## Single-instance startup guard — 2026-12-17

- Cause: startup had no single-instance guard, so launching the executable repeatedly could create separate tray processes.
- Added the official tauri-plugin-single-instance (locked to 2.5.5) as the first registered plugin, before dialog/window-state plugins, database setup and tray creation. Repeated launches call the existing show_main_window helper, which restores a minimized main window, shows it and requests focus.
- Verification: cargo fmt, cargo check and git diff --check passed. No multi-process runtime test, test suite or Windows installer build was run for this change. No remote release was changed. Existing already-running older binaries do not gain this guard until they are exited and replaced with an updated build.
- Official API reference: https://v2.tauri.app/plugin/single-instance/.

### 2026-12-17 日视图与课程时段快捷新建

- 基于 8c3eb77，复用个人日程编辑器和重叠分栏。日视图双击或拖选，日、周视图课程旁可按原时间新建。
- 日视图拖动移动、拉伸两端、边缘滚动、Esc 取消。仅修改重复日程当次。跨天和不足 15 分钟的事项可点击编辑。
- pnpm test（38 项）、pnpm lint、pnpm build 通过。尚未在 Windows 原生窗口手工验证拖动和滚动，未发布。

### 2026-12-17 日视图单击新建

- 基于 1b100fd，单击空白或课程加号直接在时间块输入标题，支持保存前拉伸上下边框。回车或失焦保存，空标题不写入。
- 39 项前端测试、lint、build 通过。未在 Windows 原生窗口手工验收。

### 2026-12-17 日视图边框拖动修复

- Edge 坐标复现了边框落在手柄外导致误建日程。去掉上下间隙，将手柄覆盖到可见边界外 3px，常显拖动标记。限制日视图高度以恢复内部滚动。
- Edge 无头模式使用隔离的前端测试数据，鼠标连续六次拖动草稿和已保存块，核对起止时间、写入参数及无额外草稿。未在 Tauri 原生窗口验证 SQLite 写入。
- 前端测试、lint、build 通过。

### 2026-12-17 补齐周视图边框拉伸

- 默认周视图原先没有接入拉伸，仅日视图实现。这是用户启动开发应用后看不到功能的实际遗漏。
- 周视图个人日程上下边框新增手柄，15 分钟对齐，释放后保存，拖动后不弹详情。按事项所属日期计算写入，避免调整未选中日期时报错。
- Edge 坐标鼠标验证上下边框各拉长、缩短，检查写入参数和无误开弹窗。隔离前端数据验证，不声称原生 SQLite 写入已验证。
- 39 项测试、lint、build 通过。课程保持教务原始时间，跨天和不足 15 分钟事项通过详情编辑。
