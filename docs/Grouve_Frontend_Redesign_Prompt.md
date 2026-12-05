# Grouve — Deliveries Frontend Redesign

## Task: redesign the existing frontend

The current Deliveries frontend has already been implemented, but its visual design is not acceptable. Redesign the actual application, not just a mockup or a design proposal. This is a visual and interaction-layout revision, not a new product implementation.

Read `Grouve_Deliveries_Specification.pdf` completely and inspect the existing frontend before editing. The PDF is the functional source of truth. Preserve the agreed Deliveries workflow, existing routes, data, permission logic, working interactions, and unrelated modules. Refactor presentation components where necessary; do not simply recolor the existing dashboard. Do not build a backend, database, authentication system, or AI service. Do not add new business rules.

## Mandatory visual direction: a quiet, structured project workspace

The design reference is the compact, readable product UI used in the original feature explanation: a vertical delivery roadmap, one expanded current delivery, individually readable task rows, small status indicators, named upload slots, and a focused student overview. Recreate that composition in the actual app. The examples below are the primary visual references, not optional suggestions. Do not require access to the original chat or invent screenshots.

The result should feel like a carefully designed document-oriented academic workspace. Prioritize the reading order, task context, and obvious actions over decorative dashboard widgets. Use white and near-black as the identity, with restrained semantic accents. Make the UI polished but familiar enough that a doctor, TA, or student immediately knows what to do.

### Design system

- Canvas: `#F7F7F7` or `#FAFAFA`; main content surface: `#FFFFFF`; primary text and actions: `#171717`; secondary text: `#646464`; separators: `#E5E5E5`.
- Semantic colors only for small meaningful status elements: green for Approved, muted blue for Submitted/Under review, muted amber for Needs changes or Late, neutral gray for Not submitted. Do not tint large cards or entire pages. Always include a text label.
- Typography: use the project's suitable existing font or a clean sans-serif such as Inter/system sans. Page title 28–32px, section titles 18–20px, task names 14–15px medium or semibold, secondary text 12–13px. Avoid giant marketing typography and uppercase overuse.
- Use a consistent 4/8px spacing system. Typical content padding 20–24px desktop, 14–16px mobile; task rows 12–16px vertical padding. Cards have 8–12px radius, thin borders, little or no shadow. Let section separation and typography establish hierarchy.
- Primary buttons: near-black with white text. Secondary buttons: white, thin neutral border. Tertiary actions: quiet text or icon buttons with accessible labels. Avoid pill-shaped everything, huge buttons, and decorative icons.
- Use small outline icons, consistent 16–20px sizing, and initials or small avatars for assignees. Show actual human-readable names where needed. Use concise labels and visible focus/hover states.
- Do not introduce gradients, glass, glowing backgrounds, colorful sidebar blocks, decorative illustrations, excessive charts, or generic icon-in-a-square KPI widgets. No oversized hero, fake analytics, gamification, kanban, or Jira-style boards.

### 1. Deliveries workspace — the default landing screen

Use a compact top navigation/breadcrumb and a calm header containing the real team/project name. Keep navigation to Deliveries, Student Performance, TA Reports and Permissions where authorized, without adding a second giant sidebar. If the application already has a shell, integrate cleanly into it and do not duplicate navigation.

Center the main reading column (roughly 920–1080px on a wide viewport). The primary content is a vertical delivery timeline with thin connectors and small state icons. Past deliveries are compact rows that can expand. The current delivery is visibly expanded in a white bordered panel. Upcoming deliveries are quiet collapsed rows; staff may inspect or prepare them according to existing permissions. Never visually hide a task needing corrections in an older delivery.

Use this composition as the layout blueprint (illustrative sample content):

