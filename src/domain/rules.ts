import type { Group, State, Task, FileRecord, Attachment } from "./models";
import { person, people } from "../data/seed";
import {
  acceptsName,
  isFileRequirement,
  requirementError,
  validationKey,
  isRequired,
} from "./requirements";
export const expired = (state: State, deliveryId: string) =>
  state.now > state.deliveries.find((d) => d.id === deliveryId)!.deadline;
export const staff = (id: string) => person(id).role !== "student";
export function can(state: State, id: string, group: Group) {
  const p = person(id);
  return (
    p.role === "doctor" ||
    (p.role === "ta" && state.taGroups.includes(group)) ||
    (id === state.delegate &&
      group !== "review" &&
      state.studentGroups.includes(group))
  );
}
export const canReview = (state: State, id: string, task: Task) =>
  staff(id) && task.reviewer === id && can(state, id, "review");
export function canEditTask(state: State, id: string, task: Task): boolean {
  if (!can(state, id, "tasks")) return false;
  const creator = people.find((p) => p.id === task.createdBy);
  if (!creator) return false;
  const actor = person(id);
  if (actor.role === "doctor")
    return creator.role !== "doctor" || creator.id === id;
  if (actor.role === "ta")
    return creator.id === id || creator.role === "student";
  return state.delegate === id && creator.id === id;
}
export const myTasks = (state: State, id: string) =>
  state.tasks.filter((task) =>
    person(id).role === "student"
      ? task.assignees.includes(id)
      : task.reviewer === id,
  );
export const isDeliveryOpen = (state: State, deliveryId: string) =>
  state.deliveries.some(
    (d) => d.id === deliveryId && (d.state === "active" || d.state === "open"),
  );
export const canReopenDelivery = (
  state: State,
  id: string,
  deliveryId: string,
) =>
  staff(id) &&
  can(state, id, "deliveries") &&
  state.deliveries.some((d) => d.id === deliveryId && d.state === "closed");
export function reopenDelivery(
  state: State,
  id: string,
  deliveryId: string,
  deadline?: string,
): State {
  if (!canReopenDelivery(state, id, deliveryId))
    throw Error(
      "Only authorized supervising doctors and TAs can reopen a closed delivery.",
    );
  const delivery = state.deliveries.find((d) => d.id === deliveryId)!;
  const nextDeadline = deadline ?? delivery.deadline;
  if (
    !Number.isFinite(Date.parse(nextDeadline)) ||
    Date.parse(nextDeadline) <= Date.parse(state.now)
  )
    throw Error("Choose a future deadline before reopening this delivery.");
  // Record a missed deadline before extending it; tasks created afterwards
  // are initialized against the new submission window by saveTask.
  const next = recordExpiry(state, deliveryId);
  return {
    ...next,
    deliveries: next.deliveries.map((d) =>
      d.id === deliveryId ? { ...d, state: "open", deadline: nextDeadline } : d,
    ),
  };
}
export const canCreateTask = (state: State, id: string, deliveryId: string) =>
  can(state, id, "tasks") &&
  state.deliveries.some((d) => d.id === deliveryId && d.state !== "closed");
export function saveTask(state: State, id: string, task: Task): State {
  if (!can(state, id, "tasks")) throw Error("You cannot manage tasks.");
  const existing = state.tasks.find((t) => t.id === task.id);
  if (existing && !canEditTask(state, id, existing))
    throw Error("You do not have permission to edit this task.");
  const delivery = state.deliveries.find((d) => d.id === task.deliveryId);
  if (!delivery) throw Error("This delivery is unavailable.");
  if (!existing && delivery.state === "closed")
    throw Error("New tasks cannot be created in a closed delivery.");
  const saved = existing
    ? { ...task, createdBy: existing.createdBy }
    : {
        ...task,
        createdBy: id,
        timing: undefined,
        missedDeadline: expired(state, task.deliveryId),
      };
  return {
    ...state,
    tasks: existing
      ? state.tasks.map((t) => (t.id === task.id ? saved : t))
      : [...state.tasks, saved],
  };
}
export const hasStarted = (state: State, deliveryId: string) =>
  state.deliveries.find((d) => d.id === deliveryId)!.state !== "upcoming";
export const canUpload = (state: State, id: string, task: Task) =>
  person(id).role === "student" &&
  task.assignees.includes(id) &&
  isDeliveryOpen(state, task.deliveryId) &&
  !expired(state, task.deliveryId) &&
  (task.status === "Not submitted" || task.status === "Needs changes");
