import { useState, useRef, type FormEvent } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Bell,
  BookOpen,
  Check,
  ChevronDown,
  ChevronRight,
  Circle,
  Clock3,
  FileText,
  GraduationCap,
  MoreHorizontal,
  Plus,
  Users,
  CalendarDays,
  Settings2,
  ArrowUpRight,
  RotateCcw,
} from "lucide-react";
import { seed, person, people, leader, restoreTaskCreators } from "./data/seed";
import type { State, Task, Delivery, Slot, FileRecord } from "./domain/models";
import {
  can,
  staff,
  expired,
  canUpload,
  canReview,
  canEditTask,
  myTasks,
  canCreateTask,
  canReopenDelivery,
  reopenDelivery,
  isDeliveryOpen,
  saveTask,
  recordExpiry,
  changeDeadline,
  submit,
  review,
  upload,
  transition,
  hasStarted,
  removeSlotFile,
  updateRequirement,
} from "./domain/rules";
import { Dialog, Empty, StatusLabel, date } from "./components/ui";
import { PermissionChecks, TaskFields } from "./components/forms";
import { RequirementsSubmission } from "./components/RequirementsSubmission";
import {
  normalizeRequirements,
  requirementsComplete,
  submissionTypes,
  parseFormats,
} from "./domain/requirements";
import type { SubmissionType } from "./domain/models";
import { FeedbackHistory, dateTime } from "./components/FeedbackHistory";
import { AttachmentList } from "./components/SubmissionAttachments";

type Modal =
  | { kind: "delivery"; delivery?: Delivery }
  | { kind: "task"; deliveryId: string; task?: Task }
  | { kind: "deadline"; delivery: Delivery }
  | { kind: "review"; task: Task }
  | { kind: "report" }
  | { kind: "transfer" }
  | { kind: "transition"; delivery: Delivery }
  | { kind: "reopen"; delivery: Delivery }
  | { kind: "file"; file: FileRecord }
  | { kind: "reset" }
  | null;