```text
Grouve / Team Alpha                         [role switcher]
Project deliveries                           [+ New delivery]
University Management System

Deliveries     Student performance     Reports     Permissions
----------------------------------------------------------------
  ✓  01  Project Proposal                        Closed   >
  │      3 of 3 approved
  │
  ●  ┌───────────────────────────────────────────────────────┐
     │ 02  System Design                            Active   │
     │ Deadline: Dec 20      [Edit deadline]       [More ...] │
     │ ━━━━━━━━━━━─────────────       2 of 4 tasks approved    │
     │                                                       │
     │ [file] Requirements Document               ✓ Approved │
     │        Ahmed, Omar · Dr. Mohamed                  >   │
     │ ----------------------------------------------------- │
     │ [file] Database Design                      ✓ Approved│
     │        Ahmed, Omar · TA Mostafa                    >  │
     │ ----------------------------------------------------- │
     │ [file] System Architecture                Under review│
     │        Ali · Dr. Mohamed                          >   │
     │ ----------------------------------------------------- │
     │ [file] UI Design                        Needs changes │
     │        Mariam, Ali · TA Mostafa                   >   │
     │                                                       │
     │ [+ Add task]                         [Close delivery] │
     └───────────────────────────────────────────────────────┘
  │
  ○  03  Implementation                    Not started    >
  │
  ○  04  Final Project                     Not started    >
```

- Task rows should be compact and scan-friendly, with task title, assignees, reviewer and status. Status appears at the right on desktop and under the task title/metadata when space is limited. A row opens task details. Do not make each row a giant standalone card.
- The current delivery contains the task list itself; do not replace it with a separate unrelated analytics grid. Show one slim progress indicator derived from approved tasks, not an arbitrary percentage score. Keep status text visible.
- Keep creation, editing, manual close/start and deadline actions close to the delivery they affect. Hide unavailable actions or explain why they are disabled. No auto-start or auto-close on expiry.
- Closed deliveries remain inspectable. Surface a small Needs changes indicator or count for older tasks that require attention; those tasks can be accessed directly while another delivery is active. Do not create a parallel workflow.

### 2. Task details — the actual work surface

Clicking a task should open a focused detail view. On desktop, either use a spacious detail page or a wide side sheet (not a cramped popup); preserve a clear way back to its delivery. On mobile use a full-screen detail page. The reading order is: title and status, assignees/reviewer, instructions, required file slots, review/feedback, then previous submissions. Make the required file area the dominant content, not a tab hidden behind several clicks.

```text
< System Design / Tasks

Database Design                           Needs changes
Ahmed, Omar (assigned)                    Reviewer: Dr. Mohamed
Deadline: Dec 20

Instructions
Submit the complete database design and its documentation.

Required files                                      2 of 3 ready
┌──────────────────────────────────────────────────────────────┐
│ ERD Diagram                        PDF, PNG                 │
│ [file] erd.pdf                      [Open] [Replace]         │
└──────────────────────────────────────────────────────────────┘
┌──────────────────────────────────────────────────────────────┐
│ Database Schema                    SQL, DBML                 │
│ [file] schema.sql                   [Open] [Replace]         │
└──────────────────────────────────────────────────────────────┘
┌──────────────────────────────────────────────────────────────┐
│ Database Documentation             PDF, DOCX                 │
│             [upload icon] Choose file or drop here           │
└──────────────────────────────────────────────────────────────┘
                                  [Submit for review]

Latest feedback
Dr. Mohamed · Dec 12
Update the membership relationships and submit the revised ERD.

Previous submissions                                    Expand
```

- Each named required file has its own compact bordered slot, accepted formats, file metadata or a small upload target. Use a dashed border only in the empty upload area. Do not create one huge generic upload bucket.
- Show all required slots, which ones are complete, and a single submit action for the task. Review controls are context-specific: the authorized reviewer sees Approve and Request changes, the assigned student sees submission actions, and other users see read-only content when permitted.
- Keep feedback human-readable as a short author/date/text block. Keep older versions easy to inspect without dominating the current submission. Do not add file-by-file approval unless the PDF requires it.
- When expired, show a single inline explanation near the upload controls and disable student editing/submission; staff review and deadline editing remain usable. A reopened past task stays within its original delivery.

### 3. Student Performance — a profile, not a generic analytics dashboard

Use a student selector/list followed by a focused student profile page. Keep the selected student's name, team and current delivery in a small header with an avatar or initials. Show task counts in a compact horizontal summary strip separated by fine dividers; do not build a wall of giant statistic cards. A single thin segmented status bar is enough if helpful. Follow immediately with the student's task list, actual files and feedback, then authorized private TA reports.

