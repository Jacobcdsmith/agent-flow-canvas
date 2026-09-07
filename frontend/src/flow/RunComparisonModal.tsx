import { useMemo, useState } from "react";
import type { RunRecord } from "./runHistory";

interface RunComparisonModalProps {
  runs: RunRecord[];
  initialRunAId?: string;
  initialRunBId?: string;
  onClose: () => void;
}

export function RunComparisonModal({
  runs,
  initialRunAId,
  initialRunBId,
  onClose,
}: RunComparisonModalProps) {
  const [runAId, setRunAId] = useState<string>(
    initialRunAId || (runs.length > 0 ? runs[0].id : "")
  );
  const [runBId, setRunBId] = useState<string>(
    initialRunBId || (runs.length > 1 ? runs[1].id : runs[0]?.id || "")
  );

  const runA = useMemo(() => runs.find((r) => r.id === runAId) || null, [runs, runAId]);
  const runB = useMemo(() => runs.find((r) => r.id === runBId) || null, [runs, runBId]);

  const [expandedStepIndex, setExpandedStepIndex] = useState<number | null>(null);

  const durationDiff = useMemo(() => {
    if (!runA || !runB) return null;
    const diff = runB.durationMs - runA.durationMs;
    const pct = runA.durationMs > 0 ? ((diff / runA.durationMs) * 100).toFixed(1) : "0";
    return { ms: diff, pct };
  }, [runA, runB]);

  const maxSteps = useMemo(() => {
    const countA = runA?.logs.length || 0;
    const countB = runB?.logs.length || 0;
    return Math.max(countA, countB);
  }, [runA, runB]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="w-full max-w-5xl max-h-[90vh] bg-[hsl(var(--paper))] border-2 border-[hsl(var(--ink))] shadow-2xl flex flex-col font-mono text-[11px] overflow-hidden">
        {/* Header */}
        <div
          className="flex items-center justify-between px-4 py-3 border-b border-dashed border-[hsl(var(--grid-line))]"
          style={{ background: "var(--gradient-header)" }}
        >
          <div>
            <div className="text-[10px] uppercase tracking-[0.2em] text-[hsl(var(--ink-faint))]">
              analytics & debugging
            </div>
            <h2 className="text-sm font-bold text-[hsl(var(--ink))]">
              Side-by-Side Run Comparison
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
          {runs.length === 0 ? (
            <div className="p-8 text-center text-[hsl(var(--ink-faint))] uppercase tracking-wider">
              No historical run records available to compare.
            </div>
          ) : (
            <>
              {/* Run Selectors */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Run A Selection */}
                <div className="p-3 border border-dashed border-[hsl(var(--ink))] bg-[hsl(var(--ink)/0.015)] space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-[hsl(var(--edge-selected))] uppercase tracking-wider">
                      Run A (Baseline)
                    </span>
                    {runA && (
                      <span
                        className={`px-1.5 py-0.2 text-[9px] border font-semibold ${
                          runA.status === "error"
                            ? "text-[hsl(var(--issue))] border-[hsl(var(--issue))]"
                            : "text-emerald-700 dark:text-emerald-400 border-emerald-600"
                        }`}
                      >
                        {runA.status === "error" ? "ERROR ✗" : "PASS ✓"}
                      </span>
                    )}
                  </div>
                  <select
                    value={runAId}
                    onChange={(e) => setRunAId(e.target.value)}
                    className="w-full bg-[hsl(var(--paper))] border border-dashed border-[hsl(var(--ink))] p-1.5 outline-none font-mono text-[10px]"
                  >
                    {runs.map((r) => (
                      <option key={r.id} value={r.id}>
                        {new Date(r.timestamp).toLocaleTimeString()} ({r.status.toUpperCase()}) — {r.stepCount} steps, {r.durationMs}ms
                      </option>
                    ))}
                  </select>
                </div>

                {/* Run B Selection */}
                <div className="p-3 border border-dashed border-[hsl(var(--ink))] bg-[hsl(var(--ink)/0.015)] space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-[hsl(var(--accent-deep))] uppercase tracking-wider">
                      Run B (Target)
                    </span>
                    {runB && (
                      <span
                        className={`px-1.5 py-0.2 text-[9px] border font-semibold ${
                          runB.status === "error"
                            ? "text-[hsl(var(--issue))] border-[hsl(var(--issue))]"
                            : "text-emerald-700 dark:text-emerald-400 border-emerald-600"
                        }`}
                      >
                        {runB.status === "error" ? "ERROR ✗" : "PASS ✓"}
                      </span>
                    )}
                  </div>
                  <select
                    value={runBId}
                    onChange={(e) => setRunBId(e.target.value)}
                    className="w-full bg-[hsl(var(--paper))] border border-dashed border-[hsl(var(--ink))] p-1.5 outline-none font-mono text-[10px]"
                  >
                    {runs.map((r) => (
                      <option key={r.id} value={r.id}>
                        {new Date(r.timestamp).toLocaleTimeString()} ({r.status.toUpperCase()}) — {r.stepCount} steps, {r.durationMs}ms
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* High-Level Comparison Summary */}
              {runA && runB && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3 border border-dashed border-[hsl(var(--grid-line))] bg-[hsl(var(--ink)/0.02)]">
                  <div className="p-2 border border-dashed border-[hsl(var(--grid-line))] bg-[hsl(var(--paper))] text-center">
                    <div className="text-[9px] text-[hsl(var(--ink-faint))] uppercase tracking-wider">
                      Total Duration
                    </div>
                    <div className="text-xs font-bold mt-1">
                      {runA.durationMs}ms vs {runB.durationMs}ms
                    </div>
                    {durationDiff && (
                      <div
                        className={`text-[9px] font-semibold mt-0.5 ${
                          durationDiff.ms <= 0 ? "text-emerald-600" : "text-[hsl(var(--issue))]"
                        }`}
                      >
                        {durationDiff.ms <= 0
                          ? `Faster by ${Math.abs(durationDiff.ms)}ms (${Math.abs(Number(durationDiff.pct))}%)`
                          : `Slower by ${durationDiff.ms}ms (+${durationDiff.pct}%)`}
                      </div>
                    )}
                  </div>

                  <div className="p-2 border border-dashed border-[hsl(var(--grid-line))] bg-[hsl(var(--paper))] text-center">
                    <div className="text-[9px] text-[hsl(var(--ink-faint))] uppercase tracking-wider">
                      Step Count
                    </div>
                    <div className="text-xs font-bold mt-1">
                      {runA.stepCount} steps vs {runB.stepCount} steps
                    </div>
                    <div className="text-[9px] text-[hsl(var(--ink-soft))] mt-0.5">
                      Diff: {runB.stepCount - runA.stepCount} steps
                    </div>
                  </div>

                  <div className="p-2 border border-dashed border-[hsl(var(--grid-line))] bg-[hsl(var(--paper))] text-center">
                    <div className="text-[9px] text-[hsl(var(--ink-faint))] uppercase tracking-wider">
                      Status Match
                    </div>
                    <div className="text-xs font-bold mt-1">
                      {runA.status === runB.status ? "IDENTICAL" : "DIVERGED"}
                    </div>
                    <div className="text-[9px] text-[hsl(var(--ink-soft))] mt-0.5">
                      {runA.status.toUpperCase()} ➔ {runB.status.toUpperCase()}
                    </div>
                  </div>
                </div>
              )}

              {/* Side-by-Side Final Output Comparison */}
              {runA && runB && (
                <div className="space-y-2">
                  <h3 className="font-bold text-[10px] uppercase tracking-wider text-[hsl(var(--ink-soft))]">
                    Final Output Comparison
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="p-2.5 border border-dashed border-[hsl(var(--grid-line))] bg-[hsl(var(--paper))] space-y-1">
                      <div className="text-[9px] font-semibold uppercase text-[hsl(var(--ink-faint))]">
                        Run A Final Output
                      </div>
                      <pre className="p-2 bg-[hsl(var(--ink)/0.02)] border border-dashed border-[hsl(var(--grid-line))] overflow-auto max-h-36 text-[10px] whitespace-pre-wrap">
                        {JSON.stringify(
                          runA.finalState?.last_output ?? runA.logs[runA.logs.length - 1]?.output ?? null,
                          null,
                          2
                        )}
                      </pre>
                    </div>

                    <div className="p-2.5 border border-dashed border-[hsl(var(--grid-line))] bg-[hsl(var(--paper))] space-y-1">
                      <div className="text-[9px] font-semibold uppercase text-[hsl(var(--ink-faint))]">
                        Run B Final Output
                      </div>
                      <pre className="p-2 bg-[hsl(var(--ink)/0.02)] border border-dashed border-[hsl(var(--grid-line))] overflow-auto max-h-36 text-[10px] whitespace-pre-wrap">
                        {JSON.stringify(
                          runB.finalState?.last_output ?? runB.logs[runB.logs.length - 1]?.output ?? null,
                          null,
                          2
                        )}
                      </pre>
                    </div>
                  </div>
                </div>
              )}

              {/* Step-by-Step Execution Timeline Table */}
              {runA && runB && (
                <div className="space-y-2 pt-2">
                  <h3 className="font-bold text-[10px] uppercase tracking-wider text-[hsl(var(--ink-soft))]">
                    Per-Step Execution Timeline
                  </h3>
                  <div className="border border-dashed border-[hsl(var(--grid-line))] overflow-x-auto">
                    <table className="w-full text-left text-[10px] border-collapse">
                      <thead>
                        <tr className="border-b border-dashed border-[hsl(var(--grid-line))] bg-[hsl(var(--ink)/0.04)] text-[9px] uppercase tracking-wider text-[hsl(var(--ink-soft))]">
                          <th className="p-2 border-r border-dashed border-[hsl(var(--grid-line))]">Step</th>
                          <th className="p-2 border-r border-dashed border-[hsl(var(--grid-line))]">Run A Node & Time</th>
                          <th className="p-2 border-r border-dashed border-[hsl(var(--grid-line))]">Run B Node & Time</th>
                          <th className="p-2 border-r border-dashed border-[hsl(var(--grid-line))]">Latency Diff</th>
                          <th className="p-2">Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {Array.from({ length: maxSteps }).map((_, idx) => {
                          const logA = runA.logs[idx];
                          const logB = runB.logs[idx];
                          const diff = (logB?.ms || 0) - (logA?.ms || 0);
                          const isExpanded = expandedStepIndex === idx;

                          return (
                            <tr
                              key={idx}
                              className={`border-b border-dotted border-[hsl(var(--grid-line))] ${
                                idx % 2 === 0 ? "bg-[hsl(var(--paper))]" : "bg-[hsl(var(--ink)/0.01)]"
                              }`}
                            >
                              <td className="p-2 font-bold border-r border-dashed border-[hsl(var(--grid-line))]">
                                #{idx + 1}
                              </td>
                              <td className="p-2 border-r border-dashed border-[hsl(var(--grid-line))]">
                                {logA ? (
                                  <div>
                                    <span className="font-semibold">{logA.name}</span>{" "}
                                    <span className="text-[8px] uppercase tracking-wider text-[hsl(var(--ink-faint))]">
                                      ({logA.kind})
                                    </span>
                                    <div className="text-[9px] text-[hsl(var(--ink-soft))]">{logA.ms}ms</div>
                                  </div>
                                ) : (
                                  <span className="text-[hsl(var(--ink-faint))]">-</span>
                                )}
                              </td>
                              <td className="p-2 border-r border-dashed border-[hsl(var(--grid-line))]">
                                {logB ? (
                                  <div>
                                    <span className="font-semibold">{logB.name}</span>{" "}
                                    <span className="text-[8px] uppercase tracking-wider text-[hsl(var(--ink-faint))]">
                                      ({logB.kind})
                                    </span>
                                    <div className="text-[9px] text-[hsl(var(--ink-soft))]">{logB.ms}ms</div>
                                  </div>
                                ) : (
                                  <span className="text-[hsl(var(--ink-faint))]">-</span>
                                )}
                              </td>
                              <td className="p-2 border-r border-dashed border-[hsl(var(--grid-line))] font-semibold">
                                {logA && logB ? (
                                  <span className={diff <= 0 ? "text-emerald-600" : "text-[hsl(var(--issue))]"}>
                                    {diff > 0 ? `+${diff}ms` : `${diff}ms`}
                                  </span>
                                ) : (
                                  "-"
                                )}
                              </td>
                              <td className="p-2">
                                <button
                                  onClick={() => setExpandedStepIndex(isExpanded ? null : idx)}
                                  className="text-[9px] uppercase tracking-wider font-semibold text-[hsl(var(--edge-selected))] hover:underline"
                                >
                                  {isExpanded ? "Hide Outputs" : "Compare Outputs"}
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  {/* Expanded Step Output Details */}
                  {expandedStepIndex !== null && (
                    <div className="p-3 border border-dashed border-[hsl(var(--grid-line))] bg-[hsl(var(--ink)/0.02)] space-y-2">
                      <div className="font-bold text-[10px] uppercase tracking-wider text-[hsl(var(--ink))]">
                        Step #{expandedStepIndex + 1} Output Inspection
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <div>
                          <div className="text-[9px] uppercase font-semibold text-[hsl(var(--ink-faint))] mb-1">
                            Run A Step Output
                          </div>
                          <pre className="p-2 bg-[hsl(var(--paper))] border border-dashed border-[hsl(var(--grid-line))] overflow-auto max-h-40 text-[9px] whitespace-pre-wrap">
                            {JSON.stringify(runA.logs[expandedStepIndex]?.output ?? "N/A", null, 2)}
                          </pre>
                        </div>
                        <div>
                          <div className="text-[9px] uppercase font-semibold text-[hsl(var(--ink-faint))] mb-1">
                            Run B Step Output
                          </div>
                          <pre className="p-2 bg-[hsl(var(--paper))] border border-dashed border-[hsl(var(--grid-line))] overflow-auto max-h-40 text-[9px] whitespace-pre-wrap">
                            {JSON.stringify(runB.logs[expandedStepIndex]?.output ?? "N/A", null, 2)}
                          </pre>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
