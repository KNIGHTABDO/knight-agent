import { useEffect } from "react";
import { Terminal } from "@xterm/xterm";
import { FitAddon } from "@xterm/addon-fit";
import { WebglAddon } from "@xterm/addon-webgl";
import "@xterm/xterm/css/xterm.css";
import { killPty, onPtyExit, onPtyOutput, resizePty, spawnPty, writePty } from "../lib/pty";
import { useStore } from "../state/store";
import type { Pane } from "../types";

const dec = new TextDecoder();
const BUSY_MS = 1500;

interface TermEntry {
  term: Terminal;
  fit: FitAddon;
  /** Detachable host element; survives React unmounts so scrollback persists. */
  host: HTMLDivElement;
  unsubs: Array<() => void>;
}

const cache = new Map<string, Promise<TermEntry>>();

async function createEntry(pane: Pane): Promise<TermEntry> {
  const host = document.createElement("div");
  host.style.width = "100%";
  host.style.height = "100%";

  const term = new Terminal({
    scrollback: 2000,
    fontFamily: '"Cascadia Code", "Cascadia Mono", Consolas, monospace',
    fontSize: 13,
    cursorBlink: true,
    allowProposedApi: true,
    theme: {
      background: "#0d0d10",
      foreground: "#e8e8ec",
      cursor: "#ff8c00",
      selectionBackground: "rgba(255,140,0,0.3)",
    },
  });
  const fit = new FitAddon();
  term.loadAddon(fit);
  term.open(host);
  try {
    term.loadAddon(new WebglAddon());
  } catch {
    // WebGL unavailable — DOM renderer fallback.
  }

  const entry: TermEntry = { term, fit, host, unsubs: [] };

  const { setPaneStatus, markActivity } = useStore.getState();
  let busyTimer: ReturnType<typeof setTimeout> | undefined;
  let exited = false;

  const dataSub = term.onData((data) => {
    writePty(pane.id, data).catch(() => {});
  });
  entry.unsubs.push(() => dataSub.dispose());

  try {
    await spawnPty(pane.id, pane.cwd, Math.max(term.cols, 2), Math.max(term.rows, 2));
  } catch (err) {
    term.writeln(`\x1b[31mFailed to start shell: ${err}\x1b[0m`);
    setPaneStatus(pane.id, "exited");
    return entry;
  }

  entry.unsubs.push(
    await onPtyOutput(pane.id, (bytes) => {
      term.write(dec.decode(bytes, { stream: true }));
      if (exited) return;
      setPaneStatus(pane.id, "busy");
      markActivity(pane.workspaceId);
      clearTimeout(busyTimer);
      busyTimer = setTimeout(() => setPaneStatus(pane.id, "idle"), BUSY_MS);
    }),
    await onPtyExit(pane.id, (code) => {
      exited = true;
      clearTimeout(busyTimer);
      setPaneStatus(pane.id, "exited");
      term.writeln(`\r\n\x1b[31m[process exited${code != null ? ` (${code})` : ""}]\x1b[0m`);
    }),
    () => clearTimeout(busyTimer)
  );

  if (pane.agent) await writePty(pane.id, `${pane.agent}\r`).catch(() => {});
  return entry;
}

/**
 * Attaches a cached xterm.js terminal to `mountRef`. The Terminal + PTY are
 * created once per pane id and survive React unmounts (workspace switches,
 * maximize) — only destroyPane() tears them down.
 */
export function useTerminal(
  pane: Pane,
  mountRef: React.RefObject<HTMLDivElement | null>,
  gen = 0
) {
  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;
    let cancelled = false;
    let ro: ResizeObserver | undefined;
    let attached: TermEntry | undefined;

    // Synchronous get-or-create dodges StrictMode double-mount races.
    let pending = cache.get(pane.id);
    if (!pending) {
      pending = createEntry(pane);
      cache.set(pane.id, pending);
    }

    (async () => {
      const entry = await pending!;
      if (cancelled) return;
      attached = entry;

      el.appendChild(entry.host);
      const { term, fit } = entry;
      const doFit = () => {
        if (el.clientWidth < 20 || el.clientHeight < 20) return;
        fit.fit();
        resizePty(pane.id, Math.max(term.cols, 2), Math.max(term.rows, 2)).catch(() => {});
      };
      doFit();
      ro = new ResizeObserver(doFit);
      ro.observe(el);
    })();

    return () => {
      cancelled = true;
      ro?.disconnect();
      if (attached && attached.host.parentElement === el) el.removeChild(attached.host);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pane.id, gen]);
}

/** Focus the xterm of a pane (no-op if it isn't created yet). */
export function focusTerminal(id: string): void {
  cache.get(id)?.then((e) => e.term.focus()).catch(() => {});
}

/** Kill PTY, dispose terminal, forget cache (user closed the pane). */
export async function destroyPane(id: string): Promise<void> {
  const pending = cache.get(id);
  cache.delete(id);
  if (pending) {
    const entry = await pending.catch(() => undefined);
    if (entry) {
      entry.unsubs.forEach((u) => u());
      entry.term.dispose();
    }
  }
  await killPty(id).catch(() => {});
}
