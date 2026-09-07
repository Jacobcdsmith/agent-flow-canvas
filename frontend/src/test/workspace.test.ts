import { describe, it, expect, beforeEach, vi } from "vitest";
import {
  exportWorkspaceBundle,
  validateWorkspaceBundle,
  importWorkspaceBundle,
  WorkspaceBundle,
} from "../flow/workspace";
import type { Workflow } from "../flow/workflows";
import type { GlobalVar, SecretVar } from "../flow/globals";
import type { Gateway } from "../flow/gateways";

describe("Workspace Backup & Restore Manager", () => {
  beforeEach(() => {
    vi.spyOn(Storage.prototype, "getItem").mockReturnValue(null);
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {});
    vi.spyOn(Storage.prototype, "removeItem").mockImplementation(() => {});
  });

  const dummyWorkflow: Workflow = {
    id: "wf-1",
    name: "Custom Workflow",
    nodes: [],
    edges: [],
    createdAt: 1000,
    updatedAt: 1000,
  };

  const dummyGlobal: GlobalVar = { key: "API_URL", value: "https://api.example.com" };
  const dummySecret: SecretVar = { key: "AUTH_TOKEN", value: "secret123" };
  const dummyGateway: Gateway = {
    id: "gw-1",
    name: "OpenAI Gateway",
    provider: "openai",
    baseUrl: "https://api.openai.com/v1",
    apiKey: "sk-test",
    defaultModel: "gpt-4o",
    temperature: 0.7,
    maxTokens: 1000,
  };

  it("exports a valid WorkspaceBundle structure", () => {
    const bundle = exportWorkspaceBundle(
      [dummyWorkflow],
      [dummyGlobal],
      [dummySecret],
      [dummyGateway]
    );

    expect(bundle.version).toBe("1.0");
    expect(typeof bundle.exportedAt).toBe("number");
    expect(bundle.workflows).toHaveLength(1);
    expect(bundle.globals).toHaveLength(1);
    expect(bundle.secrets).toHaveLength(1);
    expect(bundle.gateways).toHaveLength(1);
  });

  it("validates invalid workspace bundles properly", () => {
    expect(validateWorkspaceBundle(null).valid).toBe(false);
    expect(validateWorkspaceBundle({ version: "2.0" }).valid).toBe(false);
    expect(validateWorkspaceBundle({ version: "1.0", workflows: "invalid" }).valid).toBe(false);

    const validBundle = exportWorkspaceBundle([], [], [], []);
    expect(validateWorkspaceBundle(validBundle).valid).toBe(true);
  });

  it("imports workspace bundle in replace mode", () => {
    const bundle = exportWorkspaceBundle(
      [dummyWorkflow],
      [dummyGlobal],
      [dummySecret],
      [dummyGateway]
    );

    const restored = importWorkspaceBundle(
      bundle,
      "replace",
      [],
      [],
      [],
      []
    );

    expect(restored.workflows).toHaveLength(1);
    expect(restored.globals).toHaveLength(1);
    expect(restored.secrets).toHaveLength(1);
    expect(restored.gateways).toHaveLength(1);
  });

  it("imports workspace bundle in merge mode without duplicating keys", () => {
    const existingWorkflow: Workflow = {
      id: "wf-2",
      name: "Existing Workflow",
      nodes: [],
      edges: [],
      createdAt: 500,
      updatedAt: 500,
    };

    const bundle = exportWorkspaceBundle(
      [dummyWorkflow],
      [dummyGlobal],
      [dummySecret],
      [dummyGateway]
    );

    const merged = importWorkspaceBundle(
      bundle,
      "merge",
      [existingWorkflow],
      [dummyGlobal], // duplicate key
      [],
      []
    );

    expect(merged.workflows).toHaveLength(2);
    expect(merged.globals).toHaveLength(1); // deduplicated
    expect(merged.secrets).toHaveLength(1);
    expect(merged.gateways).toHaveLength(1);
  });
});