export function recordExpiry(state: State, deliveryId?: string): State {
  return {
    ...state,
    tasks: state.tasks.map((t) =>
      (!deliveryId || t.deliveryId === deliveryId) &&
      !t.timing &&
      expired(state, t.deliveryId)
        ? { ...t, missedDeadline: true }
        : t,
    ),
  };
}
export function changeDeadline(
  state: State,
  deliveryId: string,
  deadline: string,
): State {
  const next = recordExpiry(state);
  return {
    ...next,
    deliveries: next.deliveries.map((d) =>
      d.id === deliveryId ? { ...d, deadline } : d,
    ),
  };
}
export function submit(state: State, id: string, taskId: string): State {
  const t = state.tasks.find((t) => t.id === taskId)!;
  requireSubmissionAccess(state, id, t);
  if (
    t.slots.some((s) =>
      t.submissionRequirements
        ? !!requirementError(s)
        : isRequired(s) && !s.file,
    )
  )
    throw Error("Complete all required files before submitting.");
  if (!t.slots.length && !t.attachments?.length)
    throw Error("Add a file, image, video, link, or text before submitting.");
  return {
    ...state,
    tasks: state.tasks.map((task) =>
      task.id === taskId
        ? {
            ...task,
            status: "Submitted",
            timing: task.timing ?? (task.missedDeadline ? "Late" : "On time"),
            submissions: [
              ...task.submissions,
              {
                date: state.now,
                uploader: id,
                files: structuredClone(
                  task.slots.flatMap((s) => (s.file ? [s.file] : [])),
                ),
                attachments: structuredClone([
                  ...(task.attachments ?? []),
                  ...task.slots.flatMap((s): Attachment[] =>
                    s.type === "link"
                      ? [{ id: s.id, kind: "link", url: s.url!, label: s.name }]
                      : s.type === "text"
                        ? [{ id: s.id, kind: "text", text: s.text! }]
                        : [],
                  ),
                ]),
                requirements: structuredClone(task.slots),
              },
            ],
          }
        : task,
    ),
  };
}
export function review(
  state: State,
  id: string,
  taskId: string,
  status: "Approved" | "Needs changes",
  text: string,
): State {
  const task = state.tasks.find((t) => t.id === taskId)!;
  if (!canReview(state, id, task) || task.status === "Not submitted")
    throw Error(
      "Only the responsible authorized reviewer can review submitted work.",
    );
  if (status === "Needs changes" && !text.trim())
    throw Error("Add feedback so the students know what to change.");
  return {
    ...state,
    tasks: state.tasks.map((t) =>
      t.id === taskId
        ? {
            ...t,
            status,
            feedback: [
              ...t.feedback,
              {
                author: id,
                date: state.now,
                text: text.trim() || "Approved. Thank you for your work.",
                decision: status,
                submissionAttempt: task.submissions.length,
              },
            ],
          }
        : t,
    ),
    notices: [
      ...state.notices,
      {
        id: crypto.randomUUID(),
        recipients: task.assignees,
        text: task.title + ": " + status + ".",
      },
    ],
  };
}
export function validateFile(name: string, formats: string) {
  return formats
    .split(",")
    .map((f) => f.trim().toLowerCase())
    .includes(name.split(".").pop()?.toLowerCase() ?? "");
}
export function upload(
  state: State,
  id: string,
  taskId: string,
  slotId: string,
  file: FileRecord,
): State {
  const task = state.tasks.find((t) => t.id === taskId)!;
  const slot = task.slots.find((s) => s.id === slotId)!;
  requireSubmissionAccess(state, id, task);
  if (!slot)
    throw Error(
      "This submission requirement has changed. Choose the file again.",
    );
  if (!isFileRequirement(slot) || !acceptsName(slot, file.name))
    throw Error("Accepted formats: " + slot.formats);
  if (slot.type && file.validationKey !== validationKey(slot))
    throw Error("Validate this file before adding it to the submission.");
  return {
    ...state,
    tasks: state.tasks.map((t) =>
      t.id === taskId
        ? {
            ...t,
            slots: t.slots.map((s) => (s.id === slotId ? { ...s, file } : s)),
          }
        : t,
    ),
  };
}

