import { useEffect, useRef } from "react";
import { Terminal } from "@xterm/xterm";
import { FitAddon } from "@xterm/addon-fit";
import { WebglAddon } from "@xterm/addon-webgl";
import "@xterm/xterm/css/xterm.css";
import { killPty, onPtyExit, onPtyOutput, resizePty, spawnPty, writePty } from "../lib/pty";
import { useStore } from "../state/store";
import type { Pane } from "../types";

const dec = new TextDecoder();
const spawned = new Set<string>();
const BUSY_MS = 1500;

/**
 * Attaches an xterm.js terminal to `mountRef`, spawns the PTY on first mount
 * (surviving React strict re-mounts via the module-level `spawned` set),
 * streams I/O, tracks busy/idle/exited status, and resizes with the pane.
 */
export function useTerminal(pane: Pane, mountRef: React.RefObject<HTMLDivElement | null>) {
  const termRef = useRef<Terminal | null>(null);

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;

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
    termRef.current = term;
    const fit = new FitAddon();
    term.loadAddon(fit);
    term.open(el);
    try {
      term.loadAddon(new WebglAddon());
    } catch {
      // WebGL unavailable — canvas renderer fallback is automatic.
    }
    fit.fit();

    const { setPaneStatus, markActivity } = useStore.getState();
    let busyTimer: ReturnType<typeof setTimeout> | undefined;
    let exited = false;

    const unsubs: Array<() => void> = [];
    let disposed = false;

    (async () => {
      const cols = Math.max(term.cols, 2);
      const rows = Math.max(term.rows, 2);

      if (!spawned.has(pane.id)) {
        spawned.add(pane.id);
        try {
          await spawnPty(pane.id, pane.cwd, cols, rows);
          if (pane.agent) await writePty(pane.id, `${pane.agent}\r`);
        } catch (err) {
          spawned.delete(pane.id);
          term.writeln(`\x1b[31mFailed to start shell: ${err}\x1b[0m`);
          setPaneStatus(pane.id, "exited");
          return;
        }
      } else {
        // Re-mount (workspace switch): sync PTY size to this new terminal.
        resizePty(pane.id, cols, rows).catch(() => {});
      }

      const un1 = await onPtyOutput(pane.id, (bytes) => {
        term.write(dec.decode(bytes, { stream: true }));
        if (exited) return;
        setPaneStatus(pane.id, "busy");
        markActivity(pane.workspaceId);
        clearTimeout(busyTimer);
        busyTimer = setTimeout(() => setPaneStatus(pane.id, "idle"), BUSY_MS);
      });
      const un2 = await onPtyExit(pane.id, (code) => {
        exited = true;
        clearTimeout(busyTimer);
        setPaneStatus(pane.id, "exited");
        spawned.delete(pane.id);
        term.writeln(`\r\n\x1b[31m[process exited${code != null ? ` (${code})` : ""}]\x1b[0m`);
      });
      if (disposed) {
        un1();
        un2();
      } else {
        unsubs.push(un1, un2);
      }
    })();

    const onData = term.onData((data) => {
      writePty(pane.id, data).catch(() => {});
    });

    const ro = new ResizeObserver(() => {
      fit.fit();
      resizePty(pane.id, Math.max(term.cols, 2), Math.max(term.rows, 2)).catch(() => {});
    });
    ro.observe(el);

    return () => {
      disposed = true;
      clearTimeout(busyTimer);
      unsubs.forEach((u) => u());
      onData.dispose();
      ro.disconnect();
      term.dispose();
      termRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pane.id]);

  return termRef;
}

/** Kill PTY and forget it (used when the user closes a pane). */
export async function destroyPane(id: string): Promise<void> {
  spawned.delete(id);
  await killPty(id).catch(() => {});
}
