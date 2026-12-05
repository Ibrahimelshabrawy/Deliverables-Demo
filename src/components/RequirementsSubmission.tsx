import { useEffect, useRef, useState } from "react";
import { Check, Upload, Trash2, AlertCircle } from "lucide-react";
import type { FileRecord, Slot } from "../domain/models";
import {
  acceptsName,
  extensionsFor,
  isFileRequirement,
  requirementError,
  typeOf,
  validationKey,
  isRequired,
} from "../domain/requirements";
import { RequirementIcon } from "./RequirementIcon";
import { Dialog } from "./ui";
import { LocalFilePreview } from "./SubmissionAttachments";

type Progress = {
  phase: "uploading" | "validating" | "ready" | "error";
  percent: number;
  error?: string;
};
export function RequirementsSubmission({
  slots,
  editable,
  showControls,
  onFile,
  onRemove,
  onValue,
  onBlockedChange,
}: {
  slots: Slot[];
  editable: boolean;
  showControls: boolean;
  onFile: (id: string, file: FileRecord) => boolean;
  onRemove: (id: string) => void;
  onValue: (id: string, value: string) => void;
  onBlockedChange: (blocked: boolean) => void;
}) {
  const [requests, setRequests] = useState<Record<string, Progress>>({});
  const [preview, setPreview] = useState<Slot | null>(null);
  const files = useRef(new Map<string, File>());
  const controllers = useRef(new Map<string, AbortController>());
  const [touched, setTouched] = useState<string[]>([]);
  const blocked = Object.values(requests).some(
    (r) =>
      r.phase === "uploading" ||
      r.phase === "validating" ||
      r.phase === "error",
  );
  useEffect(() => {
    onBlockedChange(blocked);
    return () => onBlockedChange(false);
  }, [blocked, onBlockedChange]);
  useEffect(() => {
    const pending = controllers.current;
    return () => {
      pending.forEach((c) => c.abort());
    };
  }, []);
  const update = (id: string, state: Progress) =>
    setRequests((prev) => ({ ...prev, [id]: state }));
  async function choose(slot: Slot, file?: File) {
    if (!file || !editable) return;
    controllers.current.get(slot.id)?.abort();
    const controller = new AbortController();
    controllers.current.set(slot.id, controller);
    if (!acceptsName(slot, file.name)) {
      update(slot.id, {
        phase: "error",
        percent: 0,
        error:
          "Accepted formats: " +
          extensionsFor(slot)
            .map((x) => "." + x)
            .join(", ") +
          ".",
      });
      return;
    }
    update(slot.id, { phase: "uploading", percent: 0 });
    try {
      const result = await validateFile(
        file,
        slot,
        controller.signal,
        (progress) => update(slot.id, progress),
      );
      if (controller.signal.aborted) return;
      files.current.set(slot.id, file);
      if (
        onFile(slot.id, {
          name: file.name,
          size: file.size,
          mime: file.type,
          uploadedBy: "",
          date: "",
          validationKey: validationKey(slot),
          detectedMime: result.mime,
        })
      )
        update(slot.id, { phase: "ready", percent: 100 });
      else
        update(slot.id, {
          phase: "error",
          percent: 0,
          error:
            "The task is locked. Check the delivery start, deadline, and review status.",
        });
    } catch (error) {
      if (!controller.signal.aborted)
        update(slot.id, {
          phase: "error",
          percent: 0,
          error: (error as Error).message,
        });
    }
  }
  return (
    <section
      className="requirements-workspace"
      aria-label="Submission requirements"
    >
      <div className="section-heading">
        <h3>Submission requirements</h3>
        <span className="muted">
          {slots.some(isRequired)
            ? `${slots.filter((s) => isRequired(s) && !requirementError(s)).length} of ${slots.filter(isRequired).length} required complete`
            : "Optional files only"}
        </span>
      </div>
      <p className="attachment-help">
        Complete the required items, then submit everything together. Optional
        files can be left empty.
      </p>
      <div className="requirement-cards">
        {slots.map((slot) => {
          const fileBased = isFileRequirement(slot);
          const progress = requests[slot.id];
          const busy =
            progress?.phase === "uploading" || progress?.phase === "validating";
          const error =
            progress?.error ??
            (touched.includes(slot.id) ? requirementError(slot) : "");
          const complete =
            !requirementError(slot) &&
            !error &&
            !busy &&
            (!fileBased || !!slot.file);
          return (
            <section
              className={"requirement-card " + (complete ? "complete" : "")}
              key={slot.id}
              aria-label={slot.name}
            >
              <div className="requirement-card-heading">
                <RequirementIcon type={typeOf(slot)} />
                <div>
                  <h4>{slot.name}</h4>
                  <small>
                    {isRequired(slot) ? "Required" : "Optional"} ·{" "}
                    {fileBased
                      ? extensionsFor(slot).length
                        ? extensionsFor(slot)
                            .map((x) => "." + x)
                            .join(", ")
                        : "All file formats"
                      : typeOf(slot) === "link"
                        ? "A full http:// or https:// URL"
                        : "Write your response below"}
                  </small>
                </div>
                <span
                  className={
                    "requirement-state " +
                    (complete ? "ready" : error ? "failed" : "")
                  }
                >
                  {complete ? (
                    <>
                      <Check size={13} />
                      Complete
                    </>
                  ) : error ? (
                    <>
                      <AlertCircle size={13} />
                      Needs attention
                    </>
                  ) : isRequired(slot) ? (
                    "Required"
                  ) : (
                    "Optional"
                  )}
                </span>
              </div>
              {fileBased ? (
                <>
                  {slot.file && (
                    <div className="required-file-info">
                      <RequirementIcon type={typeOf(slot)} size={20} />
                      <div>
                        <strong>{slot.file.name}</strong>
                        <small>
                          {Math.ceil(slot.file.size / 1024)} KB ·{" "}
                          {slot.file.detectedMime ?? "Saved file"}
                        </small>
                      </div>
                      <button
                        className="text-button"
                        aria-label={"Preview " + slot.name}
                        onClick={() => setPreview(slot)}
                      >
                        Preview
                      </button>
                    </div>
                  )}
                  {showControls && (
                    <div className="requirement-actions">
                      <label
                        className={
                          "attachment-picker " +
                          (!editable || busy ? "disabled" : "")
                        }
                      >
                        <Upload size={14} />
                        {slot.file ? "Replace" : "Upload"}
                        <input
                          type="file"
                          aria-label={"Upload " + slot.name}
                          aria-invalid={!!error}
                          aria-describedby={
                            error ? slot.id + "-error" : undefined
                          }
                          accept={
                            extensionsFor(slot)
                              .map((x) => "." + x)
                              .join(",") || undefined
                          }
                          disabled={!editable || busy}
                          onChange={(e) => {
                            void choose(slot, e.target.files?.[0]);
                            e.target.value = "";
                          }}
                        />
                      </label>
                      {(slot.file || error) && (
                        <button
                          disabled={!editable || busy}
                          className="text-button"
                          aria-label={"Remove " + slot.name}
                          onClick={() => {
                            onRemove(slot.id);
                            files.current.delete(slot.id);
                            setRequests((prev) => {
                              const next = { ...prev };
                              delete next[slot.id];
                              return next;
                            });
                          }}
                        >
                          <Trash2 size={14} />
                          Remove
                        </button>
                      )}
                      {slot.file && error && (
                        <button
                          className="text-button"
                          disabled={!editable || busy}
                          onClick={() =>
                            update(slot.id, { phase: "ready", percent: 100 })
                          }
                        >
                          Keep current file
                        </button>
                      )}
                    </div>
                  )}
                  {busy && (
                    <div className="file-progress" role="status">
                      <progress
                        max={100}
                        value={progress.percent}
                        aria-label={"Upload progress for " + slot.name}
                      />
                      <span>
                        {progress.phase === "validating"
                          ? "Checking file format…"
                          : `Sending for validation · ${progress.percent}%`}
                      </span>
                    </div>
                  )}
                  {progress?.phase === "ready" && !error && (
                    <p className="file-success" role="status">
                      <Check size={12} />
                      File checked and ready
                    </p>
                  )}
                </>
              ) : typeOf(slot) === "link" ? (
                <label className="requirement-input">
                  <span className="sr-only">{slot.name} URL</span>
                  <input
                    type="url"
                    value={slot.url ?? ""}
                    placeholder="https://github.com/your-team/project"
                    disabled={!editable}
                    aria-invalid={!!error}
                    aria-describedby={error ? slot.id + "-error" : undefined}
                    onChange={(e) => {
                      setTouched((prev) => [...new Set([...prev, slot.id])]);
                      onValue(slot.id, e.target.value);
                    }}
                    onBlur={() =>
                      setTouched((prev) => [...new Set([...prev, slot.id])])
                    }
                  />
                  {slot.url && !requirementError(slot) && (
                    <a
                      href={slot.url}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Open link ↗
                    </a>
                  )}
                </label>
              ) : (
                <label className="requirement-input">
                  <span className="sr-only">{slot.name} response</span>
                  <textarea
                    value={slot.text ?? ""}
                    placeholder="Write your response or notes…"
                    rows={4}
                    disabled={!editable}
                    aria-invalid={!!error}
                    aria-describedby={error ? slot.id + "-error" : undefined}
                    onChange={(e) => {
                      setTouched((prev) => [...new Set([...prev, slot.id])]);
                      onValue(slot.id, e.target.value);
                    }}
                    onBlur={() =>
                      setTouched((prev) => [...new Set([...prev, slot.id])])
                    }
                  />
                </label>
              )}
              {error && (
                <p
                  className="requirement-error"
                  role="alert"
                  id={slot.id + "-error"}
                >
                  {error}
                </p>
              )}
            </section>
          );
        })}
      </div>
      <p className="attachment-help">
        Files are sent to the local app for format validation and are not
        stored. Preview is available while this task stays open.
      </p>
      {preview && (
        <Dialog title="File preview" onClose={() => setPreview(null)}>
          <div className="attachment-preview">
            <h3>{preview.file?.name}</h3>
            {files.current.get(preview.id) ? (
              <LocalFilePreview file={files.current.get(preview.id)!} />
            ) : (
              <p>
                Saved file metadata ·{" "}
                {Math.ceil((preview.file?.size ?? 0) / 1024)} KB. The original
                file contents are not retained in this demo.
              </p>
            )}
            <button onClick={() => setPreview(null)}>Done</button>
          </div>
        </Dialog>
      )}
    </section>
  );
}