export function updateRequirement(
  state: State,
  id: string,
  taskId: string,
  slotId: string,
  value: string,
): State {
  const task = state.tasks.find((t) => t.id === taskId)!;
  requireSubmissionAccess(state, id, task);
  const slot = task.slots.find((s) => s.id === slotId)!;
  if (slot.type !== "link" && slot.type !== "text")
    throw Error("This requirement needs a file.");
  return {
    ...state,
    tasks: state.tasks.map((t) =>
      t.id === taskId
        ? {
            ...t,
            slots: t.slots.map((s) =>
              s.id === slotId
                ? {
                    ...s,
                    ...(slot.type === "link"
                      ? { url: value }
                      : { text: value }),
                  }
                : s,
            ),
          }
        : t,
    ),
  };
}

function requireSubmissionAccess(state: State, id: string, task: Task) {
  if (!hasStarted(state, task.deliveryId))
    throw Error("This delivery has not started yet.");
  if (!isDeliveryOpen(state, task.deliveryId))
    throw Error(
      "This delivery is closed. Reopen it before editing submissions.",
    );
  if (!canUpload(state, id, task))
    throw Error("Submission editing is unavailable for this task or deadline.");
}

export function safeLink(value: string): string {
  const url = new URL(value.trim());
  if (url.protocol !== "https:" && url.protocol !== "http:")
    throw Error("Use a full http:// or https:// link.");
  return url.href;
}

export function addAttachments(
  state: State,
  id: string,
  taskId: string,
  attachments: Attachment[],
): State {
  const task = state.tasks.find((t) => t.id === taskId)!;
  requireSubmissionAccess(state, id, task);
  if (task.submissionRequirements)
    throw Error("Use the submission requirements requested for this task.");
  const validated = attachments.map((attachment) => {
    if (attachment.kind === "link") {
      try {
        return {
          ...attachment,
          url: safeLink(attachment.url),
          label: attachment.label.trim() || attachment.url.trim(),
        };
      } catch {
        throw Error("Use a full http:// or https:// link.");
      }
    }
    if (attachment.kind === "text" && !attachment.text.trim())
      throw Error("Add some text or notes first.");
    if ("file" in attachment)
      return {
        ...attachment,
        file: { ...attachment.file, uploadedBy: id, date: state.now },
      };
    return attachment;
  });
  return {
    ...state,
    tasks: state.tasks.map((t) =>
      t.id === taskId
        ? { ...t, attachments: [...(t.attachments ?? []), ...validated] }
        : t,
    ),
  };
}

export function removeAttachment(
  state: State,
  id: string,
  taskId: string,
  attachmentId: string,
): State {
  const task = state.tasks.find((t) => t.id === taskId)!;
  requireSubmissionAccess(state, id, task);
  return {
    ...state,
    tasks: state.tasks.map((t) =>
      t.id === taskId
        ? {
            ...t,
            attachments: (t.attachments ?? []).filter(
              (a) => a.id !== attachmentId,
            ),
          }
        : t,
    ),
  };
}

export function removeSlotFile(
  state: State,
  id: string,
  taskId: string,
  slotId: string,
): State {
  const task = state.tasks.find((t) => t.id === taskId)!;
  requireSubmissionAccess(state, id, task);
  return {
    ...state,
    tasks: state.tasks.map((t) =>
      t.id === taskId
        ? {
            ...t,
            slots: t.slots.map((slot) =>
              slot.id === slotId ? { ...slot, file: undefined } : slot,
            ),
          }
        : t,
    ),
  };
}
export function transition(
  state: State,
  id: string,
  deliveryId: string,
): State {
  if (!staff(id) || !can(state, id, "deliveries"))
    throw Error("An authorized supervisor must change the active stage.");
  const d = state.deliveries.find((d) => d.id === deliveryId)!;
  if (d.state === "closed")
    throw Error("Reopen this closed delivery before closing it again.");
  if (
    d.state === "upcoming" &&
    state.deliveries.some((d) => d.state === "active")
  )
    throw Error("Close the current delivery before starting another.");
  const next = recordExpiry(state);
  return {
    ...next,
    deliveries: next.deliveries.map((x) =>
      x.id === d.id
        ? {
            ...x,
            state: d.state === "upcoming" ? "active" : "closed",
            ...(d.state !== "upcoming" ? { closedAt: state.now } : {}),
          }
        : x,
    ),
  };
}