```text
< Student performance

[AM] Ahmed Mohamed                         [Select student]
     Team Alpha · Computer Science
----------------------------------------------------------------
12 Assigned   8 Approved   2 Under review   1 Needs changes   1 Pending
━━━━━━━━━━━━━━━━━━━━━━━─────────────

Assigned tasks                      [All deliveries] [Status]
Database Design                                  Approved
Delivery 02 · Ahmed, Omar · Submitted by Omar · On time      >
----------------------------------------------------------------
System Architecture                              Under review
Delivery 02 · Ahmed, Ali · Submitted by Ahmed · On time      >
----------------------------------------------------------------
API Documentation                               Needs changes
Delivery 02 · Ahmed · First submission: Late                  >

Private TA reports (authorized staff only)
Weekly performance report                     Dec 03
TA Mostafa
Ahmed participates actively in database design discussions...
```

Use real task data from the demo state. Separate task review status from first-submission timing. Shared task approval belongs to all assigned students, but do not present uploader count as individual contribution. Do not invent scores, rankings or productivity metrics. Clicking a task opens the same task details component.

### 4. TA Reports and Permissions

Reports should look like a clean chronological reading list: author/date, student, short title if supported, readable report body, and a quiet action to write a report. Use an editor dialog or focused page for composing. Respect privacy; students must not see reports or their private metadata.

Permissions should look like a simple settings page, not an enterprise permission matrix. Put the Permission Manager at the top, with a clear transfer action. Below, list the TAs and their existing delegated permission groups using labeled checkboxes or switches. A single student delegate selector appears in a separate section; show the Team Leader independently so it is obvious that changing the delegate does not change the leader. Preserve all agreed authorization rules.

### 5. Responsive composition and interaction quality

- At 1440px, keep the timeline and task list spacious but centered; do not stretch every row edge-to-edge. At 768px, reduce outer whitespace, retain the hierarchy, and let actions wrap naturally. At 360–390px, use one reading column, small timeline markers, stacked metadata, and full-width detail navigation. No page-level horizontal overflow.
- Mobile navigation must remain usable without a permanently expanded desktop sidebar. Do not hide important features solely because the viewport is narrow. File slots must support tap-to-select; dragging is optional.
- Make task editing, review, assignee selection, deadline editing and permission transfer actual working dialogs/sheets with consistent spacing, accessible labels, clear save/cancel buttons, and sensible focus management. Keep motion subtle and respect reduced motion.

## Implementation approach

First inspect the current routes and components and identify what produces the generic dashboard appearance. Replace that composition with the layouts above. Reuse working business logic and compatible components; introduce shared presentation primitives for delivery rows, task rows, file slots, status labels, and report entries. Do not change the underlying workflow simply to fit a template. Apply the new visual system consistently across every Deliveries-related screen, not only the landing page.

## Experience to implement

Preserve or complete the screens and interactions required by the PDF, not just static mockups:

1. **Team workspace and delivery sequence:** show previous, current, and upcoming deliveries; deadlines; meaningful task completion counts; manual creation/editing and transitions for authorized roles. Deadline expiry never advances the delivery automatically. Keep older tasks accessible for corrections.
2. **Task details:** create/edit tasks, assign one or several team members, designate a responsible reviewer, and configure named required file slots with accepted file formats. Show instructions, assignees, required files, the current submission, and feedback. An assigned student can upload on behalf of the group. Provide file selection, drag and drop where supported, clear validation, replacement before submission, and a working submit-for-review action. Use simulated files and local metadata only; do not upload to a server.
3. **Review:** show Submitted, Approved, Needs Changes and Not Submitted states. Authorized reviewers can approve or request changes with feedback. An approved task in a previous delivery can be reopened by requesting changes without reopening its delivery or interrupting the current one. Notify assignees in the local demo. Treat the complete task as the review unit; do not add a separate approval workflow for every file.
4. **Deadline controls:** block student uploads and submission edits after expiry; leave staff review available. Allow authorized doctors/TAs to directly edit the relevant deadline. When extended before expiry, use the new deadline. If the deadline expires before a first complete submission, that first submission after extension is late. If the first submission was on time, delayed staff reviews and later revisions must not reclassify it. Keep the timing result separate from the review state. Do not add penalties, lateness scores, extension requests, or automated stage transitions.
5. **Team permissions:** represent the Permission Manager, transfer of that responsibility to another supervising doctor, TA delegation, and a single student organizational delegate (initially the team leader when delegated). Transfer student delegation without changing the team leader. Use simple team-level permission groups from the PDF, no per-task permission matrix. Keep review and manual closing/starting of stages limited to authorized supervisors in the demo.
6. **Student performance:** provide a focused overview of each student's assigned work, shared assignees, statuses, files, uploader, feedback, and first-submission timing. Show meaningful counts, not numeric performance grades, rankings, or misleading productivity measures. Do not equate being the uploader with individual contribution.
7. **TA reports:** let TAs compose and view reports within their permitted scope, and let authorized doctors read reports about their students. Reports are private from students and other unauthorized viewers. They can be independent of any particular delivery.

