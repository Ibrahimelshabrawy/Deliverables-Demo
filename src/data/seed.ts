import type { Person, State, Task } from "../domain/models";
export const people: Person[] = [
  { id: "doctor", name: "Dr. Mohamed Hassan", initials: "MH", role: "doctor" },
  { id: "doctor2", name: "Dr. Sara Adel", initials: "SA", role: "doctor" },
  { id: "ta", name: "Mostafa Ibrahim", initials: "MI", role: "ta" },
  { id: "ahmed", name: "Ahmed Mohamed", initials: "AM", role: "student" },
  { id: "omar", name: "Omar Khaled", initials: "OK", role: "student" },
  { id: "mariam", name: "Mariam Ali", initials: "MA", role: "student" },
  { id: "ali", name: "Ali Youssef", initials: "AY", role: "student" },
];
export const leader = "ahmed";
export const person = (id: string) => people.find((p) => p.id === id)!;
function task(
  id: string,
  deliveryId: string,
  title: string,
  assignees: string[],
  status: Task["status"],
  reviewer = "doctor",
): Task {
  const submitted = status !== "Not submitted";
  const uploader = assignees.at(-1)!;
  const submittedAt =
    deliveryId === "d1"
      ? id === "proposal"
        ? "2026-12-03T10:00"
        : "2026-12-01T10:00"
      : "2026-12-03T10:00";
  const file = (name: string) => ({
    name,
    size: 245760,
    uploadedBy: uploader,
    date: submittedAt,
  });
  const slots = [
    {
      id: id + "a",
      name: title === "Database Design" ? "ERD Diagram" : "Main document",
      formats: "PDF, PNG",
      required: true,
      file: submitted ? file(id + ".pdf") : undefined,
    },
    {
      id: id + "b",
      name:
        title === "Database Design"
          ? "Database Schema"
          : "Supporting documentation",
      formats: title === "Database Design" ? "SQL, DBML" : "PDF, DOCX",
      required: id !== "api",
      file: submitted
        ? file(id + (title === "Database Design" ? ".sql" : "-notes.pdf"))
        : undefined,
    },
  ];
  return {
    id,
    createdBy:
      id === "api"
        ? "ahmed"
        : ["database", "ui", "research"].includes(id)
          ? "ta"
          : id === "architecture"
            ? "doctor2"
            : "doctor",
    deliveryId,
    title,
    assignees,
    status,
    reviewer,
    instructions:
      "Submit the complete " +
      title.toLowerCase() +
      " and its supporting documentation. Make sure all required files are readable and reflect the latest agreed project scope.",
    slots,
    submissions: submitted
      ? [{ date: submittedAt, uploader, files: slots.map((s) => s.file!) }]
      : [],
    feedback:
      status === "Needs changes"
        ? [
            {
              author: reviewer,
              date: "2026-12-04T09:30",
              text: "Please clarify the relationships between departments and members, and include the updated diagrams in your next submission.",
              decision: "Needs changes",
              submissionAttempt: 1,
            },
          ]
        : [],
    timing: submitted ? (id === "proposal" ? "Late" : "On time") : undefined,
    missedDeadline: false,
  };
}
export const seed: State = {
  now: "2026-12-05T10:00",
  manager: "doctor",
  delegate: "ahmed",
  studentGroups: ["tasks"],
  taGroups: ["deliveries", "tasks", "review"],
  deliveries: [
    {
      id: "d1",
      name: "Project Proposal",
      description:
        "Establish the problem, scope, and direction of the project.",
      deadline: "2026-12-02T23:59",
      state: "closed",
      closedAt: "2026-12-03T15:30",
    },
    {
      id: "d2",
      name: "System Design",
      description:
        "Turn your project requirements into a clear, buildable system.",
      deadline: "2026-12-20T23:59",
      state: "active",
    },
    {
      id: "d3",
      name: "Implementation",
      description: "Build and connect the core project features.",
      deadline: "2027-01-15T23:59",
      state: "upcoming",
    },
    {
      id: "d4",
      name: "Final Project",
      description: "Prepare the final demonstration and project documentation.",
      deadline: "2027-02-10T23:59",
      state: "upcoming",
    },
  ],
  tasks: [
    task(
      "planning",
      "d1",
      "Initial planning notes",
      ["ahmed"],
      "Not submitted",
    ),
    task(
      "proposal",
      "d1",
      "Project scope & proposal",
      ["ahmed", "omar"],
      "Needs changes",
    ),
    task(
      "research",
      "d1",
      "Background research",
      ["mariam", "ali"],
      "Approved",
      "ta",
    ),
    task(
      "requirements",
      "d2",
      "Requirements Document",
      ["ahmed", "omar"],
      "Approved",
    ),
    task(
      "database",
      "d2",
      "Database Design",
      ["ahmed", "omar"],
      "Approved",
      "ta",
    ),
    task(
      "architecture",
      "d2",
      "System Architecture",
      ["ali", "ahmed"],
      "Submitted",
    ),
    task("ui", "d2", "UI Design", ["mariam", "ali"], "Needs changes", "ta"),
    task("api", "d2", "API Documentation", ["ahmed"], "Not submitted"),
  ],
  reports: [
    {
      id: "r1",
      student: "ahmed",
      author: "ta",
      date: "2026-12-03T14:00",
      title: "Weekly participation update",
      body: "Ahmed participates actively in database design discussions and follows up on team decisions. Encourage him to document the rationale behind architecture choices.",
    },
  ],
  notices: [
    {
      id: "n1",
      recipients: ["ahmed", "omar"],
      text: "Changes requested on Project scope & proposal. Check the feedback in Project Proposal.",
    },
  ],
};

// Known seed tasks have stable authors. Older custom tasks without provenance
// stay readable, but configuration edits are denied rather than guessing an owner.
export function restoreTaskCreators(state: State): State {
  return {
    ...state,
    tasks: state.tasks.map((task) =>
      task.createdBy
        ? task
        : {
            ...task,
            createdBy: seed.tasks.find((original) => original.id === task.id)
              ?.createdBy,
          },
    ),
  };
}
