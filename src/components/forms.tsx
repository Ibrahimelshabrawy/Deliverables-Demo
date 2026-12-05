import { useState } from "react";
import { Check, ChevronDown, Plus, X } from "lucide-react";
import {
  submissionTypes,
  typeOf,
  definition,
  isFileRequirement,
} from "../domain/requirements";
import { RequirementIcon } from "./RequirementIcon";
import { people } from "../data/seed";
import type {
  State,
  Task,
  Group,
  SubmissionType,
  Slot,
} from "../domain/models";

export function PermissionChecks({
  groups,
  onChange,
  student = false,
}: {
  groups: Group[];
  onChange: (groups: Group[]) => void;
  student?: boolean;
}) {
  return (
    <div className="permission-checks">
      {(
        ["deliveries", "tasks", ...(!student ? ["review"] : [])] as Group[]
      ).map((g) => (
        <label key={g}>
          <input
            type="checkbox"
            checked={groups.includes(g)}
            onChange={(e) =>
              onChange(
                e.target.checked
                  ? [...groups, g]
                  : groups.filter((x) => x !== g),
              )
            }
          />
          <span>
            <strong>Manage {g === "review" ? "reviews" : g}</strong>
            <small>
              {g === "deliveries"
                ? student
                  ? "Prepare delivery plans; no deadline or stage controls."
                  : "Prepare deliveries, edit deadlines and control stages."
                : g === "tasks"
                  ? "Create tasks, assign students and configure files."
                  : "Review assigned work and request corrections."}
            </small>
          </span>
        </label>
      ))}
    </div>
  );
}
export function TaskFields({ task, state }: { task?: Task; state: State }) {
  const makeRequirement = (type: SubmissionType): Slot => ({
    id: crypto.randomUUID(),
    type,
    name: definition(type).name,
    formats: definition(type).extensions.join(", "),
    required: true,
  });
  const [requirements, setRequirements] = useState<Slot[]>(
    task?.slots.length ? structuredClone(task.slots) : [makeRequirement("pdf")],
  );
  const selected = [...new Set(requirements.map(typeOf))];
  const edit = (id: string, change: Partial<Slot>) =>
    setRequirements((previous) =>
      previous.map((slot) => (slot.id === id ? { ...slot, ...change } : slot)),
    );
  return (
    <>
      <label>
        Task name
        <input name="title" required defaultValue={task?.title} />
      </label>
      <label>
        Instructions
        <textarea
          name="instructions"
          required
          defaultValue={task?.instructions}
        />
      </label>
      <fieldset>
        <legend>Assigned students</legend>
        <div className="assignee-options">
          {people
            .filter((p) => p.role === "student")
            .map((p) => (
              <label key={p.id}>
                <input
                  type="checkbox"
                  name="assignees"
                  value={p.id}
                  defaultChecked={task?.assignees.includes(p.id)}
                />
                {p.name}
              </label>
            ))}
        </div>
      </fieldset>
      <label>
        Responsible reviewer
        <select name="reviewer" defaultValue={task?.reviewer ?? "doctor"}>
          {people
            .filter(
              (p) =>
                p.role === "doctor" ||
                (p.role === "ta" && state.taGroups.includes("review")),
            )
            .map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
        </select>
      </label>
      <fieldset className="requirements-selector">
        <legend>Submission Requirements</legend>
        <p className="attachment-help">
          Choose submission types, then configure each file below. Links and
          text remain required.
        </p>
        <div className="selected-requirements">
          {selected.map((id) => (
            <span key={id}>
              <RequirementIcon type={id} size={14} />
              {submissionTypes.find((t) => t.id === id)!.name}
            </span>
          ))}
        </div>
        <details className="requirements-menu">
          <summary>
            Choose submission types{" "}
            <span>
              {selected.length} selected <ChevronDown size={14} />
            </span>
          </summary>
          <div className="requirements-options">
            {submissionTypes.map((type) => (
              <label
                key={type.id}
                className={selected.includes(type.id) ? "checked" : ""}
              >
                <input
                  type="checkbox"
                  value={type.id}
                  checked={selected.includes(type.id)}
                  onChange={(e) =>
                    setRequirements((previous) =>
                      e.target.checked
                        ? [...previous, makeRequirement(type.id)]
                        : previous.filter((slot) => typeOf(slot) !== type.id),
                    )
                  }
                />
                <RequirementIcon type={type.id} size={17} />
                <span>
                  <strong>{type.name}</strong>
                  {type.extensions.length > 0 && (
                    <small>
                      {type.extensions.map((x) => "." + x).join(", ")}
                    </small>
                  )}
                </span>
                {selected.includes(type.id) && <Check size={13} />}
              </label>
            ))}
          </div>
        </details>
        <div className="file-requirement-editors">
          {requirements.map((slot, index) => (
            <div
              key={slot.id}
              className={
                isFileRequirement(slot)
                  ? "file-requirement-editor"
                  : "non-file-requirement"
              }
            >
              <input type="hidden" name="requirementId" value={slot.id} />
              <input
                type="hidden"
                name={"requirementKind-" + slot.id}
                value={slot.type ?? "legacy"}
              />
              {isFileRequirement(slot) ? (
                <>
                  <div className="file-editor-heading">
                    <RequirementIcon type={typeOf(slot)} size={15} />
                    <strong>{definition(typeOf(slot)).name}</strong>
                    <button
                      type="button"
                      className="text-button"
                      aria-label={
                        "Add another " + definition(typeOf(slot)).name
                      }
                      onClick={() =>
                        setRequirements((previous) => [
                          ...previous,
                          {
                            ...slot,
                            id: crypto.randomUUID(),
                            name: definition(typeOf(slot)).name,
                            file: undefined,
                          },
                        ])
                      }
                    >
                      <Plus size={13} />
                      Add another
                    </button>
                    <button
                      type="button"
                      className="icon-button"
                      aria-label={"Remove file requirement " + (index + 1)}
                      onClick={() =>
                        setRequirements((previous) =>
                          previous.filter((s) => s.id !== slot.id),
                        )
                      }
                    >
                      <X size={14} />
                    </button>
                  </div>
                  <label>
                    File label
                    <input
                      name={"requirementName-" + slot.id}
                      required
                      value={slot.name}
                      onChange={(e) => edit(slot.id, { name: e.target.value })}
                    />
                  </label>
                  <div className="file-editor-options">
                    <label>
                      Accepted formats
                      <input
                        name={"requirementFormats-" + slot.id}
                        value={slot.formats}
                        required={!!slot.type && slot.type !== "any-file"}
                        placeholder={
                          typeOf(slot) === "any-file"
                            ? "Any format, or e.g. pdf, docx"
                            : "e.g. pdf, docx"
                        }
                        onChange={(e) =>
                          edit(slot.id, { formats: e.target.value })
                        }
                      />
                    </label>
                    <label>
                      Submission requirement
                      <select
                        name={"requirementRequired-" + slot.id}
                        aria-label="Submission requirement"
                        value={
                          slot.required === false ? "optional" : "required"
                        }
                        onChange={(e) =>
                          edit(slot.id, {
                            required: e.target.value === "required",
                          })
                        }
                      >
                        <option value="required">Required</option>
                        <option value="optional">Optional</option>
                      </select>
                    </label>
                  </div>
                </>
              ) : (
                <>
                  <input
                    type="hidden"
                    name={"requirementName-" + slot.id}
                    value={slot.name}
                  />
                  <input
                    type="hidden"
                    name={"requirementFormats-" + slot.id}
                    value=""
                  />
                  <input
                    type="hidden"
                    name={"requirementRequired-" + slot.id}
                    value="required"
                  />
                </>
              )}
            </div>
          ))}
        </div>
        {!selected.length && (
          <p className="requirement-error" role="alert">
            Select at least one submission type.
          </p>
        )}
      </fieldset>
    </>
  );
}
