export type Status =
  "Not submitted" | "Submitted" | "Approved" | "Needs changes";
export type Group = "deliveries" | "tasks" | "review";
export interface Person {
  id: string;
  name: string;
  role: "doctor" | "ta" | "student";
  initials: string;
}
export interface FileRecord {
  name: string;
  size: number;
  uploadedBy: string;
  date: string;
  mime?: string;
  validationKey?: string;
  detectedMime?: string;
}
export type SubmissionType =
  | "pdf"
  | "word"
  | "excel"
  | "powerpoint"
  | "image"
  | "video"
  | "audio"
  | "archive"
  | "link"
  | "text"
  | "any-file";
export type Attachment =
  | { id: string; kind: "file" | "image" | "video"; file: FileRecord }
  | { id: string; kind: "link"; url: string; label: string }
  | { id: string; kind: "text"; text: string };
export interface Slot {
  id: string;
  name: string;
  formats: string;
  file?: FileRecord;
  type?: SubmissionType;
  url?: string;
  text?: string;
  required?: boolean;
}
export interface Submission {
  date: string;
  uploader: string;
  files: FileRecord[];
  attachments?: Attachment[];
  requirements?: Slot[];
}
export interface Feedback {
  author: string;
  date: string;
  text: string;
  // Optional only for older saved demo feedback whose decision was not recorded.
  decision?: "Approved" | "Needs changes";
  submissionAttempt?: number;
}
export interface Task {
  id: string;
  createdBy?: string;
  deliveryId: string;
  title: string;
  instructions: string;
  assignees: string[];
  reviewer: string;
  status: Status;
  slots: Slot[];
  submissions: Submission[];
  feedback: Feedback[];
  attachments?: Attachment[];
  timing?: "On time" | "Late";
  missedDeadline: boolean;
  submissionRequirements?: boolean;
}
export interface Delivery {
  id: string;
  teamName?: string;
  name: string;
  description: string;
  deadline: string;
  state: "closed" | "active" | "upcoming" | "open";
  closedAt?: string;
}
export interface Report {
  id: string;
  student: string;
  author: string;
  date: string;
  title: string;
  body: string;
}
export interface Notice {
  id: string;
  recipients: string[];
  text: string;
}
export interface State {
  now: string;
  deliveries: Delivery[];
  tasks: Task[];
  manager: string;
  delegate: string;
  studentGroups: Group[];
  taGroups: Group[];
  reports: Report[];
  notices: Notice[];
}
