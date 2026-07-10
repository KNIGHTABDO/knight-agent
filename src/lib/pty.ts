import { invoke } from "@tauri-apps/api/core";
import { listen, type UnlistenFn } from "@tauri-apps/api/event";
import type { AgentInfo } from "../types";

const enc = new TextEncoder();

function b64encode(s: string): string {
  const bytes = enc.encode(s);
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin);
}

export function b64decode(b64: string): Uint8Array {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

export async function spawnPty(
  id: string,
  cwd: string,
  cols: number,
  rows: number,
  shell?: string
): Promise<void> {
  await invoke("spawn_pty", { id, cwd, shell: shell ?? null, cols, rows });
}

export async function writePty(id: string, data: string): Promise<void> {
  await invoke("write_pty", { id, data: b64encode(data) });
}

/**
 * Send a prompt line to a TUI agent: text first, then CR after a short delay.
 * Sending "text\r" as one chunk makes some composers (codex) treat the CR as
 * pasted newline instead of submit.
 */
export async function sendPrompt(id: string, text: string): Promise<void> {
  await writePty(id, text);
  await new Promise((r) => setTimeout(r, 75));
  await writePty(id, "\r");
}

export async function resizePty(id: string, cols: number, rows: number): Promise<void> {
  await invoke("resize_pty", { id, cols, rows });
}

export async function killPty(id: string): Promise<void> {
  await invoke("kill_pty", { id });
}

export async function detectAgents(): Promise<AgentInfo[]> {
  return invoke("detect_agents");
}

export async function saveSession(json: string): Promise<void> {
  await invoke("save_session", { json });
}

export async function loadSession(): Promise<string | null> {
  return invoke("load_session");
}

/** Subscribe to raw output bytes of a pane. Returns unlisten fn. */
export function onPtyOutput(
  id: string,
  cb: (bytes: Uint8Array) => void
): Promise<UnlistenFn> {
  return listen<{ id: string; data: string }>(`pty-output:${id}`, (e) =>
    cb(b64decode(e.payload.data))
  );
}

export function onPtyExit(
  id: string,
  cb: (code: number | null) => void
): Promise<UnlistenFn> {
  return listen<{ id: string; code: number | null }>(`pty-exit:${id}`, (e) =>
    cb(e.payload.code)
  );
}
