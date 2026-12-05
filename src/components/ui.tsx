import { useEffect, useRef, type ReactNode } from "react";
import { X, Check, Circle, Clock3, RotateCcw } from "lucide-react";
import type { Status } from "../domain/models";
export function StatusLabel({ status }: { status: Status }) {
  const Icon =
    status === "Approved"
      ? Check
      : status === "Submitted"
        ? Clock3
        : status === "Needs changes"
          ? RotateCcw
          : Circle;
  return (
    <span className={"status " + status.toLowerCase().replaceAll(" ", "-")}>
      <Icon size={13} />
      {status === "Submitted" ? "Under review" : status}
    </span>
  );
}
export function Dialog({
  title,
  children,
  onClose,
}: {
  title: string;
  children: ReactNode;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current!;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog
      ref={ref}
      onCancel={onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="dialog-head">
        <h2>{title}</h2>
        <button
          className="icon-button"
          aria-label="Close dialog"
          onClick={onClose}
        >
          <X size={19} />
        </button>
      </div>
      {children}
    </dialog>
  );
}
export function Empty({ children }: { children: ReactNode }) {
  return <div className="empty">{children}</div>;
}
export const date = (s: string) =>
  new Date(s).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
