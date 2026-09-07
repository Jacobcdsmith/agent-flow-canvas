import { useMemo, useState } from "react";
import type { RunLog } from "./runFlow";
import type { RunRecord } from "./runHistory";
import { toast } from "sonner";

interface WorkflowAnalyticsModalProps {
  currentLogs: RunLog[] | null;
  historicalRuns: RunRecord[];
  onClose: () => void;
}

export function WorkflowAnalyticsModal({
  currentLogs,
  historicalRuns,
  onClose,
}: WorkflowAnalyticsModalProps) {
  // Option 'current' or run ID
  const [selectedRunSource, setSelectedRunSource] = useState<string>(
    currentLogs && currentLogs.length > 0
      ? "current"
      : historicalRuns.length > 0
      ? historicalRuns[0].id
      : "current"
  );

  const logsToAnalyze = useMemo<RunLog[]>(() => {
    if (selectedRunSource === "current") {
      return currentLogs || [];
    }
    const match = historicalRuns.find((r) => r.id === selectedRunSource);
    return match ? match.logs : [];
  }, [selectedRunSource, currentLogs, historicalRuns]);

  // Per-node performance stats
  const totalMs = useMemo(() => {
    return logsToAnalyze.reduce((acc, l) => acc + l.ms, 0);
  }, [logsToAnalyze]);

  const avgMs = useMemo(() => {
    if (logsToAnalyze.length === 0) return 0;
    return Math.round(totalMs / logsToAnalyze.length);
  }, [logsToAnalyze, totalMs]);

  // Token & Cost Estimations
  const tokenMetrics = useMemo(() => {
    let totalEstTokens = 0;

    logsToAnalyze.forEach((l) => {
      // Estimate token count from output string / stateSnapshot or prompts
      const strVal = typeof l.output === "string" ? l.output : JSON.stringify(l.output ?? "");
      const estTokens = Math.ceil(strVal.length / 4);
      totalEstTokens += estTokens;
    });

    // Approximate cost estimate using average ~$0.003 / 1k tokens
    const estCost = (totalEstTokens / 1000) * 0.003;
    return {
      totalEstTokens,
      estCostFormatted: estCost < 0.0001 ? "<$0.0001" : `$${estCost.toFixed(4)}`,
    };
  }, [logsToAnalyze]);

  // Slow Node Bottlenecks
  const bottlenecks = useMemo(() => {
    if (logsToAnalyze.length === 0 || totalMs === 0) return [];
    return logsToAnalyze
      .map((l) => ({
        ...l,
        pct: Math.round((l.ms / totalMs) * 100),
      }))
      .filter((l) => l.pct >= 25 || l.ms >= 800)
      .sort((a, b) => b.ms - a.ms);
  }, [logsToAnalyze, totalMs]);

  // Table search & sort
  const [searchFilter, setSearchFilter] = useState("");
  const [sortKey, setSortKey] = useState<"step" | "ms" | "name">("ms");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");

  const tableLogs = useMemo(() => {
    const q = searchFilter.trim().toLowerCase();
    let filtered = logsToAnalyze;
    if (q) {
      filtered = filtered.filter(
        (l) =>
          l.name.toLowerCase().includes(q) ||
          l.kind.toLowerCase().includes(q) ||
          String(l.step).includes(q)
      );
    }
    return [...filtered].sort((a, b) => {
      let valA: number | string = a[sortKey];
      let valB: number | string = b[sortKey];
      if (typeof valA === "string") valA = valA.toLowerCase();
      if (typeof valB === "string") valB = valB.toLowerCase();

      if (valA < valB) return sortOrder === "asc" ? -1 : 1;
      if (valA > valB) return sortOrder === "asc" ? 1 : -1;
      return 0;
    });
  }, [logsToAnalyze, searchFilter, sortKey, sortOrder]);

  const toggleSort = (key: "step" | "ms" | "name") => {
    if (sortKey === key) {
      setSortOrder((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortOrder("desc");
    }
  };

  const copyReportToClipboard = () => {
    if (logsToAnalyze.length === 0) {
      toast.error("No log data to copy");
      return;
    }
    const report = `=== AGENT FLOW PERFORMANCE REPORT ===
Run Source: ${selectedRunSource}
Total Steps: ${logsToAnalyze.length}
Total Duration: ${totalMs}ms
Avg Step Latency: ${avgMs}ms
Estimated Tokens: ${tokenMetrics.totalEstTokens}
Estimated Cost: ${tokenMetrics.estCostFormatted}

NODE BREAKDOWN:
${logsToAnalyze
  .map(
    (l) =>
      `#${l.step} [${l.kind.toUpperCase()}] ${l.name} - ${l.ms}ms (${
        totalMs > 0 ? Math.round((l.ms / totalMs) * 100) : 0
      }%)`
  )
  .join("\n")}
`;
    navigator.clipboard.writeText(report).then(() => {
      toast.success("Performance report copied to clipboard");
    });
  };

  const exportCSV = () => {
    if (logsToAnalyze.length === 0) {
      toast.error("No log data to export");
      return;
    }
    const header = "Step,Node Name,Kind,Latency (ms),Percentage (%),Error\n";
    const rows = logsToAnalyze
      .map(
        (l) =>
          `${l.step},"${l.name.replace(/"/g, '""')}",${l.kind},${l.ms},${
            totalMs > 0 ? Math.round((l.ms / totalMs) * 100) : 0
          },"${l.error ? l.error.replace(/"/g, '""') : ""}"`
      )
      .join("\n");

    const blob = new Blob([header + rows], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "workflow_performance_report.csv";
    a.click();
    URL.revokeObjectURL(url);
    toast.success("CSV performance report exported");
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="w-full max-w-4xl max-h-[90vh] bg-[hsl(var(--paper))] border-2 border-[hsl(var(--ink))] shadow-2xl flex flex-col font-mono text-[11px] overflow-hidden">
        {/* Header */}
        <div
          className="flex items-center justify-between px-4 py-3 border-b border-dashed border-[hsl(var(--grid-line))]"
          style={{ background: "var(--gradient-header)" }}
        >
          <div>
            <div className="text-[10px] uppercase tracking-[0.2em] text-[hsl(var(--ink-faint))]">
              execution intelligence
            </div>
            <h2 className="text-sm font-bold text-[hsl(var(--ink))]">
              Workflow Performance Profiler & Analytics
            </h2>
          </div>
          <button
            onClick={onClose}
            className="px-2.5 py-1 border border-dashed border-[hsl(var(--ink))] hover:bg-[hsl(var(--ink))] hover:text-[hsl(var(--paper))] transition-colors"
          >
            × Close
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {/* Run Source Dropdown */}
          <div className="flex items-center justify-between gap-3 p-3 border border-dashed border-[hsl(var(--ink))] bg-[hsl(var(--ink)/0.015)]">
            <span className="font-bold uppercase tracking-wider text-[hsl(var(--ink))]">
              Selected Run Log:
            </span>
            <select
              value={selectedRunSource}
              onChange={(e) => setSelectedRunSource(e.target.value)}
              className="flex-1 max-w-md bg-[hsl(var(--paper))] border border-dashed border-[hsl(var(--ink))] p-1.5 outline-none font-mono text-[10px]"
            >
              {currentLogs && currentLogs.length > 0 && (
                <option value="current">Current Active Run ({currentLogs.length} steps)</option>
              )}
              {historicalRuns.map((r) => (
                <option key={r.id} value={r.id}>
                  Historical: {new Date(r.timestamp).toLocaleTimeString()} ({r.status.toUpperCase()}) — {r.stepCount} steps, {r.durationMs}ms
                </option>
              ))}
            </select>
          </div>

          {logsToAnalyze.length === 0 ? (
            <div className="p-8 text-center text-[hsl(var(--ink-faint))] uppercase tracking-wider border border-dashed border-[hsl(var(--grid-line))]">
              No log data available for profiling. Execute a workflow to view analytics.
            </div>
          ) : (
            <>
              {/* Top KPI Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3 border border-dashed border-[hsl(var(--grid-line))] bg-[hsl(var(--paper))] text-center">
                  <div className="text-[9px] uppercase tracking-wider text-[hsl(var(--ink-faint))]">
                    Total Duration
                  </div>
                  <div className="text-sm font-bold text-[hsl(var(--ink))] mt-1">
                    {totalMs} ms
                  </div>
                </div>

                <div className="p-3 border border-dashed border-[hsl(var(--grid-line))] bg-[hsl(var(--paper))] text-center">
                  <div className="text-[9px] uppercase tracking-wider text-[hsl(var(--ink-faint))]">
                    Total Steps
                  </div>
                  <div className="text-sm font-bold text-[hsl(var(--ink))] mt-1">
                    {logsToAnalyze.length}
                  </div>
                </div>

                <div className="p-3 border border-dashed border-[hsl(var(--grid-line))] bg-[hsl(var(--paper))] text-center">
                  <div className="text-[9px] uppercase tracking-wider text-[hsl(var(--ink-faint))]">
                    Avg Step Latency
                  </div>
                  <div className="text-sm font-bold text-[hsl(var(--ink))] mt-1">
                    {avgMs} ms
                  </div>
                </div>

                <div className="p-3 border border-dashed border-[hsl(var(--grid-line))] bg-[hsl(var(--paper))] text-center">
                  <div className="text-[9px] uppercase tracking-wider text-[hsl(var(--ink-faint))]">
                    Est. Tokens & Cost
                  </div>
                  <div className="text-xs font-bold text-[hsl(var(--edge-selected))] mt-1">
                    ~{tokenMetrics.totalEstTokens} tok ({tokenMetrics.estCostFormatted})
                  </div>
                </div>
              </div>

              {/* Bottleneck Alert Panel */}
              {bottlenecks.length > 0 && (
                <div className="p-3 border border-dashed border-[hsl(var(--issue))] bg-[hsl(var(--issue)/0.04)] space-y-2">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-[hsl(var(--issue))] uppercase tracking-wider">
                      ⚠ Bottleneck Detected ({bottlenecks.length} Slow Node{bottlenecks.length > 1 ? "s" : ""})
                    </span>
                  </div>
                  <div className="space-y-1">
                    {bottlenecks.map((b) => (
                      <div
                        key={`${b.step}-${b.nodeId}`}
                        className="flex items-center justify-between text-[10px] bg-[hsl(var(--paper))] p-1.5 border border-dashed border-[hsl(var(--issue)/0.4)]"
                      >
                        <div>
                          <span className="font-bold">Step #{b.step} ({b.name}):</span> consumed{" "}
                          <span className="font-semibold text-[hsl(var(--issue))]">{b.ms}ms</span> ({b.pct}% of total execution)
                        </div>
                        <span className="text-[8px] uppercase tracking-wider text-[hsl(var(--ink-faint))] font-semibold">
                          {b.kind === "llm" ? "Consider prompt tuning / temperature" : "Optimize node execution"}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Search, Export & Sort Bar */}
              <div className="flex items-center gap-2 flex-wrap pt-2">
                <input
                  type="text"
                  value={searchFilter}
                  onChange={(e) => setSearchFilter(e.target.value)}
                  placeholder="Filter by node name, kind, or step..."
                  className="flex-1 min-w-[200px] bg-[hsl(var(--paper))] border border-dashed border-[hsl(var(--ink))] p-1.5 outline-none font-mono text-[10px]"
                />
                <button
                  onClick={copyReportToClipboard}
                  className="px-3 py-1.5 border border-dashed border-[hsl(var(--ink))] hover:bg-[hsl(var(--ink))] hover:text-[hsl(var(--paper))] font-bold transition-colors"
                >
                  Copy Report
                </button>
                <button
                  onClick={exportCSV}
                  className="px-3 py-1.5 border border-dashed border-[hsl(var(--ink))] hover:bg-[hsl(var(--ink))] hover:text-[hsl(var(--paper))] font-bold transition-colors"
                >
                  Export CSV
                </button>
              </div>

              {/* Per-Node Performance Table */}
              <div className="border border-dashed border-[hsl(var(--grid-line))] overflow-x-auto">
                <table className="w-full text-left text-[10px] border-collapse">
                  <thead>
                    <tr className="border-b border-dashed border-[hsl(var(--grid-line))] bg-[hsl(var(--ink)/0.04)] text-[9px] uppercase tracking-wider text-[hsl(var(--ink-soft))]">
                      <th
                        onClick={() => toggleSort("step")}
                        className="p-2 border-r border-dashed border-[hsl(var(--grid-line))] cursor-pointer hover:bg-[hsl(var(--ink)/0.08)] select-none"
                      >
                        Step {sortKey === "step" ? (sortOrder === "asc" ? "▲" : "▼") : ""}
                      </th>
                      <th
                        onClick={() => toggleSort("name")}
                        className="p-2 border-r border-dashed border-[hsl(var(--grid-line))] cursor-pointer hover:bg-[hsl(var(--ink)/0.08)] select-none"
                      >
                        Node Name {sortKey === "name" ? (sortOrder === "asc" ? "▲" : "▼") : ""}
                      </th>
                      <th className="p-2 border-r border-dashed border-[hsl(var(--grid-line))]">
                        Kind
                      </th>
                      <th
                        onClick={() => toggleSort("ms")}
                        className="p-2 border-r border-dashed border-[hsl(var(--grid-line))] cursor-pointer hover:bg-[hsl(var(--ink)/0.08)] select-none"
                      >
                        Latency {sortKey === "ms" ? (sortOrder === "asc" ? "▲" : "▼") : ""}
                      </th>
                      <th className="p-2 border-r border-dashed border-[hsl(var(--grid-line))]">
                        % Total
                      </th>
                      <th className="p-2">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {tableLogs.map((l) => {
                      const pct = totalMs > 0 ? Math.round((l.ms / totalMs) * 100) : 0;
                      return (
                        <tr
                          key={`${l.step}-${l.nodeId}`}
                          className="border-b border-dotted border-[hsl(var(--grid-line))] hover:bg-[hsl(var(--ink)/0.02)]"
                        >
                          <td className="p-2 font-bold border-r border-dashed border-[hsl(var(--grid-line))]">
                            #{l.step}
                          </td>
                          <td className="p-2 font-semibold border-r border-dashed border-[hsl(var(--grid-line))]">
                            {l.name}
                          </td>
                          <td className="p-2 border-r border-dashed border-[hsl(var(--grid-line))] uppercase tracking-wider text-[9px] text-[hsl(var(--ink-soft))]">
                            {l.kind}
                          </td>
                          <td className="p-2 border-r border-dashed border-[hsl(var(--grid-line))] font-bold">
                            {l.ms} ms
                          </td>
                          <td className="p-2 border-r border-dashed border-[hsl(var(--grid-line))]">
                            <div className="flex items-center gap-2">
                              <div className="flex-1 h-2 bg-[hsl(var(--ink)/0.08)] border border-dashed border-[hsl(var(--grid-line))] overflow-hidden">
                                <div
                                  className="h-full bg-[hsl(var(--edge-selected))]"
                                  style={{ width: `${pct}%` }}
                                />
                              </div>
                              <span className="text-[9px] font-semibold text-[hsl(var(--ink-soft))]">
                                {pct}%
                              </span>
                            </div>
                          </td>
                          <td className="p-2">
                            {l.error ? (
                              <span className="text-[hsl(var(--issue))] font-bold">ERROR</span>
                            ) : (
                              <span className="text-emerald-700 dark:text-emerald-400 font-bold">OK</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
