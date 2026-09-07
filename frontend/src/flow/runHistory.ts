import type { RunLog } from "./runFlow";

export interface RunRecord {
  id: string;
  workflowId: string | null;
  timestamp: number;
  durationMs: number;
  status: "success" | "error";
  stepCount: number;
  initialState: Record<string, unknown>;
  finalState?: Record<string, unknown>;
  logs: RunLog[];
}

const STORAGE_KEY_PREFIX = "agent_flow.run_history.v1";

export function getRunHistoryKey(workflowId: string | null): string {
  const safeId = workflowId && workflowId.trim() ? workflowId.trim() : "default";
  return `${STORAGE_KEY_PREFIX}.${safeId}`;
}

export function loadRunHistory(workflowId: string | null): RunRecord[] {
  try {
    const key = getRunHistoryKey(workflowId);
    const raw = localStorage.getItem(key);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed;
      }
    }
  } catch (e) {
    console.error("Failed to load run history:", e);
  }
  return [];
}

export function saveRunHistory(workflowId: string | null, history: RunRecord[]): void {
  try {
    const key = getRunHistoryKey(workflowId);
    // Limit stored history to last 30 runs per workflow to prevent excessive localStorage usage
    const truncated = history.slice(0, 30);
    localStorage.setItem(key, JSON.stringify(truncated));
  } catch (e) {
    console.error("Failed to save run history:", e);
  }
}

export function addRunRecord(
  workflowId: string | null,
  recordData: Omit<RunRecord, "id" | "timestamp" | "workflowId">
): RunRecord {
  const newRecord: RunRecord = {
    ...recordData,
    workflowId,
    id: cryptoId(),
    timestamp: Date.now(),
  };

  const existing = loadRunHistory(workflowId);
  const updated = [newRecord, ...existing];
  saveRunHistory(workflowId, updated);
  return newRecord;
}

export function deleteRunRecord(workflowId: string | null, runId: string): void {
  const existing = loadRunHistory(workflowId);
  const updated = existing.filter((r) => r.id !== runId);
  saveRunHistory(workflowId, updated);
}

export function clearRunHistory(workflowId: string | null): void {
  try {
    const key = getRunHistoryKey(workflowId);
    localStorage.removeItem(key);
  } catch (e) {
    console.error("Failed to clear run history:", e);
  }
}

function cryptoId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return "run_" + Math.random().toString(36).slice(2, 11);
}
