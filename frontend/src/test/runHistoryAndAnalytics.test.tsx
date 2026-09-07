import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import { describe, it, expect, beforeEach, vi } from "vitest";
import {
  loadRunHistory,
  saveRunHistory,
  addRunRecord,
  clearRunHistory,
  deleteRunRecord,
  RunRecord,
} from "../flow/runHistory";
import { WorkflowAnalyticsModal } from "../flow/WorkflowAnalyticsModal";
import { RunComparisonModal } from "../flow/RunComparisonModal";
import type { RunLog } from "../flow/runFlow";

// Setup ResizeObserver polyfill for ReactFlow/canvas Vitest JSDOM environment
if (typeof window !== "undefined" && !window.ResizeObserver) {
  window.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
}

describe("Run History Engine", () => {
  beforeEach(() => {
    vi.spyOn(Storage.prototype, "getItem").mockReturnValue(null);
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {});
    vi.spyOn(Storage.prototype, "removeItem").mockImplementation(() => {});
  });

  const dummyLogs: RunLog[] = [
    {
      step: 1,
      nodeId: "n1",
      name: "trigger_node",
      kind: "trigger",
      label: "start",
      ms: 10,
    },
    {
      step: 2,
      nodeId: "n2",
      name: "llm_node",
      kind: "llm",
      label: "next",
      output: { text: "Hello response" },
      ms: 250,
    },
  ];

  it("adds and loads run records correctly", () => {
    let mockStorage: Record<string, string> = {};
    vi.spyOn(Storage.prototype, "getItem").mockImplementation((key) => mockStorage[key] || null);
    vi.spyOn(Storage.prototype, "setItem").mockImplementation((key, val) => {
      mockStorage[key] = val;
    });

    const record = addRunRecord("wf-test", {
      durationMs: 260,
      status: "success",
      stepCount: 2,
      initialState: { query: "hello" },
      logs: dummyLogs,
    });

    expect(record.id).toBeTruthy();
    expect(record.workflowId).toBe("wf-test");

    const loaded = loadRunHistory("wf-test");
    expect(loaded).toHaveLength(1);
    expect(loaded[0].durationMs).toBe(260);
  });

  it("deletes and clears run records", () => {
    let mockStorage: Record<string, string> = {};
    vi.spyOn(Storage.prototype, "getItem").mockImplementation((key) => mockStorage[key] || null);
    vi.spyOn(Storage.prototype, "setItem").mockImplementation((key, val) => {
      mockStorage[key] = val;
    });
    vi.spyOn(Storage.prototype, "removeItem").mockImplementation((key) => {
      delete mockStorage[key];
    });

    const r1 = addRunRecord("wf-test", {
      durationMs: 100,
      status: "success",
      stepCount: 1,
      initialState: {},
      logs: [],
    });

    deleteRunRecord("wf-test", r1.id);
    expect(loadRunHistory("wf-test")).toHaveLength(0);

    addRunRecord("wf-test", {
      durationMs: 200,
      status: "error",
      stepCount: 1,
      initialState: {},
      logs: [],
    });

    clearRunHistory("wf-test");
    expect(loadRunHistory("wf-test")).toHaveLength(0);
  });
});

describe("WorkflowAnalyticsModal Component", () => {
  const dummyLogs: RunLog[] = [
    { step: 1, nodeId: "n1", name: "trigger_node", kind: "trigger", label: "start", ms: 10 },
    { step: 2, nodeId: "n2", name: "llm_node", kind: "llm", label: "next", output: "test response text", ms: 900 },
  ];

  it("renders performance profiler KPIs and node latency breakdown", () => {
    render(
      <WorkflowAnalyticsModal
        currentLogs={dummyLogs}
        historicalRuns={[]}
        onClose={() => {}}
      />
    );

    expect(screen.getByText("Workflow Performance Profiler & Analytics")).toBeTruthy();
    expect(screen.getByText("Total Duration")).toBeTruthy();
    expect(screen.getByText("910 ms")).toBeTruthy();
    expect(screen.getByText("llm_node")).toBeTruthy();
  });
});

describe("RunComparisonModal Component", () => {
  const runA: RunRecord = {
    id: "run-a",
    workflowId: "wf-1",
    timestamp: Date.now() - 5000,
    durationMs: 500,
    status: "success",
    stepCount: 2,
    initialState: { query: "A" },
    logs: [
      { step: 1, nodeId: "n1", name: "Start", kind: "trigger", label: "start", ms: 10 },
      { step: 2, nodeId: "n2", name: "LLM", kind: "llm", label: "next", output: "Output A", ms: 490 },
    ],
  };

  const runB: RunRecord = {
    id: "run-b",
    workflowId: "wf-1",
    timestamp: Date.now(),
    durationMs: 300,
    status: "success",
    stepCount: 2,
    initialState: { query: "B" },
    logs: [
      { step: 1, nodeId: "n1", name: "Start", kind: "trigger", label: "start", ms: 10 },
      { step: 2, nodeId: "n2", name: "LLM", kind: "llm", label: "next", output: "Output B", ms: 290 },
    ],
  };

  it("renders side-by-side run comparison metrics and step differences", () => {
    render(
      <RunComparisonModal
        runs={[runA, runB]}
        initialRunAId="run-a"
        initialRunBId="run-b"
        onClose={() => {}}
      />
    );

    expect(screen.getByText("Side-by-Side Run Comparison")).toBeTruthy();
    expect(screen.getByText("Run A (Baseline)")).toBeTruthy();
    expect(screen.getByText("Run B (Target)")).toBeTruthy();
    expect(screen.getByText("500ms vs 300ms")).toBeTruthy();
  });
});
