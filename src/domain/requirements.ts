import type { Slot, State, SubmissionType, Task } from "./models";

export const submissionTypes: {
  id: SubmissionType;
  name: string;
  extensions: string[];
}[] = [
  { id: "pdf", name: "PDF Document", extensions: ["pdf"] },
  { id: "word", name: "Word Document", extensions: ["doc", "docx"] },
  { id: "excel", name: "Excel Spreadsheet", extensions: ["xls", "xlsx"] },
  {
    id: "powerpoint",
    name: "PowerPoint Presentation",
    extensions: ["ppt", "pptx"],
  },
  { id: "image", name: "Image", extensions: ["png", "jpg", "jpeg", "webp"] },
  { id: "video", name: "Video", extensions: ["mp4", "mov", "webm"] },
  { id: "audio", name: "Audio", extensions: ["mp3", "wav"] },
  { id: "archive", name: "Compressed File", extensions: ["zip", "rar", "7z"] },
  { id: "link", name: "External Link", extensions: [] },
  { id: "text", name: "Plain Text", extensions: [] },
  { id: "any-file", name: "Any File Type", extensions: [] },
];
export const definition = (type: SubmissionType) =>
  submissionTypes.find((t) => t.id === type)!;
export const typeOf = (slot: Slot): SubmissionType => slot.type ?? "any-file";
export const isFileRequirement = (slot: Slot) =>
  typeOf(slot) !== "link" && typeOf(slot) !== "text";
export const parseFormats = (formats: string) => [
  ...new Set(
    formats
      .split(",")
      .map((f) => f.trim().replace(/^\./, "").toLowerCase())
      .filter(Boolean),
  ),
];
export const extensionsFor = (slot: Slot) =>
  slot.formats.trim()
    ? parseFormats(slot.formats)
    : slot.type
      ? definition(slot.type).extensions
      : [];
export const isRequired = (slot: Slot) =>
  !isFileRequirement(slot) || slot.required !== false;
export const validationKey = (slot: Slot) =>
  JSON.stringify([slot.type ?? "legacy", extensionsFor(slot)]);
export const acceptsName = (slot: Slot, name: string) =>
  !extensionsFor(slot).length ||
  extensionsFor(slot).includes(name.split(".").pop()?.toLowerCase() ?? "");
export function requirementError(slot: Slot): string {
  if (typeOf(slot) === "link") {
    try {
      const url = new URL(slot.url?.trim() ?? "");
      if (!["http:", "https:"].includes(url.protocol) || !url.hostname)
        return "Enter a valid http:// or https:// URL.";
      return "";
    } catch {
      return "Enter a valid http:// or https:// URL.";
    }
  }
  if (typeOf(slot) === "text")
    return slot.text?.trim() ? "" : "Enter the required text.";
  if (!slot.file)
    return isRequired(slot)
      ? "Choose a file to complete this requirement."
      : "";
  if (!acceptsName(slot, slot.file.name))
    return (
      "Accepted formats: " +
      extensionsFor(slot)
        .map((x) => "." + x)
        .join(", ") +
      "."
    );
  if (slot.type && slot.file.validationKey !== validationKey(slot))
    return "Select this file again to validate its contents.";
  return "";
}
export const requirementsComplete = (task: Task) =>
  task.slots.length > 0 && task.slots.every((slot) => !requirementError(slot));

// Existing named slots and archived attempts remain intact. Convert only old
// unrestricted drafts to explicit requirements so no new options leak into UI.
export function normalizeRequirements(state: State): State {
  return {
    ...state,
    tasks: state.tasks.map((task) => {
      if (task.submissionRequirements) return task;
      if (task.slots.length) return { ...task, submissionRequirements: true };
      const slots: Slot[] = (task.attachments ?? []).map((a) =>
        a.kind === "link"
          ? {
              id: a.id,
              type: "link",
              name: "External Link",
              formats: "",
              url: a.url,
            }
          : a.kind === "text"
            ? {
                id: a.id,
                type: "text",
                name: "Plain Text",
                formats: "",
                text: a.text,
              }
            : {
                id: a.id,
                type:
                  a.kind === "image"
                    ? "image"
                    : a.kind === "video"
                      ? "video"
                      : "any-file",
                name:
                  a.kind === "image"
                    ? "Image"
                    : a.kind === "video"
                      ? "Video"
                      : "Any File Type",
                formats: "",
                file: a.file,
              },
      );
      return {
        ...task,
        submissionRequirements: true,
        attachments: [],
        slots: slots.length
          ? slots
          : [
              {
                id: task.id + "-file",
                type: "any-file",
                name: "Any File Type",
                formats: "",
              },
            ],
      };
    }),
  };
}
