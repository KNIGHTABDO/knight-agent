import { useState } from "react";
import { useStore } from "../state/store";
import NewWorkspaceModal from "./NewWorkspaceModal";
import "./sidebar.css";

function FolderIcon() {
  return (
    <svg
      className="sb-icon"
      width="16"
      height="16"
      viewBox="0 0 16 16"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path
        d="M1.5 3.5C1.5 2.94772 1.94772 2.5 2.5 2.5H6L7.5 4H13.5C14.0523 4 14.5 4.44772 14.5 5V12C14.5 12.5523 14.0523 13 13.5 13H2.5C1.94772 13 1.5 12.5523 1.5 12V3.5Z"
        stroke="currentColor"
        strokeWidth="1.2"
      />
    </svg>
  );
}

export default function Sidebar() {
  const workspaces = useStore((s) => s.workspaces);
  const panes = useStore((s) => s.panes);
  const activeWorkspaceId = useStore((s) => s.activeWorkspaceId);
  const setActiveWorkspace = useStore((s) => s.setActiveWorkspace);
  const removeWorkspace = useStore((s) => s.removeWorkspace);

  const [modalOpen, setModalOpen] = useState(false);

  return (
    <div className="sb-container">
      <div className="sb-header">
        <span className="sb-label">Workspaces</span>
        <button
          className="sb-add-btn"
          onClick={() => setModalOpen(true)}
          aria-label="New workspace"
        >
          +
        </button>
      </div>

      {workspaces.length === 0 ? (
        <div className="sb-empty">
          <span>No workspaces yet</span>
          <button className="sb-empty-create" onClick={() => setModalOpen(true)}>
            Create workspace
          </button>
        </div>
      ) : (
        <div className="sb-list">
          {workspaces.map((ws) => {
            const count = panes.filter((p) => p.workspaceId === ws.id).length;
            const isActive = ws.id === activeWorkspaceId;
            const badgeClass = ws.hasActivity
              ? "sb-badge sb-badge-activity pulse"
              : count > 0
              ? "sb-badge sb-badge-active"
              : "sb-badge";
            return (
              <div
                key={ws.id}
                className={`sb-item${isActive ? " active" : ""}`}
                onClick={() => setActiveWorkspace(ws.id)}
              >
                <FolderIcon />
                <span className="sb-name" title={ws.name}>
                  {ws.name}
                </span>
                <span className={badgeClass}>{count}</span>
                <button
                  className="sb-close"
                  aria-label="Close workspace"
                  onClick={(e) => {
                    e.stopPropagation();
                    removeWorkspace(ws.id);
                  }}
                >
                  ×
                </button>
              </div>
            );
          })}
        </div>
      )}

      <NewWorkspaceModal open={modalOpen} onClose={() => setModalOpen(false)} />
    </div>
  );
}
