import path from "path";
import fs from "fs/promises";

const STORAGE_DIR = process.env.STORAGE_DIR || "./storage";

export function getStoragePath(...segments: string[]) {
  return path.resolve(STORAGE_DIR, ...segments);
}

export async function ensureDir(dirPath: string) {
  await fs.mkdir(dirPath, { recursive: true });
}

export async function saveFile(
  buffer: Buffer,
  ...segments: string[]
): Promise<string> {
  const filePath = getStoragePath(...segments);
  await ensureDir(path.dirname(filePath));
  await fs.writeFile(filePath, buffer);
  return segments.join("/");
}

export async function fileExists(relativePath: string): Promise<boolean> {
  try {
    await fs.access(getStoragePath(relativePath));
    return true;
  } catch {
    return false;
  }
}
