import { useEffect, useState } from "react";
import {
  FileText,
  Image,
  Video,
  Link,
  AlignLeft,
  Trash2,
  ArrowUpRight,
} from "lucide-react";
import type { Attachment } from "../domain/models";
import { Dialog } from "./ui";
import { safeLink } from "../domain/rules";
type LocalFiles = Map<string, File>;

export function AttachmentList({
  attachments,
  localFiles,
  onRemove,
  editable = false,
}: {
  attachments: Attachment[];
  localFiles?: LocalFiles;
  onRemove?: (id: string) => void;
  editable?: boolean;
}) {
  const [preview, setPreview] = useState<Attachment | null>(null);
  return (
    <>
      <ul className="attachment-list">
        {attachments.map((attachment) => {
          const Icon =
            attachment.kind === "link"
              ? Link
              : attachment.kind === "text"
                ? AlignLeft
                : attachment.kind === "image"
                  ? Image
                  : attachment.kind === "video"
                    ? Video
                    : FileText;
          const title =
            attachment.kind === "link"
              ? attachment.label || attachment.url
              : attachment.kind === "text"
                ? "Text / notes"
                : attachment.file.name;
          return (
            <li key={attachment.id}>
              <Icon size={18} />
              <div className="attachment-copy">
                <strong>{title}</strong>
                <small>
                  {attachment.kind === "link"
                    ? attachment.url
                    : attachment.kind === "text"
                      ? attachment.text
                      : `${attachment.kind === "file" ? "File" : attachment.kind === "image" ? "Image" : "Video"} · ${Math.ceil(attachment.file.size / 1024)} KB`}
                </small>
              </div>
              <button
                className="text-button"
                aria-label={"Preview " + title}
                onClick={() => setPreview(attachment)}
              >
                Preview
              </button>
              {onRemove && (
                <button
                  className="icon-button"
                  disabled={!editable}
                  aria-label={"Remove " + title}
                  onClick={() => {
                    onRemove(attachment.id);
                    if (preview?.id === attachment.id) setPreview(null);
                  }}
                >
                  <Trash2 size={15} />
                </button>
              )}
            </li>
          );
        })}
      </ul>
      {preview && (
        <Dialog title="Attachment preview" onClose={() => setPreview(null)}>
          <div className="attachment-preview">
            {preview.kind === "text" ? (
              <>
                <h3>Text / notes</h3>
                <p className="preserve-lines">{preview.text}</p>
              </>
            ) : preview.kind === "link" ? (
              <>
                <h3>{preview.label || "External link"}</h3>
                <SafeExternalLink url={preview.url} />
                <p>Open this link to view the external content.</p>
              </>
            ) : (
              <>
                <h3>{preview.file.name}</h3>
                <p>{Math.ceil(preview.file.size / 1024)} KB</p>
                {localFiles?.get(preview.id) ? (
                  <LocalFilePreview file={localFiles.get(preview.id)!} />
                ) : (
                  <p>
                    File metadata only. Select the file again in an editable
                    draft to preview its contents locally.
                  </p>
                )}
              </>
            )}
            <button onClick={() => setPreview(null)}>Done</button>
          </div>
        </Dialog>
      )}
    </>
  );
}

function SafeExternalLink({ url }: { url: string }) {
  try {
    const href = safeLink(url);
    return (
      <a
        className="external-link"
        href={href}
        target="_blank"
        rel="noopener noreferrer"
      >
        {href}
        <ArrowUpRight size={14} />
      </a>
    );
  } catch {
    return <p>This saved link is invalid.</p>;
  }
}
export function LocalFilePreview({ file }: { file: File }) {
  const [url, setUrl] = useState("");
  useEffect(() => {
    const value = URL.createObjectURL(file);
    setUrl(value);
    return () => URL.revokeObjectURL(value);
  }, [file]);
  if (!url) return <p>Loading local preview…</p>;
  if (file.type.startsWith("image/"))
    return <img className="media-preview" src={url} alt={file.name} />;
  if (file.type.startsWith("video/"))
    return (
      <video className="media-preview" src={url} controls preload="metadata" />
    );
  if (file.type.startsWith("audio/"))
    return (
      <audio className="media-preview" src={url} controls preload="metadata" />
    );
  if (file.type === "application/pdf")
    return <iframe className="pdf-preview" title={file.name} src={url} />;
  return (
    <p>
      Preview: {file.name} · {Math.ceil(file.size / 1024)} KB. This file type
      has a metadata preview; its contents remain on your device.
    </p>
  );
}