## Frontend-only behavior and data

- Use realistic mock data for multiple deliveries, tasks, staff and students. Include one past delivery with a task needing corrections, a current delivery with mixed states, and an upcoming delivery. Include both on-time and late first submissions.
- Provide a clearly labeled demo role switcher (Permission Manager/Doctor, delegated TA, student coordinator, regular assigned student). This is a demonstration control, not authentication. Derive visible actions and read access from the selected role and assigned permissions; do not expose private reports in student views.
- Use local state and optionally localStorage for persistence of demo metadata. Make all relevant buttons, dialogs, file selectors, assignments, review actions, filters, and transitions functional. Simulate upload progress only if needed and never imply that a server upload occurred. Do not require real credentials or external APIs.
- Seed deadlines relative to a consistent demo clock, or provide a small clearly marked demo time control to test expiry and extensions. Preserve the first-submission timing result when a task is revised. Do not let changing the current deadline erase a previously missed deadline. Test both extensions before and after expiry.
- Handle empty, error, disabled, and success states with clear concise copy. Add sensible confirmation for destructive or stage-transition actions without introducing extra workflow approvals.
- Use reusable components and typed models. Separate presentation from demo business rules so real API integration can be added later. Keep mock data and demo logic isolated. Do not design or implement a production database schema.

## Responsive and accessibility requirements

- Design for desktop, tablet, and mobile, including widths around 360px, 768px, and 1440px. Do not simply shrink desktop columns.
- On larger screens use a balanced workspace layout; on small screens use a stacked layout and task detail navigation or a full-screen sheet. Keep primary actions easy to reach; avoid horizontal page overflow and tiny tap targets.
- Make file selection usable on mobile, not drag-and-drop only. Support keyboard navigation, accessible labels, focus indicators, dialogs with appropriate focus management, sufficient contrast, and text labels for statuses (not color alone).

## Scope and implementation checks

Read and follow the PDF first. For unspecified details, choose the smallest reasonable frontend convention and document it; do not silently add product rules. The exact permission granularity and review presentation can remain configurable where the specification does not define them. Do not introduce sprint boards, tracks, subtasks, dependencies, automatic delivery progression, individual productivity scores, or any other extra project-management features.

Before finishing, run the available build, lint, and type checks and fix errors. Test the following flows using the local demo:

- Multiple assignees: one student submits on behalf of all assigned students.
- Deadline changes before expiry: first submission under the new deadline is on time.
- Deadline expiry without submission: uploads are disabled; an authorized extension allows a first submission that is marked late.
- On-time submission reviewed after expiry: review succeeds and the on-time result stays unchanged.
- Corrections to a task in an earlier delivery: the current delivery remains active; student uploads respect the relevant edited deadline.
- Manual delivery transition; no automatic transition on expiry.
- Permission transfer between supervising doctors and between student delegates; Team Leader remains unchanged.
- TA reports remain private and role-appropriate; student overview reflects actual task state changes.
- No broken interactions or horizontal overflow at mobile, tablet and desktop sizes.

## Visual acceptance check (mandatory)

Run the actual application and inspect the redesigned pages at desktop, tablet, and mobile sizes using the browser or screenshot tooling available in the environment. Check the rendered screenshots, not only the component code. Correct cramped text, broken alignments, excessive whitespace, clipped actions and overflow. If browser inspection is unavailable, state that limitation instead of claiming visual verification.

The redesign is not complete if it still resembles the old dashboard with a new color palette. It must visibly match the composition specified above: a vertical roadmap, one expanded delivery, compact aligned task rows, clearly named file slots, a focused student profile and lightweight permission/report views. Check student and staff views, including a previously closed delivery with a reopened task and an expired deadline.

Deliver the implemented frontend, a concise summary of changed presentation components, any demo assumptions or verification limits, and commands to run it locally. Do not stop at a plan or design description. Implement and verify the redesign.
