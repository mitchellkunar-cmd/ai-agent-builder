import { NextRequest, NextResponse } from "next/server";
import fs from "fs";
import path from "path";

let _index: Record<string, { description: string; group: string; subgroup: string; fieldCount: number; fields: string[]; children: { name: string; fieldCount: number }[]; actions: string[] }> | null = null;

function getIndex() {
  if (_index) return _index;
  try {
    const filePath = path.join(process.cwd(), "src", "lib", "knowledge", "field-index.json");
    _index = JSON.parse(fs.readFileSync(filePath, "utf8"));
    return _index!;
  } catch {
    return {};
  }
}

export async function GET(request: NextRequest) {
  const q = request.nextUrl.searchParams.get("q")?.toLowerCase() || "";
  const resource = request.nextUrl.searchParams.get("resource");
  const index = getIndex();

  // Exact resource lookup
  if (resource) {
    if (index[resource]) {
      // Load full field data with types
      try {
        const filePath = path.join(process.cwd(), "src", "lib", "knowledge", "..", "..", "..", "..", "oracle-aias-workflow-training", "describe-catalog", "fields", `${resource}.json`);
        const full = JSON.parse(fs.readFileSync(filePath, "utf8"));
        return NextResponse.json(full);
      } catch {
        return NextResponse.json(index[resource]);
      }
    }
    return NextResponse.json({ error: "Resource not found" }, { status: 404 });
  }

  // Search
  const results = Object.entries(index)
    .filter(([name, data]) =>
      name.toLowerCase().includes(q) ||
      (data.description && data.description.toLowerCase().includes(q))
    )
    .slice(0, 50)
    .map(([name, data]) => ({
      name,
      description: data.description,
      fieldCount: data.fieldCount,
      childCount: data.children?.length || 0,
    }));

  return NextResponse.json({ count: results.length, results });
}
