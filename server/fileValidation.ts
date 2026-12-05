import { fileTypeFromBuffer } from "file-type";
import * as CFB from "cfb";
import { acceptsName, extensionsFor } from "../src/domain/requirements";
import type { Slot } from "../src/domain/models";

/** Content validation shared by the local HTTP endpoint and its regression tests.
 * Signatures identify formats, not document quality or malware safety. */
export async function validateFileContent(
  slot: Slot,
  name: string,
  bytes: Uint8Array,
) {
  if (!bytes.length)
    throw Error("The file is empty. Choose a file with content.");
  if (!acceptsName(slot, name))
    throw Error(
      "Accepted formats: " +
        extensionsFor(slot)
          .map((x) => "." + x)
          .join(", ") +
        ".",
    );
  const extension = name.split(".").pop()?.toLowerCase() ?? "";
  let detected: { ext: string; mime: string } | undefined;
  try {
    detected = await fileTypeFromBuffer(bytes);
    // Old Office formats share an OLE container. Inspect directory entries to
    // distinguish Word, Excel and PowerPoint instead of trusting their names.
    if (
      bytes
        .slice(0, 8)
        .every(
          (b, i) => b === [0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1][i],
        ) &&
      bytes.length >= 8
    ) {
      const container = CFB.read(Buffer.from(bytes), { type: "buffer" });
      if (CFB.find(container, "WordDocument"))
        detected = { ext: "doc", mime: "application/msword" };
      else if (CFB.find(container, "Workbook") || CFB.find(container, "Book"))
        detected = { ext: "xls", mime: "application/vnd.ms-excel" };
      else if (CFB.find(container, "PowerPoint Document"))
        detected = { ext: "ppt", mime: "application/vnd.ms-powerpoint" };
    }
  } catch {
    throw Error("The file could not be read. It may be damaged or incomplete.");
  }
  if (slot.type === "any-file")
    return { mime: detected?.mime ?? "application/octet-stream" };
  const knownExtension = extension === "jpeg" ? "jpg" : extension;
  if (detected?.ext !== knownExtension) {
    // Preserve legacy named source-code requirements; these are text formats
    // that cannot be identified through binary signatures.
    if (
      !slot.type &&
      ["sql", "dbml", "txt", "csv"].includes(extension) &&
      !detected &&
      !bytes.includes(0)
    )
      return { mime: "text/plain" };
    throw Error(
      "File content does not match the ." +
        extension +
        " format. Choose the original, correctly formatted file.",
    );
  }
  return { mime: detected.mime };
}
