import { useRef, useState } from "react";
import type { Pane } from "../types";
import { useStore } from "../state/store";
import { destroyPane, useTerminal } from "../hooks/useTerminal";
import PaneHeader from "./PaneHeader";
import StatusRobot from "./StatusRobot";
import InputBar from "./InputBar";
import "./pane.css";

interface TerminalPaneProps {
  pane: Pane;
}

function truncateFromLeft(path: string, max = 40): string {
  if (path.length <= max) return path;
  return `…${path.slice(path.length - max + 1)}`;
}

function capitalize(s: string): string {
  return s.length === 0 ? s : s[0].toUpperCase() + s.slice(1);
}

export default function TerminalPane({ pane }: TerminalPaneProps) {
  const focused = useStore((s) => s.focusedPaneId) === pane.id;
  const broadcast = useStore((s) => s.broadcast);
  const mountRef = useRef<HTMLDivElement>(null);
  const [gen, setGen] = useState(0);
  useTerminal(pane, mountRef, gen);

  function handleMouseDown() {
    useStore.getState().setFocusedPane(pane.id);
  }

  async function restart() {
    await destroyPane(pane.id);
    useStore.getState().setPaneStatus(pane.id, "idle");
    setGen((g) => g + 1);
  }

  return (
    <div
      className={`pane-card${focused ? " pane-card-focused" : ""}`}
      onMouseDown={handleMouseDown}
    >
      <PaneHeader pane={pane} />
      <div className="pane-meta-strip">
        <StatusRobot status={pane.status} name={pane.name} />
        <div className="pane-meta-lines">
          <div className="pane-meta-agent">
            {pane.agent ? capitalize(pane.agent) : "Shell"}{" "}
            <span className="pane-meta-dim">CLI agent</span>
          </div>
          <div className="pane-meta-cwd pane-meta-dim" title={pane.cwd}>
            {truncateFromLeft(pane.cwd)}
          </div>
        </div>
      </div>
      <div className="pane-term-wrap">
        <div className="pane-term-mount" data-pane-id={pane.id} ref={mountRef} />
        {pane.status === "exited" && (
          <div className="pane-restart-overlay">
            <button className="pane-restart-btn" onClick={() => void restart()}>
              ⟳ Restart {pane.agent ?? "shell"}
            </button>
          </div>
        )}
      </div>
      <InputBar pane={pane} />
      <div className="pane-footer">
        <span
          className="pane-footer-hint"
          style={broadcast ? { color: "var(--focus)" } : undefined}
        >
          {broadcast
            ? "⇶ broadcast on — prompt goes to all panes"
            : "auto mode on (shift+tab to cycle) — for agents"}
        </span>
        <span className="pane-effort-chip">
          <span className="pane-effort-dot" />
          high / effort
        </span>
      </div>
    </div>
  );
}
