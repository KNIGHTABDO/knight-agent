import { create } from "zustand";
import type { AgentInfo, Pane, PaneStatus, SessionSnapshot, Workspace } from "../types";
import { nextName } from "../lib/names";

let counter = 0;
export function newId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${(counter++).toString(36)}`;
}

interface StoreState {
  workspaces: Workspace[];
  panes: Pane[];
  activeWorkspaceId: string | null;
  focusedPaneId: string | null;
  maximizedPaneId: string | null;
  availableAgents: AgentInfo[];
  /** When true, InputBar submits go to every pane in the active workspace. Not serialized. */
  broadcast: boolean;

  addWorkspace: (name: string, path: string) => Workspace;
  removeWorkspace: (id: string) => void;
  setActiveWorkspace: (id: string) => void;
  clearActivity: (workspaceId: string) => void;
  markActivity: (workspaceId: string) => void;

  addPane: (workspaceId: string, agent: string | null) => Pane;
  removePane: (id: string) => void;
  setFocusedPane: (id: string | null) => void;
  setMaximizedPane: (id: string | null) => void;
  setPaneStatus: (id: string, status: PaneStatus) => void;
  setPaneAgent: (id: string, agent: string | null) => void;
  renamePane: (id: string, name: string) => void;
  pushHistory: (id: string, text: string) => void;
  toggleBroadcast: () => void;
  setAvailableAgents: (agents: AgentInfo[]) => void;

  /** For grid drag-resize: adjust fr weights */
  setPaneWeights: (id: string, colWeight: number, rowWeight: number) => void;

  snapshot: () => SessionSnapshot;
  hydrate: (snap: SessionSnapshot) => void;
}

export const useStore = create<StoreState>((set, get) => ({
  workspaces: [],
  panes: [],
  activeWorkspaceId: null,
  focusedPaneId: null,
  maximizedPaneId: null,
  availableAgents: [],
  broadcast: false,

  addWorkspace: (name, path) => {
    const ws: Workspace = { id: newId("ws"), name, path, hasActivity: false };
    set((s) => ({
      workspaces: [...s.workspaces, ws],
      activeWorkspaceId: ws.id,
    }));
    return ws;
  },

  removeWorkspace: (id) =>
    set((s) => {
      const workspaces = s.workspaces.filter((w) => w.id !== id);
      return {
        workspaces,
        panes: s.panes.filter((p) => p.workspaceId !== id),
        activeWorkspaceId:
          s.activeWorkspaceId === id ? workspaces[0]?.id ?? null : s.activeWorkspaceId,
      };
    }),

  setActiveWorkspace: (id) =>
    set((s) => ({
      activeWorkspaceId: id,
      workspaces: s.workspaces.map((w) =>
        w.id === id ? { ...w, hasActivity: false } : w
      ),
      focusedPaneId: null,
      maximizedPaneId: null,
    })),

  clearActivity: (workspaceId) =>
    set((s) => ({
      workspaces: s.workspaces.map((w) =>
        w.id === workspaceId ? { ...w, hasActivity: false } : w
      ),
    })),

  markActivity: (workspaceId) =>
    set((s) =>
      s.activeWorkspaceId === workspaceId
        ? {}
        : {
            workspaces: s.workspaces.map((w) =>
              w.id === workspaceId ? { ...w, hasActivity: true } : w
            ),
          }
    ),

  addPane: (workspaceId, agent) => {
    const s = get();
    const ws = s.workspaces.find((w) => w.id === workspaceId);
    if (!ws) throw new Error(`no workspace ${workspaceId}`);
    const pane: Pane = {
      id: newId("pane"),
      workspaceId,
      name: nextName(s.panes.map((p) => p.name)),
      agent,
      cwd: ws.path,
      status: "idle",
      colWeight: 1,
      rowWeight: 1,
      history: [],
    };
    set((st) => ({ panes: [...st.panes, pane], focusedPaneId: pane.id }));
    return pane;
  },

  removePane: (id) =>
    set((s) => ({
      panes: s.panes.filter((p) => p.id !== id),
      focusedPaneId: s.focusedPaneId === id ? null : s.focusedPaneId,
      maximizedPaneId: s.maximizedPaneId === id ? null : s.maximizedPaneId,
    })),

  setFocusedPane: (id) => set({ focusedPaneId: id }),
  setMaximizedPane: (id) => set({ maximizedPaneId: id }),

  setPaneStatus: (id, status) =>
    set((s) => ({
      panes: s.panes.map((p) => (p.id === id ? { ...p, status } : p)),
    })),

  setPaneAgent: (id, agent) =>
    set((s) => ({
      panes: s.panes.map((p) => (p.id === id ? { ...p, agent } : p)),
    })),

  setAvailableAgents: (agents) => set({ availableAgents: agents }),

  renamePane: (id, name) =>
    set((s) => ({
      panes: s.panes.map((p) => (p.id === id ? { ...p, name } : p)),
    })),

  pushHistory: (id, text) =>
    set((s) => ({
      panes: s.panes.map((p) =>
        p.id === id ? { ...p, history: [...p.history, text].slice(-50) } : p
      ),
    })),

  toggleBroadcast: () => set((s) => ({ broadcast: !s.broadcast })),

  setPaneWeights: (id, colWeight, rowWeight) =>
    set((s) => ({
      panes: s.panes.map((p) => (p.id === id ? { ...p, colWeight, rowWeight } : p)),
    })),

  snapshot: () => {
    const s = get();
    return {
      workspaces: s.workspaces.map((w) => ({ ...w, hasActivity: false })),
      panes: s.panes.map(({ status: _status, ...rest }) => rest),
      activeWorkspaceId: s.activeWorkspaceId,
    };
  },

  hydrate: (snap) =>
    set({
      workspaces: snap.workspaces,
      panes: snap.panes.map((p) => ({
        ...p,
        history: p.history ?? [],
        status: "idle" as PaneStatus,
      })),
      activeWorkspaceId: snap.activeWorkspaceId ?? snap.workspaces[0]?.id ?? null,
    }),
}));

/** Panes of the active workspace, in insertion order. */
export function useActivePanes(): Pane[] {
  return useStore((s) => s.panes).filter(
    (p) => p.workspaceId === useStore.getState().activeWorkspaceId
  );
}
