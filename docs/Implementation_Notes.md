# Implementation and verification

The supplied workspace contained the redesign prompt and the three-page functional PDF, with no existing application. A React/TypeScript/Vite frontend demo was implemented from these sources.

## Presentation

- Centered vertical delivery roadmap, with an expanded current stage and visible corrections on closed stages.
- Compact task rows and a dedicated task work surface with named required file slots, whole-task review, feedback, and submission history.
- Student profiles with counts, filters, actual shared task state, files, and first-submission timing.
- Chronological private reports and straightforward team permission settings.
- Native accessible dialogs, labeled inputs, keyboard focus styles, responsive metadata, and reduced-motion support.

## Boundaries and conventions

A small stateless local endpoint now validates file formats in memory. It is mounted in both the Vite development and preview servers. No database, authentication, persistent upload storage, scores, automatic stage progression, or external service integration was added. The demo role switcher is a presentation control. Task data, metadata, links, and text remain in browser localStorage. File bytes are discarded after validation; supported local previews last while the task stays open.

The PDF leaves exact academic report read scope configurable. This demo lets supervising doctors read team reports and TAs read their own reports. Students have no report or performance views. Assigned reviewers require review permission. All supervising doctors have work-management access; TA groups are configurable. Student organizational permission allows preparing deliveries and tasks, while deadline changes, stage transitions, and reviews remain restricted to authorized staff. Team leadership is independent of organizational delegation.

Use the footer demo clock to test expiry. The visible **Reset demo** action asks for confirmation and restores the default data, role, filters, and open views. A missed deadline is recorded before a deadline extension, and subsequent revisions retain the original first-submission timing. The clock does not automatically transition stages.

## Submission and feedback update

- Full feedback history is ordered oldest first and records the reviewer name/role, decision, date and time, and submission attempt. Older saved feedback is preserved; where legacy data lacks a decision, the UI explicitly says it was not recorded. Legacy attempt associations are inferred from existing submission timestamps where possible.
- The task editor uses a compact icon-based multi-select for PDF, Word, Excel, PowerPoint, Image, Video, Audio, Compressed File, External Link, Plain Text, and Any File Type. At least one type must be selected. Each file has its own label, accepted extensions, and Required/Optional selector; duplicate file types can be added separately. Existing legacy slots default to Required unless explicitly configured otherwise. Links and text retain their existing required behavior.
- Student cards are generated solely from the task requirements. Files use native format-filtered pickers; URLs and text are edited inline. File extension checks run immediately, followed by server-side content-signature detection. Errors appear below the relevant input, and pending/failed validation blocks submission. Cards offer actual request progress, success/failure states, preview, replacement, and removal.
- `server/fileValidation.ts` uses `file-type` for binary signature/container detection and `cfb` for distinguishing legacy Word, Excel, and PowerPoint streams inside their shared OLE container. Signature detection does not prove document integrity or malware safety. Any File Type accepts a nonempty unknown format; legacy SQL/DBML slots retain text-file support.
- Every attempt captures its requirement configuration and values alongside existing file/link/text history. All role, review-state, deadline, and started-delivery rules remain enforced. Historical data is preserved without inventing validation results for unavailable old file contents. Production server-owned configuration, final-submission enforcement, authentication, and storage remain outside this local demo.
- Upcoming tasks are inspectable but submission controls are disabled with “This delivery has not started yet.” Closed tasks remain inspectable and reviewable, while every student submission mutation is locked. Task-level correction requests and deadline edits alone do not unlock closed deliveries. All upload, value-edit, removal, and submit rules enforce the delivery's open state independently of the UI.

## Reopening deliveries

- A closed delivery can be reopened by a supervising doctor or a TA with the existing Manage Deliveries permission. The dialog allows retaining an unexpired future deadline or choosing a new future deadline. Invalid, expired, or equal-to-now deadlines are rejected. Cancel leaves data unchanged.
- The existing `active` state continues to identify the current delivery; `open` represents an older delivery reopened for work. Reopening never changes another delivery or promotes the older delivery to the current stage. Both use the same task-management, submission, review, and deadline rules.
- Existing statuses, assignments, files, attempts, reviews, timing, and the most recent `closedAt` are retained. A missed first deadline is recorded before extending that delivery. New tasks start with timing unset and a missed-deadline flag derived only from their current submission window.
- Reopened deliveries can be closed manually without affecting the current delivery. Closing preserves all tasks, updates only the most recent closing timestamp, and keeps the scheduled deadline separate. Open details show **Last closed at**; closed details show **Closed at**. Missing historical timestamps remain **Not recorded**.
- This update changes frontend models, state rules, existing dialogs/actions, and tests only; no backend behavior, permissions, storage system, or separate correction workflow was added.

## Verification

The latest update is confined to frontend state, mock data, task forms, delivery details, and tests. No new backend behavior was added. Existing file validation is reused with each field's configured extensions.

- Closed deliveries hide creation actions and reject new tasks through the shared frontend `saveTask` rule, regardless of task-management permissions. Existing tasks can still be edited or explicitly reopened for corrections.
- Manual closing records the demo-clock `closedAt` independently of `deadline`. The closing action preserves every task's review state and recorded work. Seed data includes a closed delivery with its closing time and a never-submitted assigned task. Legacy closing timestamps are not fabricated.
- Required files block submission when absent; missing optional files do not. Provided optional files must still be valid. Their failed selection can be removed. A task with only optional files may be submitted with no files because no required item is missing. Each submission snapshots the labels, formats, and required flags.

- Production build and TypeScript compilation passed.
- ESLint passed.
- Thirty-four domain/validation tests cover reopening authorization and deadline validation, every closed-delivery submission guard, preservation of current delivery and task history, old/new first-submission timing, closing again, optional/required files, existing signature validation, and previous workflow rules.
- Eight browser regression tests cover the reopen dialog, invalid-deadline rejection and cancellation, retaining valid deadlines, permission-specific actions, task creation and submissions in an older reopened delivery, preserved active delivery and history, re-closing and closing-time persistence, blocked task-only corrections, optional files, and all previous submission flows.
- Rendered desktop, tablet, and mobile screenshots are inspected for task content and full feedback history. Current task views have automated overflow checks at 1440, 768, 390, and 360 pixels. The original workspace was also inspected across desktop, tablet, and mobile during initial implementation.
- Screenshots are generated under `tmp/screenshots/` by `npm run test:browser` with the dev server running. This folder is excluded from source control.

## Local commands

```sh
npm install
npm run dev
npm run build
npm run preview
npm run typecheck
npm run lint
npm test
npm run test:browser
```

The browser tests use installed Microsoft Edge. Change the Playwright browser channel for another operating system. In this managed environment, Vite's native bundler and browser screenshots required execution outside the filesystem sandbox; they both completed successfully there.

The built-app preview endpoint was also checked directly with a real PDF and returned `application/pdf`. Use Node.js 22.12+ and run `npm run preview` to serve the built app with validation enabled. A static-only host does not include the Node validation middleware.
