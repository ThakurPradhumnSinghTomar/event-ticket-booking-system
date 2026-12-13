import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

export const root = join(dirname(fileURLToPath(import.meta.url)), "..");

/** Returns a file's text, or fails the test clearly when it is missing. */
export function read(relativePath) {
  const full = join(root, relativePath);

  if (!existsSync(full)) {
    throw new Error(`${relativePath} does not exist`);
  }

  return readFileSync(full, "utf8");
}

/** The instructions of a Dockerfile or compose file without comments. */
export function withoutComments(text) {
  return text
    .split("\n")
    .filter((line) => !line.trim().startsWith("#"))
    .join("\n");
}
