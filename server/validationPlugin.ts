import type { Plugin } from "vite";
import type { IncomingMessage, ServerResponse } from "node:http";
import { validateFileContent } from "./fileValidation";
import { submissionTypes } from "../src/domain/requirements";
import type { Slot } from "../src/domain/models";

async function validate(request: IncomingMessage, response: ServerResponse) {
  response.setHeader("Content-Type", "application/json");
  response.setHeader("Cache-Control", "no-store");
  if (request.method !== "POST") {
    response.statusCode = 405;
    response.setHeader("Allow", "POST");
    response.end(JSON.stringify({ error: "Use POST to validate a file." }));
    return;
  }
  try {
    const url = new URL(request.url ?? "", "http://localhost");
    const type = url.searchParams.get("type");
    if (type !== "legacy" && !submissionTypes.some((t) => t.id === type))
      throw Error("Unknown submission requirement.");
    const slot: Slot = {
      id: "validation",
      name: "File",
      type: type === "legacy" ? undefined : (type as Slot["type"]),
      formats: url.searchParams.get("formats") ?? "",
    };
    if (slot.type === "link" || slot.type === "text")
      throw Error("This requirement does not accept files.");
    const chunks: Buffer[] = [];
    for await (const chunk of request) chunks.push(Buffer.from(chunk));
    const result = await validateFileContent(
      slot,
      url.searchParams.get("name") ?? "",
      Buffer.concat(chunks),
    );
    response.end(JSON.stringify(result));
  } catch (error) {
    response.statusCode = 422;
    response.end(
      JSON.stringify({
        error:
          error instanceof Error ? error.message : "File validation failed.",
      }),
    );
  }
}
export function validationPlugin(): Plugin {
  const middleware = (request: IncomingMessage, response: ServerResponse) => {
    void validate(request, response);
  };
  return {
    name: "grouve-file-validation",
    configureServer(server) {
      server.middlewares.use("/api/validate-file", middleware);
    },
    configurePreviewServer(server) {
      server.middlewares.use("/api/validate-file", middleware);
    },
  };
}
