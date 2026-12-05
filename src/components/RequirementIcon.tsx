import {
  FileText,
  FileSpreadsheet,
  Presentation,
  Image,
  Video,
  Music,
  Archive,
  Link,
  AlignLeft,
  File,
} from "lucide-react";
import type { SubmissionType } from "../domain/models";
export function RequirementIcon({
  type,
  size = 18,
}: {
  type: SubmissionType;
  size?: number;
}) {
  const Icon = {
    pdf: FileText,
    word: FileText,
    excel: FileSpreadsheet,
    powerpoint: Presentation,
    image: Image,
    video: Video,
    audio: Music,
    archive: Archive,
    link: Link,
    text: AlignLeft,
    "any-file": File,
  }[type];
  return <Icon size={size} />;
}
