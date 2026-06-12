import path from "node:path";

export const SAFE_TOP_FILES = new Set([
  "curriculum.md",
  "sources.md",
  "journal.md",
  "models.md",
  "frontier.md",
  "weak-spots.md",
  "schedule.json",
  "models-graph.json",
  "course.json",
  "progress.json",
]);

export function isSafeRelative(rel: string): boolean {
  if (!rel || typeof rel !== "string") return false;
  const normalized = path.posix.normalize(rel.replace(/\\/g, "/"));
  if (normalized.startsWith("..") || normalized.includes("/..")) return false;
  if (path.isAbsolute(normalized)) return false;
  if (SAFE_TOP_FILES.has(normalized)) return true;
  return (
    normalized.startsWith("lessons/") ||
    normalized.startsWith("exercises/") ||
    normalized.startsWith("projects/") ||
    normalized.startsWith("reviews/")
  );
}

export function isSafeRelativeDir(rel: string): boolean {
  if (rel === "") return true;
  if (!rel || typeof rel !== "string") return false;
  const normalized = path.posix.normalize(rel.replace(/\\/g, "/"));
  if (normalized.startsWith("..") || normalized.includes("/..")) return false;
  if (path.isAbsolute(normalized)) return false;
  const top = normalized.split("/")[0];
  return ["lessons", "exercises", "projects", "reviews"].includes(top);
}
