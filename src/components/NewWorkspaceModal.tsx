import { useEffect, useState } from "react";
import { open as openDialog } from "@tauri-apps/plugin-dialog";
import { useStore } from "../state/store";

interface NewWorkspaceModalProps {
  open: boolean;
  onClose: () => void;
}

export default function NewWorkspaceModal({ open, onClose }: NewWorkspaceModalProps) {
  const [name, setName] = useState("");
  const [path, setPath] = useState("");

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const reset = () => {
    setName("");
    setPath("");
  };

  const handleClose = () => {
    reset();
    onClose();
  };

  const handleBrowse = async () => {
    const dir = await openDialog({ directory: true });
    if (typeof dir === "string") {
      setPath(dir);
      if (!name) {
        const segments = dir.split(/[\\/]/).filter(Boolean);
        const last = segments[segments.length - 1];
        if (last) setName(last);
      }
    }
  };

  const handleCreate = () => {
    if (!name || !path) return;
    useStore.getState().addWorkspace(name, path);
    reset();
    onClose();
  };

  const canCreate = Boolean(name && path);

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(0, 0, 0, 0.6)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 1000,
      }}
      onClick={handleClose}
    >
      <div
        style={{
          width: 420,
          background: "var(--bg-2)",
          border: "1px solid var(--border)",
          borderRadius: "var(--radius)",
          padding: 20,
          display: "flex",
          flexDirection: "column",
          gap: 14,
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ fontSize: 14, fontWeight: 700, color: "var(--text-0)" }}>
          New Workspace
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          <label style={{ fontSize: 12, color: "var(--text-1)" }}>Name</label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="my-project"
            style={{ padding: "7px 10px", fontSize: 13 }}
          />
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          <label style={{ fontSize: 12, color: "var(--text-1)" }}>Directory</label>
          <div style={{ display: "flex", gap: 8 }}>
            <input
              type="text"
              value={path}
              readOnly
              placeholder="No directory selected"
              style={{ flex: 1, padding: "7px 10px", fontSize: 13, color: "var(--text-1)" }}
            />
            <button
              onClick={handleBrowse}
              style={{
                padding: "7px 12px",
                fontSize: 12,
                borderRadius: "var(--radius-sm)",
                border: "1px solid var(--border)",
                color: "var(--text-0)",
                whiteSpace: "nowrap",
              }}
            >
              Browse…
            </button>
          </div>
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "flex-end",
            gap: 8,
            marginTop: 6,
          }}
        >
          <button
            onClick={handleClose}
            style={{
              padding: "7px 14px",
              fontSize: 12,
              borderRadius: "var(--radius-sm)",
              border: "1px solid var(--border)",
              color: "var(--text-0)",
            }}
          >
            Cancel
          </button>
          <button
            onClick={handleCreate}
            disabled={!canCreate}
            style={{
              padding: "7px 14px",
              fontSize: 12,
              fontWeight: 700,
              borderRadius: "var(--radius-sm)",
              border: "1px solid var(--focus)",
              background: canCreate ? "var(--focus)" : "var(--bg-3)",
              color: canCreate ? "#1a1000" : "var(--text-2)",
              cursor: canCreate ? "pointer" : "not-allowed",
            }}
          >
            Create
          </button>
        </div>
      </div>
    </div>
  );
}
