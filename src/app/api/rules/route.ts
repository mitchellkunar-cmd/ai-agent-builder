import { NextResponse } from "next/server";
import { getRedisClient as getClient } from "@/lib/redis";

export interface LearnedRule {
  id: string;
  category: string;
  rule: string;
  context: string;
  createdAt: number;
}

export async function GET() {
  const client = await getClient();
  try {
    const ids = await client.zRange("learned-rules", 0, -1, { REV: true });
    if (!ids.length) return NextResponse.json([]);
    const rules: LearnedRule[] = [];
    for (const id of ids) {
      const raw = await client.get(`rule:${id}`);
      if (raw) rules.push(JSON.parse(raw));
    }
    return NextResponse.json(rules);
  } finally {
    await client.quit();
  }
}

export async function POST(request: Request) {
  const { category, rule, context } = await request.json();
  if (!rule?.trim()) {
    return NextResponse.json({ error: "Rule is required" }, { status: 400 });
  }
  const client = await getClient();
  try {
    const id = `rule_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const record: LearnedRule = {
      id,
      category: category || "general",
      rule: rule.trim(),
      context: context || "",
      createdAt: Date.now(),
    };
    await client.set(`rule:${id}`, JSON.stringify(record));
    await client.zAdd("learned-rules", { score: Date.now(), value: id });
    return NextResponse.json(record);
  } finally {
    await client.quit();
  }
}

export async function DELETE(request: Request) {
  const { id } = await request.json();
  const client = await getClient();
  try {
    await client.del(`rule:${id}`);
    await client.zRem("learned-rules", id);
    return NextResponse.json({ ok: true });
  } finally {
    await client.quit();
  }
}
