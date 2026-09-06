export type AgentNodeKind =
  | "trigger"
  | "llm"
  | "tool"
  | "router"
  | "subagent"
  | "memory"
  | "human"
  | "sink"
  | "http"
  | "script"
  | "note"
  | "loop"
  | "transform";

export interface AgentNodeData {
  kind: AgentNodeKind;
  name: string;
  config: Record<string, string>;
  isEntry?: boolean;
  isTerminal?: boolean;
  /** Optional override: which gateway (provider profile) this LLM node uses */
  gatewayId?: string;
}

export interface NodeTypeMeta {
  kind: AgentNodeKind;
  label: string;
  description: string;
  defaultName: string;
  configFields: {
    key: string;
    label: string;
    placeholder: string;
    type?: "input" | "textarea" | "select";
    options?: string[];
  }[];
  isEntry?: boolean;
  isTerminal?: boolean;
}

export const NODE_TYPES: NodeTypeMeta[] = [
  {
    kind: "trigger",
    label: "Trigger",
    description: "Entry point. Webhook, schedule, or manual invocation.",
    defaultName: "on_request",
    configFields: [
      { key: "source", label: "source", placeholder: "webhook | cron | cli" },
      { key: "schema", label: "input_schema", placeholder: "{ query: str }" },
    ],
    isEntry: true,
  },
  {
    kind: "llm",
    label: "LLM Agent",
    description: "Reasoning step. Calls a chat completion model with a prompt.",
    defaultName: "reason",
    configFields: [
      { key: "model", label: "model", placeholder: "gpt-5 | claude-4" },
      { key: "prompt", label: "prompt", placeholder: "You are a helpful agent…", type: "textarea" },
      { key: "temperature", label: "temperature", placeholder: "(global)  e.g. 0.7" },
      { key: "max_tokens", label: "max_tokens", placeholder: "(global)  e.g. 1024" },
    ],
  },
  {
    kind: "tool",
    label: "Tool Call",
    description: "Invoke a Python function exposed to the agent.",
    defaultName: "call_tool",
    configFields: [
      { key: "tool", label: "tool", placeholder: "search_web" },
      { key: "args", label: "args", placeholder: "{ q: state.query }" },
    ],
  },
  {
    kind: "router",
    label: "Condition / Router",
    description: "Branches the flow based on a predicate over state.",
    defaultName: "decide",
    configFields: [
      { key: "predicate", label: "predicate", placeholder: "state.confidence > 0.7" },
    ],
  },
  {
    kind: "subagent",
    label: "Subagent",
    description: "Delegates a sub-task to a nested agent graph.",
    defaultName: "subagent",
    configFields: [
      { key: "graph", label: "graph", placeholder: "researcher_graph" },
      { key: "input", label: "input", placeholder: "state.subtask" },
    ],
  },
  {
    kind: "memory",
    label: "Memory R/W",
    description: "Read from or write to persistent agent memory.",
    defaultName: "memory",
    configFields: [
      { key: "op", label: "op", placeholder: "read | write" },
      { key: "key", label: "key", placeholder: "session.history" },
    ],
  },
  {
    kind: "human",
    label: "Human-in-the-Loop",
    description: "Pauses execution awaiting human approval or input.",
    defaultName: "await_human",
    configFields: [
      { key: "channel", label: "channel", placeholder: "slack | ui" },
      { key: "prompt", label: "prompt", placeholder: "Approve this action?" },
    ],
  },
  {
    kind: "sink",
    label: "Output / Sink",
    description: "Terminal node. Returns or persists the final result.",
    defaultName: "return_result",
    configFields: [
      { key: "target", label: "target", placeholder: "response | db | webhook" },
    ],
    isTerminal: true,
  },
  {
    kind: "http",
    label: "HTTP Request",
    description: "Makes a live client-side HTTP request and returns the response.",
    defaultName: "http_request",
    configFields: [
      { key: "url", label: "url", placeholder: "https://api.github.com/users/{{state.username}}" },
      { key: "method", label: "method", placeholder: "GET", type: "select", options: ["GET", "POST", "PUT", "DELETE", "PATCH", "HEAD"] },
      { key: "headers", label: "headers", placeholder: '{"Content-Type": "application/json"}', type: "textarea" },
      { key: "body", label: "body", placeholder: '{"query": "{{state.query}}"}', type: "textarea" },
    ],
  },
  {
    kind: "script",
    label: "JS Script",
    description: "Executes custom sandboxed JavaScript code against execution state.",
    defaultName: "js_script",
    configFields: [
      { key: "code", label: "code", placeholder: "state.query = state.query.toUpperCase();\nreturn state;", type: "textarea" },
    ],
  },
  {
    kind: "note",
    label: "Sticky Note",
    description: "Non-executable visual annotation for documentation and canvas notes.",
    defaultName: "note",
    configFields: [
      { key: "content", label: "content", placeholder: "Write documentation note here...", type: "textarea" },
      { key: "color", label: "color", placeholder: "yellow", type: "select", options: ["yellow", "blue", "green", "pink", "purple"] },
    ],
  },
  {
    kind: "loop",
    label: "Array Loop Iterator",
    description: "Iterates over an array in state, transforming each element and aggregating results.",
    defaultName: "loop_items",
    configFields: [
      { key: "array_key", label: "array_key", placeholder: "items (or state.items)" },
      { key: "item_var", label: "item_var", placeholder: "item" },
      { key: "item_transform", label: "item_transform", placeholder: '{"processed": "{{item.name}}", "status": "active"}', type: "textarea" },
      { key: "target_key", label: "target_key", placeholder: "processed_items" },
      { key: "max_iterations", label: "max_iterations", placeholder: "100" },
    ],
  },
  {
    kind: "transform",
    label: "Data Transform",
    description: "Transforms, extracts, flattens, or maps state properties.",
    defaultName: "transform_data",
    configFields: [
      {
        key: "operation",
        label: "operation",
        placeholder: "template_string",
        type: "select",
        options: ["template_string", "json_map", "pick_fields", "set_keys", "flatten_object"],
      },
      { key: "source_key", label: "source_key", placeholder: "raw_data" },
      { key: "target_key", label: "target_key", placeholder: "transformed_output" },
      { key: "expression", label: "expression / template", placeholder: "Hello {{state.user.name}}!", type: "textarea" },
      { key: "fields", label: "fields (comma separated)", placeholder: "id, name, email" },
    ],
  },
];

export const EDGE_LABELS = ["next", "on_success", "on_error", "tool_result", "true", "false"] as const;
export type EdgeLabel = (typeof EDGE_LABELS)[number];
