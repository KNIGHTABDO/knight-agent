import { useEffect, useRef, useState } from "react";
import "./theme.css";
import "./App.css";
import Sidebar from "./components/Sidebar";
import StatusBar from "./components/StatusBar";
import WorkspaceGrid from "./components/WorkspaceGrid";
import { useStore } from "./state/store";
import { destroyPane } from "./hooks/useTerminal";
import { detectAgents, loadSession, saveSession } from "./lib/pty";
import type { SessionSnapshot } from "./types";

const MAX_PANES = 12;

function BroadcastToggle() {
  const broadcast = useStore((s) => s.broadcast);
  const activeId = useStore((s) => s.activeWorkspaceId);

  if (!activeId) return null;

  return (
    <button
      className={`app-broadcast-btn${broadcast ? " app-broadcast-btn-on" : ""}`}
      title="Send prompts to all panes in this workspace"
      onClick={() => useStore.getState().toggleBroadcast()}
    >
      ⇶ Broadcast
    </button>
  );
}

function AddPaneButton() {
  const [open, setOpen] = useState(false);
  const agents = useStore((s) => s.availableAgents);
  const activeId = useStore((s) => s.activeWorkspaceId);
  const paneCount = useStore((s) => s.panes).filter(
    (p) => p.workspaceId === activeId
  ).length;
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    window.addEventListener("mousedown", close);
    return () => window.removeEventListener("mousedown", close);
  }, [open]);

  if (!activeId) return null;
  const add = (agent: string | null) => {
    useStore.getState().addPane(activeId, agent);
    setOpen(false);
  };

  return (
    <div className="app-addpane" ref={ref}>
      <button
        className="app-addpane-btn"
        disabled={paneCount >= MAX_PANES}
        title="Spawn terminal"
        onClick={() => setOpen((o) => !o)}
      >
        + Terminal
      </button>
      {open && (
        <div className="app-addpane-menu">
          <button onClick={() => add(null)}>Plain shell</button>
          {agents.map((a) => (
            <button key={a.name} onClick={() => add(a.name)}>
              {a.name}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export default function App() {
  const activeWs = useStore((s) =>
    s.workspaces.find((w) => w.id === s.activeWorkspaceId)
  );
  const [ready, setReady] = useState(false);

  // Boot: detect agents + rehydrate session.
  useEffect(() => {
    (async () => {
      try {
        const agents = await detectAgents();
        useStore.getState().setAvailableAgents(agents);
      } catch (err) {
        console.error("detect_agents failed:", err);
      }
      try {
        const raw = await loadSession();
        if (raw) useStore.getState().hydrate(JSON.parse(raw) as SessionSnapshot);
      } catch (err) {
        console.error("session load failed:", err);
      }
      setReady(true);
    })();
  }, []);

  // Debounced autosave on any state change.
  useEffect(() => {
    if (!ready) return;
    let timer: ReturnType<typeof setTimeout>;
    const unsub = useStore.subscribe(() => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        saveSession(JSON.stringify(useStore.getState().snapshot())).catch((err) =>
          console.error("session save failed:", err)
        );
      }, 500);
    });
    return () => {
      clearTimeout(timer);
      unsub();
    };
  }, [ready]);

  // Pane close requests from PaneHeader.
  useEffect(() => {
    const onClose = (e: Event) => {
      const id = (e as CustomEvent<string>).detail;
      destroyPane(id);
      useStore.getState().removePane(id);
    };
    window.addEventListener("pane-close", onClose);
    return () => window.removeEventListener("pane-close", onClose);
  }, []);

  if (!ready) return <div className="app-loading">Loading…</div>;

  return (
    <div className="app-root">
      <div className="app-main">
        <Sidebar />
        <div className="app-content">
          <div className="app-toolbar">
            <span className="app-toolbar-title">
              {activeWs ? activeWs.name : "BridgeSpace"}
            </span>
            {activeWs && (
              <span className="app-toolbar-path" title={activeWs.path}>
                {activeWs.path}
              </span>
            )}
            <div className="app-toolbar-spacer" />
            <BroadcastToggle />
            <AddPaneButton />
          </div>
          <WorkspaceGrid />
        </div>
      </div>
      <StatusBar />
    </div>
  );
}
