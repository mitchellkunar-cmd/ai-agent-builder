import { getRedisClient } from "./redis";

export interface Session {
  id: string;
  name: string;
  createdBy: string;
  createdAt: number;
  buildCount: number;
}

export interface BuildRecord {
  id: string;
  sessionId: string;
  workflowCode: string;
  workflowName: string;
  description: string;
  nodeCount: number;
  boCount: number;
  json: string;
  createdAt: number;
}

const getClient = getRedisClient;

// Sessions
export async function createSession(name: string, createdBy: string): Promise<Session> {
  const client = await getClient();
  try {
    const id = `sess_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const session: Session = { id, name, createdBy, createdAt: Date.now(), buildCount: 0 };
    await client.set(`session:${id}`, JSON.stringify(session));
    await client.zAdd("sessions", { score: Date.now(), value: id });
    return session;
  } finally {
    await client.quit();
  }
}

export async function getAllSessions(): Promise<Session[]> {
  const client = await getClient();
  try {
    const ids = await client.zRange("sessions", 0, -1, { REV: true });
    if (!ids.length) return [];
    const sessions: Session[] = [];
    for (const id of ids) {
      const raw = await client.get(`session:${id}`);
      if (raw) sessions.push(JSON.parse(raw));
    }
    return sessions;
  } finally {
    await client.quit();
  }
}

export async function deleteSession(id: string): Promise<void> {
  const client = await getClient();
  try {
    const buildIds = await client.zRange(`session:${id}:builds`, 0, -1);
    for (const bid of buildIds) {
      await client.del(`build:${bid}`);
    }
    await client.del(`session:${id}:builds`);
    await client.del(`session:${id}`);
    await client.zRem("sessions", id);
  } finally {
    await client.quit();
  }
}

// Builds
export async function saveBuild(sessionId: string, json: string): Promise<BuildRecord | null> {
  const client = await getClient();
  try {
    const parsed = JSON.parse(json);
    const id = `build_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const record: BuildRecord = {
      id,
      sessionId,
      workflowCode: parsed.WorkflowCode || "UNKNOWN",
      workflowName: parsed.Name || "Unnamed Workflow",
      description: parsed.Description || "",
      nodeCount: parsed.Specification?.dataPipeline?.pipelineNodes?.length || 0,
      boCount: parsed.dependencies?.boFunctionNodes?.length || 0,
      json,
      createdAt: Date.now(),
    };
    await client.set(`build:${id}`, JSON.stringify(record));
    await client.zAdd(`session:${sessionId}:builds`, { score: Date.now(), value: id });
    // Increment build count
    const sessRaw = await client.get(`session:${sessionId}`);
    if (sessRaw) {
      const sess = JSON.parse(sessRaw);
      sess.buildCount = (sess.buildCount || 0) + 1;
      await client.set(`session:${sessionId}`, JSON.stringify(sess));
    }
    return record;
  } catch {
    return null;
  } finally {
    await client.quit();
  }
}

export async function getSessionBuilds(sessionId: string): Promise<BuildRecord[]> {
  const client = await getClient();
  try {
    const ids = await client.zRange(`session:${sessionId}:builds`, 0, -1, { REV: true });
    if (!ids.length) return [];
    const builds: BuildRecord[] = [];
    for (const id of ids) {
      const raw = await client.get(`build:${id}`);
      if (raw) builds.push(JSON.parse(raw));
    }
    return builds;
  } finally {
    await client.quit();
  }
}

export async function deleteBuild(sessionId: string, buildId: string): Promise<void> {
  const client = await getClient();
  try {
    await client.del(`build:${buildId}`);
    await client.zRem(`session:${sessionId}:builds`, buildId);
    const sessRaw = await client.get(`session:${sessionId}`);
    if (sessRaw) {
      const sess = JSON.parse(sessRaw);
      sess.buildCount = Math.max((sess.buildCount || 0) - 1, 0);
      await client.set(`session:${sessionId}`, JSON.stringify(sess));
    }
  } finally {
    await client.quit();
  }
}
