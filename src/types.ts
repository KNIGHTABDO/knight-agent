export type PaneStatus = "idle" | "busy" | "exited";

export interface AgentInfo {
  name: string; // "claude" | "grok" | "codex" | ...
  path: string;
}

export interface Pane {
  id: string;
  workspaceId: string;
  /** Friendly personified name, e.g. "Eve" */
  name: string;
  /** Agent CLI launched in this pane, or null for plain shell */
  agent: string | null;
  cwd: string;
  status: PaneStatus;
  /** Grid span weight for resizing (fr units), default 1 */
  colWeight: number;
  rowWeight: number;
  /** Sent prompt history, newest last, capped at 50. Serialized. */
  history: string[];
}

export interface Workspace {
  id: string;
  name: string;
  /** Absolute bound directory path */
  path: string;
  /** True when a pane produced output while workspace inactive */
  hasActivity: boolean;
}

export interface SessionSnapshot {
  workspaces: Workspace[];
  panes: Array<Omit<Pane, "status">>;
  activeWorkspaceId: string | null;
}
