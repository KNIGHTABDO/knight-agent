import React, { useCallback, useMemo, useRef } from "react";
import { useStore } from "../state/store";
import type { Pane } from "../types";
import TerminalPane from "./TerminalPane";
import "./grid.css";

const MIN_WEIGHT = 0.3;
const MAX_WEIGHT = 3;

function clamp(v: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, v));
}

/** Pure function computing the (cols, rows) grid shape for n panes. */
export function gridShape(n: number): { cols: number; rows: number } {
  if (n <= 0) return { cols: 0, rows: 0 };
  if (n === 1) return { cols: 1, rows: 1 };
  if (n === 2) return { cols: 2, rows: 1 };
  if (n === 3) return { cols: 3, rows: 1 };
  if (n === 4) return { cols: 2, rows: 2 };
  if (n <= 6) return { cols: 3, rows: 2 };
  if (n <= 8) return { cols: 4, rows: 2 };
  if (n === 9) return { cols: 3, rows: 3 };
  if (n <= 12) return { cols: 4, rows: 3 };
  const cols = Math.ceil(Math.sqrt(n));
  const rows = Math.ceil(n / cols);
  return { cols, rows };
}

/** Cumulative fraction positions (0..1) for a list of fr weights, including 0 and 1 endpoints. */
function cumulativeFractions(weights: number[]): number[] {
  const total = weights.reduce((a, b) => a + b, 0) || 1;
  const out: number[] = [0];
  let acc = 0;
  for (const w of weights) {
    acc += w;
    out.push(acc / total);
  }
  return out;
}

interface DragState {
  kind: "col" | "row";
  index: number; // boundary index: between weights[index] and weights[index+1]
  startPos: number; // clientX or clientY at drag start
  startWeights: [number, number];
  containerSize: number; // px width or height at drag start
  totalWeight: number;
}

export default function WorkspaceGrid() {
  const panes = useStore((s) => s.panes);
  const activeId = useStore((s) => s.activeWorkspaceId);
  const maximizedId = useStore((s) => s.maximizedPaneId);
  const setPaneWeights = useStore((s) => s.setPaneWeights);

  const containerRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<DragState | null>(null);

  const wsPanes = useMemo(
    () => panes.filter((p) => p.workspaceId === activeId),
    [panes, activeId]
  );

  const shape = useMemo(() => gridShape(wsPanes.length), [wsPanes.length]);

  const colWeights = useMemo(() => {
    const weights = new Array(shape.cols).fill(1);
    wsPanes.forEach((p, idx) => {
      const col = idx % shape.cols;
      weights[col] = Math.max(weights[col], p.colWeight || 1);
    });
    return weights;
  }, [wsPanes, shape.cols]);

  const rowWeights = useMemo(() => {
    const weights = new Array(shape.rows).fill(1);
    wsPanes.forEach((p, idx) => {
      const row = Math.floor(idx / shape.cols);
      weights[row] = Math.max(weights[row], p.rowWeight || 1);
    });
    return weights;
  }, [wsPanes, shape.cols, shape.rows]);

  const colFractions = useMemo(() => cumulativeFractions(colWeights), [colWeights]);
  const rowFractions = useMemo(() => cumulativeFractions(rowWeights), [rowWeights]);

  const stopDrag = useCallback((onMove: (e: MouseEvent) => void, onUp: () => void) => {
    window.removeEventListener("mousemove", onMove);
    window.removeEventListener("mouseup", onUp);
  }, []);

  const beginDrag = useCallback(
    (kind: "col" | "row", index: number, e: React.MouseEvent) => {
      const container = containerRef.current;
      if (!container) return;
      const rect = container.getBoundingClientRect();
      const weights = kind === "col" ? colWeights : rowWeights;
      const totalWeight = weights.reduce((a, b) => a + b, 0) || 1;
      const containerSize = kind === "col" ? rect.width : rect.height;
      const startPos = kind === "col" ? e.clientX : e.clientY;

      dragRef.current = {
        kind,
        index,
        startPos,
        startWeights: [weights[index], weights[index + 1]],
        containerSize,
        totalWeight,
      };

      const onMove = (moveEvent: MouseEvent) => {
        const drag = dragRef.current;
        if (!drag) return;
        const pos = drag.kind === "col" ? moveEvent.clientX : moveEvent.clientY;
        const deltaPx = pos - drag.startPos;
        const frDelta = (deltaPx / drag.containerSize) * drag.totalWeight;

        const newA = clamp(drag.startWeights[0] + frDelta, MIN_WEIGHT, MAX_WEIGHT);
        const newB = clamp(drag.startWeights[1] - frDelta, MIN_WEIGHT, MAX_WEIGHT);

        wsPanes.forEach((p, idx) => {
          const colIdx = idx % shape.cols;
          const rowIdx = Math.floor(idx / shape.cols);
          if (drag.kind === "col") {
            if (colIdx === drag.index) {
              setPaneWeights(p.id, newA, p.rowWeight);
            } else if (colIdx === drag.index + 1) {
              setPaneWeights(p.id, newB, p.rowWeight);
            }
          } else {
            if (rowIdx === drag.index) {
              setPaneWeights(p.id, p.colWeight, newA);
            } else if (rowIdx === drag.index + 1) {
              setPaneWeights(p.id, p.colWeight, newB);
            }
          }
        });
      };

      const onUp = () => {
        dragRef.current = null;
        stopDrag(onMove, onUp);
      };

      window.addEventListener("mousemove", onMove);
      window.addEventListener("mouseup", onUp);
    },
    [colWeights, rowWeights, wsPanes, shape.cols, setPaneWeights, stopDrag]
  );

  if (!activeId) {
    return (
      <div className="grid-workspace">
        <div className="grid-placeholder">Create a workspace to get started</div>
      </div>
    );
  }

  if (wsPanes.length === 0) {
    return (
      <div className="grid-workspace">
        <div className="grid-placeholder">No terminals — press + to spawn one</div>
      </div>
    );
  }

  const maximizedPane: Pane | undefined =
    maximizedId != null ? wsPanes.find((p) => p.id === maximizedId) : undefined;

  if (maximizedPane) {
    return (
      <div className="grid-workspace">
        <div className="grid-maximized">
          <TerminalPane key={maximizedPane.id} pane={maximizedPane} />
        </div>
      </div>
    );
  }

  const gridTemplateColumns = colWeights.map((w) => `${w}fr`).join(" ");
  const gridTemplateRows = rowWeights.map((w) => `${w}fr`).join(" ");

  return (
    <div className="grid-workspace">
      <div
        className="grid-container"
        ref={containerRef}
        style={{ gridTemplateColumns, gridTemplateRows }}
      >
        {wsPanes.map((p) => (
          <div className="grid-pane-cell" key={p.id}>
            <TerminalPane pane={p} />
          </div>
        ))}
      </div>
      <div className="grid-gutters">
        {colFractions.slice(1, -1).map((frac, i) => (
          <div
            key={`col-${i}`}
            className="grid-gutter grid-gutter-col"
            style={{ left: `${frac * 100}%` }}
            onMouseDown={(e) => beginDrag("col", i, e)}
          />
        ))}
        {rowFractions.slice(1, -1).map((frac, i) => (
          <div
            key={`row-${i}`}
            className="grid-gutter grid-gutter-row"
            style={{ top: `${frac * 100}%` }}
            onMouseDown={(e) => beginDrag("row", i, e)}
          />
        ))}
      </div>
    </div>
  );
}
