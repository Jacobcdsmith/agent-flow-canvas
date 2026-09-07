import type { Workflow } from "./workflows";
import type { GlobalVar, SecretVar } from "./globals";
import type { Gateway } from "./gateways";
import type { StatePreset } from "./statePresets";
import { saveWorkflows } from "./workflows";
import { saveGlobals, saveSecrets } from "./globals";
import { saveGateways } from "./gateways";
import { savePresets } from "./statePresets";

export interface WorkspaceBundle {
  version: "1.0";
  exportedAt: number;
  workflows: Workflow[];
  globals: GlobalVar[];
  secrets: SecretVar[];
  gateways: Gateway[];
  presets?: Record<string, StatePreset[]>;
}

export function exportWorkspaceBundle(
  workflows: Workflow[],
  globals: GlobalVar[],
  secrets: SecretVar[],
  gateways: Gateway[],
  presetsByWf?: Record<string, StatePreset[]>
): WorkspaceBundle {
  return {
    version: "1.0",
    exportedAt: Date.now(),
    workflows: workflows || [],
    globals: globals || [],
    secrets: secrets || [],
    gateways: gateways || [],
    presets: presetsByWf || {},
  };
}

export function validateWorkspaceBundle(data: unknown): { valid: boolean; error?: string } {
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    return { valid: false, error: "Workspace bundle must be a valid JSON object" };
  }
  const obj = data as Record<string, unknown>;
  if (obj.version !== "1.0") {
    return { valid: false, error: `Unsupported workspace version: "${String(obj.version)}". Expected "1.0"` };
  }
  if (!Array.isArray(obj.workflows)) {
    return { valid: false, error: "Workspace bundle missing valid workflows array" };
  }
  if (!Array.isArray(obj.globals)) {
    return { valid: false, error: "Workspace bundle missing valid globals array" };
  }
  if (!Array.isArray(obj.secrets)) {
    return { valid: false, error: "Workspace bundle missing valid secrets array" };
  }
  if (!Array.isArray(obj.gateways)) {
    return { valid: false, error: "Workspace bundle missing valid gateways array" };
  }
  return { valid: true };
}

export function importWorkspaceBundle(
  bundle: WorkspaceBundle,
  mode: "merge" | "replace",
  currentWorkflows: Workflow[],
  currentGlobals: GlobalVar[],
  currentSecrets: SecretVar[],
  currentGateways: Gateway[]
): {
  workflows: Workflow[];
  globals: GlobalVar[];
  secrets: SecretVar[];
  gateways: Gateway[];
} {
  if (mode === "replace") {
    saveWorkflows(bundle.workflows);
    saveGlobals(bundle.globals);
    saveSecrets(bundle.secrets);
    saveGateways(bundle.gateways);

    if (bundle.presets) {
      Object.entries(bundle.presets).forEach(([wfId, presetsList]) => {
        savePresets(wfId === "default" ? null : wfId, presetsList);
      });
    }

    return {
      workflows: bundle.workflows,
      globals: bundle.globals,
      secrets: bundle.secrets,
      gateways: bundle.gateways,
    };
  }

  // MERGE MODE
  // Merge workflows by ID (prefer incoming bundle)
  const wfMap = new Map<string, Workflow>();
  currentWorkflows.forEach((w) => wfMap.set(w.id, w));
  bundle.workflows.forEach((w) => wfMap.set(w.id, w));
  const mergedWorkflows = Array.from(wfMap.values());

  // Merge globals by key
  const gMap = new Map<string, GlobalVar>();
  currentGlobals.forEach((g) => gMap.set(g.key, g));
  bundle.globals.forEach((g) => gMap.set(g.key, g));
  const mergedGlobals = Array.from(gMap.values());

  // Merge secrets by key
  const sMap = new Map<string, SecretVar>();
  currentSecrets.forEach((s) => sMap.set(s.key, s));
  bundle.secrets.forEach((s) => sMap.set(s.key, s));
  const mergedSecrets = Array.from(sMap.values());

  // Merge gateways by ID
  const gwMap = new Map<string, Gateway>();
  currentGateways.forEach((gw) => gwMap.set(gw.id, gw));
  bundle.gateways.forEach((gw) => gwMap.set(gw.id, gw));
  const mergedGateways = Array.from(gwMap.values());

  saveWorkflows(mergedWorkflows);
  saveGlobals(mergedGlobals);
  saveSecrets(mergedSecrets);
  saveGateways(mergedGateways);

  if (bundle.presets) {
    Object.entries(bundle.presets).forEach(([wfId, presetsList]) => {
      savePresets(wfId === "default" ? null : wfId, presetsList);
    });
  }

  return {
    workflows: mergedWorkflows,
    globals: mergedGlobals,
    secrets: mergedSecrets,
    gateways: mergedGateways,
  };
}