function validateFile(
  file: File,
  slot: Slot,
  signal: AbortSignal,
  onProgress: (progress: Progress) => void,
): Promise<{ mime: string }> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    const query = new URLSearchParams({
      type:
        slot.type === "any-file" && extensionsFor(slot).length
          ? "legacy"
          : (slot.type ?? "legacy"),
      formats: slot.formats,
      name: file.name,
    });
    xhr.open("POST", "/api/validate-file?" + query);
    xhr.setRequestHeader("Content-Type", "application/octet-stream");
    const abort = () => xhr.abort();
    signal.addEventListener("abort", abort, { once: true });
    xhr.upload.onprogress = (e) =>
      onProgress({
        phase: "uploading",
        percent: e.lengthComputable
          ? Math.round((e.loaded / e.total) * 100)
          : 0,
      });
    xhr.upload.onload = () => onProgress({ phase: "validating", percent: 100 });
    xhr.onload = () => {
      try {
        const result = JSON.parse(xhr.responseText);
        if (
          xhr.status >= 200 &&
          xhr.status < 300 &&
          typeof result.mime === "string"
        )
          resolve(result);
        else
          reject(Error(result.error ?? "File validation failed. Try again."));
      } catch {
        reject(
          Error("The validation service is unavailable. Please try again."),
        );
      }
    };
    xhr.onerror = () =>
      reject(
        Error("Could not reach the validation service. Please try again."),
      );
    xhr.onabort = () => reject(Error("File validation cancelled."));
    xhr.onloadend = () => signal.removeEventListener("abort", abort);
    xhr.send(file);
  });
}
