# Grouve deliveries

An academic project workspace demo with a small local file-validation endpoint, implemented from the documents in `docs/`.

## Run

Requires Node.js 22.12+ (Node.js 24 is recommended).

```sh
npm install
npm run dev
```

Open the local URL printed by Vite. Use the labeled demo role selector to inspect academic staff, coordinator, and assigned student views.

```sh
npm run build
npm run typecheck
npm run lint
npm test
npm run test:browser
```

To run the production build locally, use `npm run build` followed by `npm run preview`. Both Vite development and preview servers include the file-validation endpoint. Serving `dist/` alone from a static host does not include that endpoint.

## Structure

- `src/domain/`: typed models and workflow rules, independent from UI.
- `server/`: stateless file-content validation and its local HTTP endpoint.
- `src/data/`: realistic team members and demo seed data.
- `src/components/`: shared dialog, status, date, and empty-state primitives.
- `src/App.tsx`: workspace views and local demo state orchestration.
- `src/styles.css`: responsive workspace design system.
- `tests/`: workflow regression checks.
- `docs/`: original requirements and implementation verification notes.

## Demo conventions

- **My Tasks** lists the selected student's assignments or the selected doctor's/TA's reviewer responsibilities across all available deliveries. It reuses task details and their existing actions; the full delivery workspace remains in Deliveries. Configuration editing also requires creator-based permission: doctors can edit their own tasks and TA/student tasks; authorized TAs can edit their own and student tasks; authorized student coordinators can edit only their own. Creation records the actor permanently. Known seed authors are restored for older saves; custom legacy tasks without a recorded creator remain read-only for configuration. Submission and review permissions remain independent.

- The consistent demo clock starts on 5 December 2026. Change it in the footer to test expiry. The visible **Reset demo** action restores all default data, the role, filters, and open views after confirmation. Browser localStorage persists metadata.
- The task editor has an icon-based **Submission Requirements** multi-select with all eleven predefined types. Each file has its own editable label, accepted extensions, and Required/Optional selector. Use **Add another** for multiple files of the same type. Links and plain text remain required. The student sees requested items with native format-filtered pickers, inline URL/text inputs, and clear Required/Optional labels. Missing optional files do not block submission; a failed optional selection can be removed before continuing.
- Selected files are sent to the local `/api/validate-file` endpoint, checked in memory, and discarded. The endpoint checks extensions against binary signatures and inspects legacy Office compound-file directories. It rejects renamed/mismatched files and unsupported formats. This is format detection, not a malware scan or a full document-integrity check.
- Cards show actual transfer/validation progress, success or inline failure, file name/size, preview, Replace, and Remove. Image, video, audio, and PDF previews use the locally selected file while the task stays open; other formats have a metadata preview. Only metadata, URLs, and text persist across reloads.
- Older named file slots, saved feedback, and archived attempts are preserved. Legacy files that were already submitted remain inspectable as saved metadata; their original bytes are unavailable for retrospective validation. New file selections always go through the endpoint. New predefined file requirements require a validation result before submission.
- Task requirements and their values are captured with each submission attempt. Subsequent edits and resubmissions preserve earlier attempts and feedback. Task configuration, authorization, and final submission metadata remain a browser demo; a production integration must own and enforce these on its server.
- Students may inspect upcoming or closed tasks, but uploads, content edits/removals, and submission require an active or reopened delivery and a valid deadline. Requesting changes on an individual task or extending its delivery deadline does not unlock a closed delivery.
- Supervising doctors and TAs with Manage Deliveries can use **Reopen Delivery**. Keep a still-future deadline or choose a new one; expired deadlines must be replaced with a future deadline. An older reopened delivery is labeled **Open** and does not replace the current active delivery. Task-management permissions apply normally once reopened. Closing it again updates `closedAt`, preserves the deadline and all work, and locks student submissions and new tasks again.
- Existing tasks retain their first-submission timing and missed-deadline history through reopening. Newly created tasks are initialized against the current deadline and do not inherit an older missed window. All reopen/close behavior is in frontend mock state; no new backend behavior or permission level was added.
- Feedback is preserved in a chronological timeline with reviewer, role, decision, timestamp, and submission attempt. Each submitted attempt retains its own content snapshot. Legacy feedback without a recorded decision is labeled honestly rather than assigned an invented decision.
- All supervising doctors manage work. TAs have configurable delivery/task/review groups; only the responsible authorized reviewer reviews a task. Authorized supervising TAs can manually change stages.
- The single student delegate may prepare delivery plans and organize tasks. Deadline changes, reviews, and stage transitions remain staff-only. The Team Leader is independent of delegation.
- Doctors can read team reports; TAs can write and read their own reports. Students have no report or performance access. This is a conservative scope convention where the PDF leaves exact staff read granularity unspecified.
- Delivery transitions require confirmation. Closing records `closedAt` using the demo clock and preserves the scheduled deadline, task statuses, assignments, files, feedback, and first-submission timing. Closed details show both timestamps; older saved closures with no timestamp say **Not recorded**. Starting the next stage is separate. Closed deliveries cannot receive new tasks, including through the frontend state rules, while existing tasks remain editable and reviewable. Student Performance continues to include never-submitted assigned tasks across deliveries. An expired deadline is recorded before any extension so the first-submission timing is preserved.
- There was no existing application, route structure, or backend in the supplied workspace. The implementation therefore supplies a new React/TypeScript local demo with in-app views rather than modifying existing modules.
