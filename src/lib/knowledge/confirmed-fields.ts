import fs from "fs";
import path from "path";

let _cachedFields: string | null = null;

export function getConfirmedFields(): string {
  if (_cachedFields) return _cachedFields;
  try {
    const filePath = path.join(process.cwd(), "src", "lib", "knowledge", "confirmed-fields.txt");
    _cachedFields = fs.readFileSync(filePath, "utf8");
    return _cachedFields;
  } catch {
    return "";
  }
}
