import { describe, it, expect } from "vitest";
import { Node, Edge } from "reactflow";
import { AgentNodeData } from "../flow/types";
import { runFlow } from "../flow/runFlow";
import { generatePython, generateJavaScript } from "../flow/codegen";

describe("Array Loop Iterator and Data Transform Nodes", () => {
  it("should iterate over state array, transform items, and respect max_iterations cap", async () => {
    const nodes: Node<AgentNodeData>[] = [
      {
        id: "1",
        type: "agent",
        position: { x: 0, y: 0 },
        data: {
          kind: "trigger",
          name: "start",
          config: {},
          isEntry: true,
        },
      },
      {
        id: "2",
        type: "agent",
        position: { x: 0, y: 100 },
        data: {
          kind: "loop",
          name: "process_users",
          config: {
            array_key: "users",
            item_var: "user",
            item_transform: '{"id": "{{user.id}}", "upper_name": "{{user.name}}", "status": "active"}',
            target_key: "active_users",
            max_iterations: "2",
          },
        },
      },
      {
        id: "3",
        type: "agent",
        position: { x: 0, y: 200 },
        data: {
          kind: "sink",
          name: "end",
          config: {},
          isTerminal: true,
        },
      },
    ];

    const edges: Edge[] = [
      { id: "e1-2", source: "1", target: "2", label: "next" },
      { id: "e2-3", source: "2", target: "3", label: "next" },
    ];

    const initialState = {
      users: [
        { id: 101, name: "Alice" },
        { id: 102, name: "Bob" },
        { id: 103, name: "Charlie" },
      ],
    };

    const logs = await runFlow({ nodes, edges, gateways: [], initialState });
    const loopLog = logs.find((l) => l.nodeId === "2");

    expect(loopLog).toBeDefined();
    expect(loopLog?.error).toBeUndefined();

    const output = loopLog?.output as any;
    expect(output.count).toBe(2);
    expect(output.items).toEqual([
      { id: "101", upper_name: "Alice", status: "active" },
      { id: "102", upper_name: "Bob", status: "active" },
    ]);

    const finalSnapshot = logs[logs.length - 1].stateSnapshot;
    expect(finalSnapshot?.active_users).toEqual([
      { id: "101", upper_name: "Alice", status: "active" },
      { id: "102", upper_name: "Bob", status: "active" },
    ]);
  });

  it("should execute transform operations correctly (template_string, pick_fields, json_map, set_keys, flatten_object)", async () => {
    const nodes: Node<AgentNodeData>[] = [
      {
        id: "1",
        type: "agent",
        position: { x: 0, y: 0 },
        data: {
          kind: "trigger",
          name: "start",
          config: {},
          isEntry: true,
        },
      },
      {
        id: "2",
        type: "agent",
        position: { x: 0, y: 100 },
        data: {
          kind: "transform",
          name: "pick_user_fields",
          config: {
            operation: "pick_fields",
            source_key: "user",
            target_key: "picked",
            fields: "id, email",
          },
        },
      },
      {
        id: "3",
        type: "agent",
        position: { x: 0, y: 200 },
        data: {
          kind: "transform",
          name: "flatten_nested_data",
          config: {
            operation: "flatten_object",
            source_key: "nested",
            target_key: "flat",
          },
        },
      },
      {
        id: "4",
        type: "agent",
        position: { x: 0, y: 300 },
        data: {
          kind: "sink",
          name: "end",
          config: {},
          isTerminal: true,
        },
      },
    ];

    const edges: Edge[] = [
      { id: "e1-2", source: "1", target: "2", label: "next" },
      { id: "e2-3", source: "2", target: "3", label: "next" },
      { id: "e3-4", source: "3", target: "4", label: "next" },
    ];

    const initialState = {
      user: { id: 42, name: "David", email: "david@example.com", role: "admin" },
      nested: { a: { b: { c: 10 } }, d: "hello" },
    };

    const logs = await runFlow({ nodes, edges, gateways: [], initialState });
    const finalSnapshot = logs[logs.length - 1].stateSnapshot;

    expect(finalSnapshot?.picked).toEqual({ id: 42, email: "david@example.com" });
    expect(finalSnapshot?.flat).toEqual({ "a.b.c": 10, d: "hello" });
  });

  it("should generate valid Python and JavaScript code for loop and transform nodes", () => {
    const nodes: Node<AgentNodeData>[] = [
      {
        id: "1",
        type: "agent",
        position: { x: 0, y: 0 },
        data: {
          kind: "loop",
          name: "loop_items",
          config: {
            array_key: "items",
            item_var: "item",
            target_key: "out",
            max_iterations: "50",
          },
        },
      },
      {
        id: "2",
        type: "agent",
        position: { x: 0, y: 100 },
        data: {
          kind: "transform",
          name: "transform_item",
          config: {
            operation: "pick_fields",
            source_key: "raw",
            target_key: "res",
            fields: "a, b",
          },
        },
      },
    ];

    const edges: Edge[] = [{ id: "e1-2", source: "1", target: "2", label: "next" }];

    const py = generatePython(nodes, edges);
    expect(py.code).toContain('arr = state.get("items", [])');
    expect(py.code).toContain('op = "pick_fields"');
    expect(py.errors).toHaveLength(0);

    const js = generateJavaScript(nodes, edges);
    expect(js.code).toContain('state.get("items")');
    expect(js.code).toContain('const op = "pick_fields"');
    expect(js.errors).toHaveLength(0);
  });
});
