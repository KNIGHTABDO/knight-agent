import { useEffect, useRef, useState } from "react";
import type { Pane } from "../types";
import { useStore } from "../state/store";

interface PaneHeaderProps {
  pane: Pane;
}

const STATUS_COLOR: Record<Pane["status"], string> = {
  idle: "var(--green)",
  busy: "var(--blue)",
  exited: "var(--red)",
};

export default function PaneHeader({ pane }: PaneHeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [renaming, setRenaming] = useState(false);
  const [nameDraft, setNameDraft] = useState(pane.name);
  const maximizedPaneId = useStore((s) => s.maximizedPaneId);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const nameInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!menuOpen) return;
    function onOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", onOutside);
    return () => document.removeEventListener("mousedown", onOutside);
  }, [menuOpen]);

  function handleCopyPath() {
    void navigator.clipboard.writeText(pane.cwd);
    setMenuOpen(false);
  }

  function handleRename() {
    setNameDraft(pane.name);
    setRenaming(true);
    setMenuOpen(false);
  }

  function commitRename() {
    const trimmed = nameDraft.trim();
    if (trimmed) {
      useStore.getState().renamePane(pane.id, trimmed);
    }
    setRenaming(false);
  }

  function cancelRename() {
    setNameDraft(pane.name);
    setRenaming(false);
  }

  function handleClone() {
    useStore.getState().addPane(pane.workspaceId, pane.agent);
    setMenuOpen(false);
  }

  function handleMaximize() {
    useStore.getState().setMaximizedPane(maximizedPaneId === pane.id ? null : pane.id);
  }

  function handleSplit() {
    useStore.getState().addPane(pane.workspaceId, pane.agent);
  }

  function handleClose() {
    window.dispatchEvent(new CustomEvent("pane-close", { detail: pane.id }));
  }

  return (
    <div className="pane-header">
      <div className="pane-header-left">
        <span
          className={`pane-status-dot${pane.status === "busy" ? " pulse" : ""}`}
          style={{ background: STATUS_COLOR[pane.status] }}
        />
        {renaming ? (
          <input
            ref={nameInputRef}
            type="text"
            className="pane-header-name-input"
            value={nameDraft}
            autoFocus
            onFocus={(e) => e.currentTarget.select()}
            onChange={(e) => setNameDraft(e.target.value)}
            onKeyDown={(e) => {
              e.stopPropagation();
              if (e.key === "Enter") {
                commitRename();
              } else if (e.key === "Escape") {
                cancelRename();
              }
            }}
            onKeyUp={(e) => e.stopPropagation()}
            onKeyPress={(e) => e.stopPropagation()}
            onBlur={commitRename}
          />
        ) : (
          <span className="pane-header-name">{pane.name}</span>
        )}
        <span className="pane-agent-tag">{pane.agent ?? "shell"}</span>
      </div>
      <div className="pane-header-right">
        <div className="pane-header-menu-wrap" ref={menuRef}>
          <button
            type="button"
            className="pane-ghost-btn"
            title="options"
            onClick={() => setMenuOpen((v) => !v)}
          >
            &#8943;
          </button>
          {menuOpen && (
            <div className="pane-dropdown">
              <button type="button" className="pane-dropdown-item" onClick={handleRename}>
                Rename
              </button>
              <button type="button" className="pane-dropdown-item" onClick={handleCopyPath}>
                Copy path
              </button>
              <button type="button" className="pane-dropdown-item" onClick={handleClone}>
                Clone agent
              </button>
              <button type="button" className="pane-dropdown-item pane-dropdown-disabled" disabled>
                View logs
              </button>
            </div>
          )}
        </div>
        <button type="button" className="pane-ghost-btn" title="maximize" onClick={handleMaximize}>
          &#10530;
        </button>
        <button type="button" className="pane-ghost-btn" title="split" onClick={handleSplit}>
          &#9707;
        </button>
        <button type="button" className="pane-ghost-btn" title="close" onClick={handleClose}>
          &#10005;
        </button>
      </div>
    </div>
  );
}
