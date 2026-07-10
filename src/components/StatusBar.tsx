import { useStore } from "../state/store";

export default function StatusBar() {
  const workspaces = useStore((s) => s.workspaces);
  const panes = useStore((s) => s.panes);
  const activeWorkspaceId = useStore((s) => s.activeWorkspaceId);

  const activeWorkspace = workspaces.find((w) => w.id === activeWorkspaceId) ?? null;
  const activePanes = panes.filter((p) => p.workspaceId === activeWorkspaceId);
  const exitedCount = activePanes.filter((p) => p.status === "exited").length;
  const allHealthy = exitedCount === 0;

  return (
    <div
      style={{
        width: "100%",
        height: 28,
        background: "var(--bg-1)",
        borderTop: "1px solid var(--border)",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        padding: "0 12px",
        fontSize: 12,
        color: "var(--text-1)",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
        <span style={{ color: "var(--text-0)", fontWeight: 600 }}>
          {activeWorkspace ? activeWorkspace.name : "No workspace"}
        </span>
        <span>· {activePanes.length} agents active</span>
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <span style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <span style={{ color: allHealthy ? "var(--green)" : "var(--red)" }}>●</span>
          {allHealthy
            ? "All terminals healthy"
            : `${exitedCount} terminal${exitedCount === 1 ? "" : "s"} exited`}
        </span>
        <span style={{ color: "var(--border)" }}>|</span>
        <span>Theme: Dark+</span>
      </div>
    </div>
  );
}