const storageKey = "grouve-demo-v1";
function readState(): State {
  try {
    const stored = localStorage.getItem(storageKey);
    return normalizeRequirements(
      restoreTaskCreators(
        stored ? recordExpiry(JSON.parse(stored)) : structuredClone(seed),
      ),
    );
  } catch {
    return normalizeRequirements(structuredClone(seed));
  }
}
export function App() {
  const [state, setState] = useState<State>(readState);
  const stateRef = useRef(state);
  stateRef.current = state;
  const [submissionBlocked, setSubmissionBlocked] = useState(false);
  const [actor, setActor] = useState("doctor");
  const [page, setPage] = useState("Deliveries");
  const [expanded, setExpanded] = useState<string[]>(["d2"]);
  const [taskId, setTaskId] = useState<string | null>(null);
  const [modal, setModal] = useState<Modal>(null);
  const [message, setMessage] = useState("");
  const [selectedStudent, setSelectedStudent] = useState("ahmed");
  const [statusFilter, setStatusFilter] = useState("All statuses");
  const [deliveryFilter, setDeliveryFilter] = useState("All deliveries");
  const [notifications, setNotifications] = useState(false);
  const [formError, setFormError] = useState("");
  const current = state.deliveries.find((d) => d.state === "active");
  const activeTask = state.tasks.find((t) => t.id === taskId);
  const isStaff = staff(actor);
  const manager = state.manager === actor;
  const showSubmissionControls =
    !!activeTask &&
    !isStaff &&
    activeTask.assignees.includes(actor) &&
    (activeTask.status === "Not submitted" ||
      activeTask.status === "Needs changes");
  const save = (next: State) => {
    stateRef.current = next;
    setState(next);
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      setMessage("Storage is full. Changes remain available for this session.");
    }
  };
  const act = (fn: () => State, success: string) => {
    try {
      save(fn());
      setMessage(success);
      return true;
    } catch (e) {
      setMessage((e as Error).message);
      return false;
    }
  };
  const open = (m: Modal) => {
    if (
      m?.kind === "task" &&
      m.task &&
      !canEditTask(
        stateRef.current,
        actor,
        stateRef.current.tasks.find((t) => t.id === m.task!.id) ?? m.task,
      )
    ) {
      setMessage("You do not have permission to edit this task.");
      return;
    }

    if (
      m?.kind === "task" &&
      !m.task &&
      !canCreateTask(state, actor, m.deliveryId)
    ) {
      setMessage("New tasks cannot be created in this delivery.");
      return;
    }

    setFormError("");
    setModal(m);
  };
  const resetDemo = () => {
    save(normalizeRequirements(structuredClone(seed)));
    setActor("doctor");
    setPage("Deliveries");
    setExpanded(["d2"]);
    setTaskId(null);
    setModal(null);
    setSelectedStudent("ahmed");
    setStatusFilter("All statuses");
    setDeliveryFilter("All deliveries");
    setNotifications(false);
    setFormError("");
    setMessage("Demo reset to the default data and settings.");
  };
  const switchRole = (id: string) => {
    setActor(id);
    setPage("Deliveries");
    setTaskId(null);
    setNotifications(false);
    setMessage("");
  };
  const toggle = (id: string) =>
    setExpanded((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  const names = (ids: string[]) =>
    ids.map((id) => person(id).name.split(" ")[0]).join(", ");
  const taskRows = (tasks: Task[], performance = false, personal = false) => (
    <div className="task-list">
      {tasks.length ? (
        tasks.map((t) => (
          <button
            className="task-row"
            key={t.id}
            onClick={() => setTaskId(t.id)}
          >
            <span className="file-icon">
              <FileText size={19} />
            </span>
            <span className="task-copy">
              <strong>{t.title}</strong>
              <span>
                {personal ? (
                  <>
                    {state.deliveries.find((d) => d.id === t.deliveryId)
                      ?.teamName ?? "Team Alpha"}{" "}
                    ·{" "}
                    {state.deliveries.find((d) => d.id === t.deliveryId)?.name}{" "}
                    · Due{" "}
                    {dateTime(
                      state.deliveries.find((d) => d.id === t.deliveryId)!
                        .deadline,
                    )}
                  </>
                ) : (
                  <>
                    {performance
                      ? state.deliveries.find((d) => d.id === t.deliveryId)
                          ?.name + " · "
                      : ""}
                    {names(t.assignees)}
                    <span className="meta-dot">·</span>
                    {performance
                      ? t.submissions.length
                        ? "Submitted by " +
                          person(t.submissions.at(-1)!.uploader).name.split(
                            " ",
                          )[0] +
                          " · " +
                          t.timing
                        : "No submission yet"
                      : person(t.reviewer).name}
                  </>
                )}
              </span>
            </span>
            <StatusLabel status={t.status} />
            <ChevronRight size={16} className="row-chevron" />
          </button>
        ))
      ) : (
        <Empty>No tasks match this view.</Empty>
      )}
    </div>
  );
  const handleForm = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const value = (name: string) => String(data.get(name) ?? "").trim();
    let next = state;
    try {
      if (modal?.kind === "reset") {
        resetDemo();
        return;
      }
      if (modal?.kind === "deadline") {
        if (!staff(actor) || !can(state, actor, "deliveries"))
          throw Error("You cannot edit this deadline.");
        next = changeDeadline(state, modal.delivery.id, value("deadline"));
      }
      if (modal?.kind === "delivery") {
        if (!can(state, actor, "deliveries"))
          throw Error("You cannot manage deliveries.");
        const d: Delivery = {
          id: modal.delivery?.id ?? crypto.randomUUID(),
          name: value("name"),
          description: value("description"),
          deadline:
            modal.delivery && !staff(actor)
              ? modal.delivery.deadline
              : modal.delivery && !staff(actor)
                ? modal.delivery.deadline
                : value("deadline"),
          state: modal.delivery?.state ?? "upcoming",
          closedAt: modal.delivery?.closedAt,
        };
        next = {
          ...state,
          deliveries: modal.delivery
            ? state.deliveries.map((x) => (x.id === d.id ? d : x))
            : [...state.deliveries, d],
        };
      }
      if (modal?.kind === "task") {
        if (!can(state, actor, "tasks"))
          throw Error("You cannot manage tasks.");
        const assignees = data.getAll("assignees").map(String);
        if (!assignees.length) throw Error("Select at least one student.");
        const ids = data.getAll("requirementId").map(String);
        if (!ids.length) throw Error("Select at least one submission type.");
        const slots: Slot[] = ids.map((id) => {
          const kind = value("requirementKind-" + id);
          if (
            kind !== "legacy" &&
            !submissionTypes.some((type) => type.id === kind)
          )
            throw Error("Unknown submission type.");
          const type = kind === "legacy" ? undefined : (kind as SubmissionType);
          const formats = parseFormats(value("requirementFormats-" + id));
          if (formats.some((format) => !/^[a-z0-9]+$/i.test(format)))
            throw Error("Use comma-separated extensions such as pdf, docx.");
          if (
            type &&
            type !== "any-file" &&
            type !== "link" &&
            type !== "text" &&
            !formats.length
          )
            throw Error("Enter accepted formats for each file.");
          const name = value("requirementName-" + id);
          if (!name) throw Error("Enter a label for every file requirement.");
          return {
            ...modal.task?.slots.find((slot) => slot.id === id),
            id,
            type,
            name,
            formats: formats.join(", ").toUpperCase(),
            required:
              type === "link" ||
              type === "text" ||
              value("requirementRequired-" + id) !== "optional",
          };
        });
        const t: Task = {
          ...(modal.task ?? {
            id: crypto.randomUUID(),
            status: "Not submitted",
            submissions: [],
            feedback: [],
            missedDeadline: expired(state, modal.deliveryId),
          }),
          deliveryId: modal.deliveryId,
          title: value("title"),
          instructions: value("instructions"),
          assignees,
          reviewer: value("reviewer"),
          submissionRequirements: true,
          slots,
        };
        next = saveTask(stateRef.current, actor, t);
      }
      if (modal?.kind === "review")
        next = review(
          state,
          actor,
          modal.task.id,
          "Needs changes",
          value("feedback"),
        );
      if (modal?.kind === "report") {
        if (person(actor).role !== "ta") throw Error("Only TAs write reports.");
        next = {
          ...state,
          reports: [
            {
              id: crypto.randomUUID(),
              author: actor,
              student: value("student"),
              date: state.now,
              title: value("title"),
              body: value("body"),
            },
            ...state.reports,
          ],
        };
      }
      if (modal?.kind === "transfer") {
        if (!manager)
          throw Error(
            "Only the Permission Manager can transfer responsibility.",
          );
        next = { ...state, manager: value("doctor") };
      }
      if (modal?.kind === "reopen") {
        next = reopenDelivery(
          stateRef.current,
          actor,
          modal.delivery.id,
          value("deadline"),
        );
        setExpanded((previous) =>
          previous.includes(modal.delivery.id)
            ? previous
            : [...previous, modal.delivery.id],
        );
      }
      if (modal?.kind === "transition")
        next = transition(state, actor, modal.delivery.id);
      save(next);
      setModal(null);
      setMessage("Changes saved.");
    } catch (e) {
      setFormError((e as Error).message);
    }
  };
  const reportList = (student?: string) => {
    const list = state.reports.filter(
      (r) =>
        (!student || r.student === student) &&
        (person(actor).role === "doctor" || r.author === actor),
    );
    return list.length ? (
      <div className="reports">
        {list.map((r) => (
          <article className="report" key={r.id}>
            <div className="report-meta">
              <span className="avatar small">{person(r.author).initials}</span>
              <span>
                {person(r.author).name}
                <span className="meta-dot">·</span>
                {date(r.date)}
              </span>
              <span className="private-label">Private</span>
            </div>
            <h3>{r.title}</h3>
            <p className="muted">{person(r.student).name}</p>
            <p>{r.body}</p>
          </article>
        ))}
      </div>
    ) : (
      <Empty>No reports in your permitted scope.</Empty>
    );
  };
  return (
    <>
      <header className="app-header">
        <div className="header-inner">
          <a
            className="brand"
            href="#"
            onClick={(e) => {
              e.preventDefault();
              setTaskId(null);
              setPage("Deliveries");
            }}
          >
            <span className="brand-mark">
              <GraduationCap size={21} />
            </span>
            grouve<span className="breadcrumb-slash">/</span>
            <span className="team-breadcrumb">Team Alpha</span>
          </a>
          <div className="header-controls">
            <button
              className="icon-button notification-button"
              aria-label="Notifications"
              onClick={() => setNotifications(!notifications)}
            >
              <Bell size={18} />
              {state.notices.some((n) => n.recipients.includes(actor)) && <i />}
            </button>
            <label className="role-control">
              <span>Demo role</span>
              <select
                aria-label="Demo role"
                value={actor}
                onChange={(e) => switchRole(e.target.value)}
              >
                {people.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ·{" "}
                    {state.manager === p.id
                      ? "Permission Manager"
                      : p.role === "ta"
                        ? "Delegated TA"
                        : p.role === "doctor"
                          ? "Doctor"
                          : p.id === state.delegate
                            ? "Student coordinator"
                            : "Student"}
                  </option>
                ))}
              </select>
            </label>
            <span className="avatar">{person(actor).initials}</span>
          </div>
        </div>
      </header>
      {notifications && (
        <aside className="notification-panel">
          <h3>Notifications</h3>
          {state.notices
            .filter((n) => n.recipients.includes(actor))
            .map((n) => (
              <p key={n.id}>{n.text}</p>
            ))}
          {!state.notices.some((n) => n.recipients.includes(actor)) && (
            <p>No notifications for you.</p>
          )}
        </aside>
      )}
      <main>
        <div className="workspace-heading">
          <div className="eyebrow">GRADUATION PROJECT · 2026 / 2027</div>
          <div className="title-line">
            <div>
              <h1>University Management System</h1>
              <p>A shared space to move your project forward.</p>
            </div>
            <span className="team-tag">
              <Users size={15} />
              Team Alpha
              <span className="tag-divider" />4 students
            </span>
          </div>
        </div>
        <nav aria-label="Workspace">
          {[
            "Deliveries",
            "My Tasks",
            ...(isStaff ? ["Student performance", "TA reports"] : []),
            ...(manager ? ["Permissions"] : []),
          ].map((tab) => (
            <button
              key={tab}
              className={page === tab ? "selected" : ""}
              onClick={() => {
                setPage(tab);
                setTaskId(null);
              }}
            >
              {tab === "Deliveries" ? (
                <BookOpen size={16} />
              ) : tab === "My Tasks" ? (
                <FileText size={16} />
              ) : tab === "Student performance" ? (
                <Users size={16} />
              ) : tab === "TA reports" ? (
                <FileText size={16} />
              ) : (
                <Settings2 size={16} />
              )}
              <span>{tab}</span>
              {tab === "Deliveries" && (
                <span className="nav-count">{state.deliveries.length}</span>
              )}
            </button>
          ))}
        </nav>
        {message && (
          <div className="toast" role="status">
            <span>{message}</span>
            <button
              className="icon-button"
              onClick={() => setMessage("")}
              aria-label="Dismiss message"
            >
              ×
            </button>
          </div>
        )}
        {activeTask ? (
          <section className="detail">
            <button className="back" onClick={() => setTaskId(null)}>
              <ArrowLeft size={16} />
              {page === "My Tasks" ? (
                "My Tasks"
              ) : (
                <>
                  {
                    state.deliveries.find(
                      (d) => d.id === activeTask.deliveryId,
                    )!.name
                  }{" "}
                  / Tasks
                </>
              )}
            </button>
            <div className="section-heading">
              <div>
                <h2 className="detail-title">{activeTask.title}</h2>
                <p>
                  {names(activeTask.assignees)}{" "}
                  <span className="muted">· Assigned students</span>
                </p>
              </div>
              <StatusLabel status={activeTask.status} />
            </div>
            <div className="detail-meta">
              <span>
                Reviewer: <strong>{person(activeTask.reviewer).name}</strong>
              </span>
              <span>
                Created by:{" "}
                <strong>
                  {activeTask.createdBy
                    ? (person(activeTask.createdBy)?.name ?? "Not recorded")
                    : "Not recorded"}
                </strong>
              </span>
              <span>
                <CalendarDays size={14} />
                Due{" "}
                {date(
                  state.deliveries.find((d) => d.id === activeTask.deliveryId)!
                    .deadline,
                )}
              </span>
              {activeTask.timing && (
                <span>
                  First submission: <strong>{activeTask.timing}</strong>
                </span>
              )}
              {canEditTask(state, actor, activeTask) && (
                <button
                  className="text-button"
                  onClick={() =>
                    open({
                      kind: "task",
                      deliveryId: activeTask.deliveryId,
                      task: activeTask,
                    })
                  }
                >
                  Edit task <ArrowUpRight size={13} />
                </button>
              )}
            </div>
            <div className="instructions">
              <h3>Instructions</h3>
              <p>{activeTask.instructions}</p>
            </div>
            {!hasStarted(state, activeTask.deliveryId) && (
              <div className="inline-warning" role="note">
                This delivery has not started yet.
              </div>
            )}
            {hasStarted(state, activeTask.deliveryId) &&
              !isDeliveryOpen(state, activeTask.deliveryId) && (
                <div className="inline-warning" role="note">
                  This delivery is closed. Student uploads and submissions are
                  locked until a supervisor reopens it.
                  {canReopenDelivery(state, actor, activeTask.deliveryId) && (
                    <button
                      className="text-button"
                      onClick={() =>
                        open({
                          kind: "reopen",
                          delivery: state.deliveries.find(
                            (d) => d.id === activeTask.deliveryId,
                          )!,
                        })
                      }
                    >
                      Reopen Delivery
                    </button>
                  )}
                </div>
              )}
            {isDeliveryOpen(state, activeTask.deliveryId) &&
              expired(state, activeTask.deliveryId) && (
                <div className="inline-warning">
                  The deadline has passed. Student uploads and submissions are
                  locked. An authorized supervisor can extend the deadline.
                  {staff(actor) && can(state, actor, "deliveries") && (
                    <button
                      className="text-button"
                      onClick={() =>
                        open({
                          kind: "deadline",
                          delivery: state.deliveries.find(
                            (d) => d.id === activeTask.deliveryId,
                          )!,
                        })
                      }
                    >
                      Edit deadline
                    </button>
                  )}
                </div>
              )}
            <RequirementsSubmission
              key={
                activeTask.id +
                ":" +
                activeTask.slots.map((slot) => slot.id).join(",")
              }
              slots={activeTask.slots}
              editable={canUpload(state, actor, activeTask)}
              showControls={showSubmissionControls}
              onFile={(slotId, file) =>
                act(
                  () =>
                    upload(stateRef.current, actor, activeTask.id, slotId, {
                      ...file,
                      uploadedBy: actor,
                      date: stateRef.current.now,
                    }),
                  "File validated and added to your submission.",
                )
              }
              onRemove={(slotId) =>
                act(
                  () =>
                    removeSlotFile(
                      stateRef.current,
                      actor,
                      activeTask.id,
                      slotId,
                    ),
                  "File removed from your current draft.",
                )
              }
              onValue={(slotId, value) => {
                try {
                  save(
                    updateRequirement(
                      stateRef.current,
                      actor,
                      activeTask.id,
                      slotId,
                      value,
                    ),
                  );
                } catch (e) {
                  setMessage((e as Error).message);
                }
              }}
              onBlockedChange={setSubmissionBlocked}
            />
            {!!activeTask.attachments?.length && (
              <details className="history">
                <summary>Previously added content</summary>
                <AttachmentList attachments={activeTask.attachments} />
              </details>
            )}
            {showSubmissionControls && (
              <div className="submit-row">
                <span className="muted">
                  One submission for all assigned students.
                </span>
                <button
                  className="primary"
                  disabled={
                    !canUpload(state, actor, activeTask) ||
                    submissionBlocked ||
                    !requirementsComplete(activeTask)
                  }
                  onClick={() =>
                    act(
                      () => submit(state, actor, activeTask.id),
                      "Submitted for review on behalf of all assignees.",
                    )
                  }
                >
                  Submit for review <ArrowRight size={15} />
                </button>
              </div>
            )}
            {canReview(state, actor, activeTask) &&
              activeTask.status !== "Not submitted" && (
                <div className="review-bar">
                  <div>
                    <strong>Review this task</strong>
                    <small>
                      Your decision applies to the complete submission.
                    </small>
                  </div>
                  <button
                    onClick={() => open({ kind: "review", task: activeTask })}
                  >
                    Request changes
                  </button>
                  {activeTask.status !== "Approved" && (
                    <button
                      className="primary"
                      onClick={() =>
                        act(
                          () =>
                            review(state, actor, activeTask.id, "Approved", ""),
                          "Task approved for all assignees.",
                        )
                      }
                    >
                      <Check size={15} />
                      Approve
                    </button>
                  )}
                </div>
              )}
            <FeedbackHistory task={activeTask} />
            <details className="history">
              <summary>
                Previous submissions{" "}
                <span>{activeTask.submissions.length} versions</span>
              </summary>
              {activeTask.submissions.map((s, i) => (
                <article key={i}>
                  <strong>
                    Submission attempt {i + 1} · {dateTime(s.date)}
                  </strong>
                  <p>
                    Submitted by {person(s.uploader).name} · {activeTask.timing}
                  </p>
                  {s.files.map((f, j) => (
                    <button
                      className="text-button"
                      key={j}
                      onClick={() => open({ kind: "file", file: f })}
                    >
                      {f.name} <ArrowUpRight size={13} />
                    </button>
                  ))}
                  <AttachmentList attachments={s.attachments ?? []} />
                </article>
              ))}
            </details>
          </section>
        ) : page === "My Tasks" ? (
          <section>
            <div className="page-heading">
              <h2>My Tasks</h2>
              <p>
                {isStaff
                  ? "Tasks you are responsible for reviewing across all deliveries."
                  : "All tasks assigned to you, including shared work."}
              </p>
            </div>
            <div className="surface">
              {taskRows(myTasks(state, actor), false, true)}
            </div>
          </section>
        ) : page === "Deliveries" ? (
          <section>
            <div className="section-heading page-heading">
              <div>
                <h2>Project deliveries</h2>
                <p>Every stage, one step closer.</p>
              </div>
              {can(state, actor, "deliveries") && (
                <button
                  className="primary"
                  onClick={() => open({ kind: "delivery" })}
                >
                  <Plus size={16} />
                  New delivery
                </button>
              )}
            </div>
            <div className="roadmap-summary">
              <span>
                <span className="live-dot" />
                {current
                  ? current.name + " is in progress"
                  : "No active delivery"}
              </span>
              <span>
                {state.deliveries.filter((d) => d.state === "closed").length} of{" "}
                {state.deliveries.length} stages completed
              </span>
            </div>
            <div className="timeline">
              {state.deliveries.map((d, i) => {
                const tasks = state.tasks.filter((t) => t.deliveryId === d.id);
                const approved = tasks.filter(
                  (t) => t.status === "Approved",
                ).length;
                const corrections = tasks.filter(
                  (t) => t.status === "Needs changes",
                ).length;
                const isOpen = expanded.includes(d.id);
                return (
                  <article
                    className={
                      "timeline-item " + (isOpen ? "expanded " : "") + d.state
                    }
                    key={d.id}
                  >
                    <div className="timeline-marker">
                      {d.state === "closed" ? (
                        <Check size={15} />
                      ) : d.state === "active" ? (
                        <span />
                      ) : (
                        <Circle size={12} />
                      )}
                    </div>
                    <div className="delivery-panel">
                      <button
                        className="delivery-toggle"
                        onClick={() => toggle(d.id)}
                        aria-expanded={isOpen}
                      >
                        <span className="delivery-number">
                          {String(i + 1).padStart(2, "0")}
                        </span>
                        <span className="delivery-name">
                          <strong>{d.name}</strong>
                          {!isOpen && (
                            <small>
                              {d.state === "closed" || d.state === "open"
                                ? `${approved} of ${tasks.length} tasks approved`
                                : d.description}
                            </small>
                          )}
                        </span>
                        <span className={"delivery-state " + d.state}>
                          {d.state === "active" ? (
                            <>
                              <span className="live-dot" />
                              In progress
                            </>
                          ) : d.state === "open" ? (
                            "Open"
                          ) : d.state === "closed" ? (
                            "Closed"
                          ) : (
                            "Not started"
                          )}
                        </span>
                        {!isOpen && corrections > 0 && (
                          <span className="correction-count">
                            {corrections} needs changes
                          </span>
                        )}
                        {isOpen ? (
                          <ChevronDown size={17} />
                        ) : (
                          <ChevronRight size={17} />
                        )}
                      </button>
                      {isOpen && (
                        <>
                          <div className="delivery-body">
                            <p className="delivery-description">
                              {d.description}
                            </p>
                            <div className="delivery-tools">
                              {d.state === "closed" ||
                              d.state === "open" ||
                              d.closedAt ? (
                                <dl className="delivery-dates">
                                  <div>
                                    <dt>Scheduled deadline</dt>
                                    <dd>
                                      <time dateTime={d.deadline}>
                                        {dateTime(d.deadline)}
                                      </time>
                                    </dd>
                                  </div>
                                  <div>
                                    <dt>
                                      {d.state === "open"
                                        ? "Last closed at"
                                        : "Closed at"}
                                    </dt>
                                    <dd>
                                      {d.closedAt ? (
                                        <time dateTime={d.closedAt}>
                                          {dateTime(d.closedAt)}
                                        </time>
                                      ) : (
                                        "Not recorded"
                                      )}
                                    </dd>
                                  </div>
                                </dl>
                              ) : (
                                <span>
                                  <CalendarDays size={14} />
                                  Due {date(d.deadline)}
                                  {expired(state, d.id) && (
                                    <span className="expired-label">
                                      Expired
                                    </span>
                                  )}
                                </span>
                              )}
                              <div>
                                {staff(actor) &&
                                  can(state, actor, "deliveries") && (
                                    <button
                                      className="text-button"
                                      onClick={() =>
                                        open({ kind: "deadline", delivery: d })
                                      }
                                    >
                                      Edit deadline
                                    </button>
                                  )}
                                {can(state, actor, "deliveries") && (
                                  <button
                                    className="icon-button"
                                    aria-label={"Edit " + d.name}
                                    onClick={() =>
                                      open({ kind: "delivery", delivery: d })
                                    }
                                  >
                                    <MoreHorizontal size={18} />
                                  </button>
                                )}
                              </div>
                            </div>
                            <div className="progress-line">
                              <div className="progress-track">
                                <span
                                  style={{
                                    width: tasks.length
                                      ? `${(approved / tasks.length) * 100}%`
                                      : "0%",
                                  }}
                                />
                              </div>
                              <span>
                                {approved} of {tasks.length} tasks approved
                              </span>
                            </div>
                          </div>
                          {taskRows(tasks)}
                          <div className="delivery-footer">
                            {canCreateTask(state, actor, d.id) ? (
                              <button
                                className="text-button"
                                onClick={() =>
                                  open({ kind: "task", deliveryId: d.id })
                                }
                              >
                                <Plus size={15} />
                                Add task
                              </button>
                            ) : (
                              <span className="muted">
                                {tasks.length} assigned team tasks
                              </span>
                            )}
                            {staff(actor) &&
                              can(state, actor, "deliveries") &&
                              d.state !== "closed" && (
                                <button
                                  className="secondary"
                                  disabled={d.state === "upcoming" && !!current}
                                  onClick={() =>
                                    open({ kind: "transition", delivery: d })
                                  }
                                >
                                  {d.state === "upcoming"
                                    ? "Start delivery"
                                    : "Close delivery"}
                                  <ArrowRight size={14} />
                                </button>
                              )}
                            {d.state === "closed" &&
                              (canReopenDelivery(state, actor, d.id) ? (
                                <button
                                  className="secondary"
                                  onClick={() =>
                                    open({ kind: "reopen", delivery: d })
                                  }
                                >
                                  <RotateCcw size={14} />
                                  Reopen Delivery
                                </button>
                              ) : (
                                <span className="muted">
                                  Closed · tasks remain accessible
                                </span>
                              ))}
                          </div>
                        </>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
            <div className="workspace-note">
              <BookOpen size={16} />
              <span>
                A little structure. A clear next step. Deliveries move forward
                when your supervisor is ready.
              </span>
            </div>
          </section>
        ) : page === "Student performance" && isStaff ? (
          <section>
            <div className="section-heading page-heading">
              <div>
                <h2>Student performance</h2>
                <p>The work behind each student’s progress.</p>
              </div>
              <label className="visually-labelled">
                <span>Select student</span>
                <select
                  value={selectedStudent}
                  onChange={(e) => setSelectedStudent(e.target.value)}
                >
                  {people
                    .filter((p) => p.role === "student")
                    .map((p) => (
                      <option value={p.id} key={p.id}>
                        {p.name}
                      </option>
                    ))}
                </select>
              </label>
            </div>
            <div className="profile">
              <span className="avatar large">
                {person(selectedStudent).initials}
              </span>
              <div>
                <h2>{person(selectedStudent).name}</h2>
                <p>Team Alpha · Computer Science</p>
                <small>Current delivery: {current?.name ?? "None"}</small>
              </div>
            </div>
            <div className="stats-strip">
              {[
                "Assigned",
                "Approved",
                "Submitted",
                "Needs changes",
                "Not submitted",
              ].map((s) => (
                <div key={s}>
                  <strong>
                    {
                      state.tasks.filter(
                        (t) =>
                          t.assignees.includes(selectedStudent) &&
                          (s === "Assigned" || t.status === s),
                      ).length
                    }
                  </strong>
                  <span>
                    {s === "Submitted"
                      ? "Under review"
                      : s === "Not submitted"
                        ? "Pending"
                        : s}
                  </span>
                </div>
              ))}
            </div>
            <p className="timing-summary">
              {
                state.tasks.filter(
                  (t) =>
                    t.assignees.includes(selectedStudent) &&
                    t.timing === "On time",
                ).length
              }{" "}
              on-time first submissions ·{" "}
              {
                state.tasks.filter(
                  (t) =>
                    t.assignees.includes(selectedStudent) &&
                    t.timing === "Late",
                ).length
              }{" "}
              late. Shared approvals apply to all assignees; uploader is not a
              measure of contribution.
            </p>
            <div className="section-heading filter-heading">
              <h3>Assigned tasks</h3>
              <div>
                <select
                  aria-label="Filter delivery"
                  value={deliveryFilter}
                  onChange={(e) => setDeliveryFilter(e.target.value)}
                >
                  <option>All deliveries</option>
                  {state.deliveries.map((d) => (
                    <option value={d.id} key={d.id}>
                      {d.name}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="Filter status"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                >
                  {[
                    "All statuses",
                    "Approved",
                    "Submitted",
                    "Needs changes",
                    "Not submitted",
                  ].map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="surface">
              {taskRows(
                state.tasks.filter(
                  (t) =>
                    t.assignees.includes(selectedStudent) &&
                    (statusFilter === "All statuses" ||
                      t.status === statusFilter) &&
                    (deliveryFilter === "All deliveries" ||
                      t.deliveryId === deliveryFilter),
                ),
                true,
              )}
            </div>
            <div className="section-heading report-section-heading">
              <h3>Private TA reports</h3>
              <span className="muted">Authorized staff only</span>
            </div>
            {reportList(selectedStudent)}
          </section>
        ) : page === "TA reports" && isStaff ? (
          <section>
            <div className="section-heading page-heading">
              <div>
                <h2>TA reports</h2>
                <p>
                  Thoughtful observations, kept within the team’s academic
                  staff.
                </p>
              </div>
              {person(actor).role === "ta" && (
                <button
                  className="primary"
                  onClick={() => open({ kind: "report" })}
                >
                  <Plus size={15} />
                  Write report
                </button>
              )}
            </div>
            <div className="privacy-note">
              Private reports · Doctors can read team reports. TAs see their own
              reports. Students have no access.
            </div>
            {reportList()}
          </section>
        ) : page === "Permissions" && manager ? (
          <section>
            <div className="page-heading">
              <h2>Team permissions</h2>
              <p>Clear responsibilities. Just the access each person needs.</p>
            </div>
            <section className="settings-section">
              <div className="section-heading">
                <div>
                  <h3>Permission Manager</h3>
                  <p>Manages delegation for this team.</p>
                </div>
                <button onClick={() => open({ kind: "transfer" })}>
                  Transfer responsibility <ArrowRight size={14} />
                </button>
              </div>
              <div className="person-line">
                <span className="avatar">{person(state.manager).initials}</span>
                <div>
                  <strong>{person(state.manager).name}</strong>
                  <small>Supervising doctor · Permission Manager</small>
                </div>
              </div>
            </section>
            <section className="settings-section">
              <h3>Teaching assistant</h3>
              <p>
                Delegate team-level responsibilities to {person("ta").name}.
              </p>
              <PermissionChecks
                groups={state.taGroups}
                onChange={(groups) => save({ ...state, taGroups: groups })}
              />
            </section>
            <section className="settings-section">
              <h3>Student coordinator</h3>
              <p>
                One student can organize the team’s work. Review and stage
                transitions remain with supervisors.
              </p>
              <label>
                Organizational delegate
                <select
                  value={state.delegate}
                  onChange={(e) => save({ ...state, delegate: e.target.value })}
                >
                  {people
                    .filter((p) => p.role === "student")
                    .map((p) => (
                      <option value={p.id} key={p.id}>
                        {p.name}
                      </option>
                    ))}
                </select>
              </label>
              <PermissionChecks
                groups={state.studentGroups}
                student
                onChange={(groups) => save({ ...state, studentGroups: groups })}
              />
              <p className="leader-note">
                Team Leader: <strong>{person(leader).name}</strong> · Delegation
                does not change the Team Leader.
              </p>
            </section>
          </section>
        ) : null}
        <footer>
          <span className="footer-brand">
            grouve<span>Made for meaningful progress.</span>
          </span>
          <button
            className="text-button reset-demo"
            onClick={() => open({ kind: "reset" })}
          >
            <RotateCcw size={13} />
            Reset demo
          </button>
          <details className="demo-tools">
            <summary>
              <Clock3 size={13} />
              Demo clock · {date(state.now)}
            </summary>
            <div>
              <label>
                Demo time
                <input
                  type="datetime-local"
                  value={state.now}
                  onChange={(e) => {
                    if (e.target.value)
                      save(recordExpiry({ ...state, now: e.target.value }));
                  }}
                />
              </label>
              <p>
                Advance time to test expiry. No automatic stage transitions.
              </p>
            </div>
          </details>
        </footer>
      </main>
      {modal && (
        <Dialog
          title={
            modal.kind === "reopen"
              ? "Reopen Delivery"
              : modal.kind === "reset"
                ? "Reset demo to default?"
                : modal.kind === "deadline"
                  ? "Edit deadline"
                  : modal.kind === "delivery"
                    ? modal.delivery
                      ? "Edit delivery"
                      : "New delivery"
                    : modal.kind === "task"
                      ? modal.task
                        ? "Edit task"
                        : "New task"
                      : modal.kind === "review"
                        ? "Request changes"
                        : modal.kind === "report"
                          ? "Write private report"
                          : modal.kind === "transfer"
                            ? "Transfer responsibility"
                            : modal.kind === "file"
                              ? "Local file details"
                              : modal.delivery.state !== "upcoming"
                                ? "Close delivery"
                                : "Start delivery"
          }
          onClose={() => setModal(null)}
        >
          {modal.kind === "file" ? (
            <div className="file-preview">
              <FileText size={32} />
              <h3>{modal.file.name}</h3>
              <p>
                {Math.ceil(modal.file.size / 1024)} KB · Added by{" "}
                {person(modal.file.uploadedBy).name}
              </p>
              <p>
                Demo file metadata only. File contents are not stored or
                uploaded to a server.
              </p>
              <button onClick={() => setModal(null)}>Done</button>
            </div>
          ) : (
            <form onSubmit={handleForm}>
              {modal.kind === "reset" && (
                <p>
                  This resets deliveries, tasks, submissions, feedback,
                  permissions, reports, notifications, and the demo clock to
                  their defaults. Your demo changes will be removed.
                </p>
              )}
              {modal.kind === "reopen" && (
                <>
                  <p>
                    Reopen {modal.delivery.name} for task creation and student
                    work. Any current delivery will stay active, and existing
                    work and review states will be preserved.
                  </p>
                  <p className="muted">
                    {expired(state, modal.delivery.id)
                      ? "The existing deadline has expired. Choose a future deadline."
                      : "Keep the existing deadline or choose a new future deadline."}
                  </p>
                  <label>
                    Submission deadline
                    <input
                      type="datetime-local"
                      name="deadline"
                      required
                      min={state.now}
                      defaultValue={modal.delivery.deadline}
                    />
                  </label>
                </>
              )}
              {modal.kind === "deadline" && (
                <>
                  <p>
                    Updates the submission window for {modal.delivery.name}.
                    Previously missed deadlines and first-submission timing are
                    preserved.
                  </p>
                  <label>
                    Deadline
                    <input
                      name="deadline"
                      type="datetime-local"
                      required
                      defaultValue={modal.delivery.deadline}
                    />
                  </label>
                </>
              )}
              {modal.kind === "delivery" && (
                <>
                  <label>
                    Delivery name
                    <input
                      name="name"
                      required
                      defaultValue={modal.delivery?.name}
                    />
                  </label>
                  <label>
                    Description
                    <textarea
                      name="description"
                      required
                      defaultValue={modal.delivery?.description}
                    />
                  </label>
                  <label>
                    Deadline
                    <input
                      name="deadline"
                      type="datetime-local"
                      required
                      disabled={!!modal.delivery && !staff(actor)}
                      defaultValue={
                        modal.delivery?.deadline ?? "2027-01-01T23:59"
                      }
                    />
                  </label>
                  <p className="muted">
                    New deliveries begin as upcoming. Supervisors start them
                    manually.
                  </p>
                </>
              )}
              {modal.kind === "task" && (
                <TaskFields task={modal.task} state={state} />
              )}
              {modal.kind === "review" && (
                <>
                  <p>
                    Tell the assigned students what needs updating in{" "}
                    {modal.task.title}. The delivery’s stage and
                    first-submission timing stay the same.
                  </p>
                  <label>
                    Feedback
                    <textarea
                      name="feedback"
                      required
                      autoFocus
                      placeholder="Describe the changes needed…"
                    />
                  </label>
                </>
              )}
              {modal.kind === "report" && (
                <>
                  <p>Visible to you and the team’s supervising doctors.</p>
                  <label>
                    Student
                    <select name="student">
                      {people
                        .filter((p) => p.role === "student")
                        .map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name}
                          </option>
                        ))}
                    </select>
                  </label>
                  <label>
                    Title
                    <input name="title" required />
                  </label>
                  <label>
                    Report
                    <textarea name="body" required rows={5} />
                  </label>
                </>
              )}
              {modal.kind === "transfer" && (
                <>
                  <p>
                    The selected supervising doctor will manage team
                    permissions. You will retain your supervising doctor access.
                  </p>
                  <label>
                    New Permission Manager
                    <select name="doctor">
                      {people
                        .filter(
                          (p) => p.role === "doctor" && p.id !== state.manager,
                        )
                        .map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name}
                          </option>
                        ))}
                    </select>
                  </label>
                </>
              )}
              {modal.kind === "transition" && (
                <p>
                  {modal.delivery.state !== "upcoming"
                    ? "Close " +
                      modal.delivery.name +
                      "? Task states and work will be preserved. Student uploads and new task creation will be locked. Any other active delivery will stay active."
                    : "Start " +
                      modal.delivery.name +
                      " as the current delivery?"}
                </p>
              )}
              {formError && (
                <p className="form-error" role="alert">
                  {formError}
                </p>
              )}
              <div className="dialog-actions">
                <button type="button" onClick={() => setModal(null)}>
                  Cancel
                </button>
                <button className="primary" type="submit">
                  {modal.kind === "reopen"
                    ? "Reopen Delivery"
                    : modal.kind === "reset"
                      ? "Reset demo"
                      : modal.kind === "review"
                        ? "Send feedback"
                        : modal.kind === "transition"
                          ? "Confirm"
                          : modal.kind === "transfer"
                            ? "Transfer responsibility"
                            : "Save changes"}
                </button>
              </div>
            </form>
          )}
        </Dialog>
      )}
    </>
  );
}
