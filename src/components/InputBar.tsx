import { useEffect, useRef, useState } from "react";
import type { Pane } from "../types";
import { writePty, sendPrompt } from "../lib/pty";
import { useStore } from "../state/store";
import { focusTerminal } from "../hooks/useTerminal";

interface InputBarProps {
  pane: Pane;
}

const PLACEHOLDERS = [
  'Try "fix typecheck errors"',
  'Try "explain this codebase"',
  'Try "write tests for auth flow"',
  'Try "analyze bundle size"',
];

function parseMentions(value: string): string[] {
  const matches = value.match(/@\w+/g);
  return matches ?? [];
}

export default function InputBar({ pane }: InputBarProps) {
  const [value, setValue] = useState("");
  const [placeholderIdx, setPlaceholderIdx] = useState(0);
  const [navIndex, setNavIndex] = useState<number | null>(null);
  const [draft, setDraft] = useState("");
  const inputRef = useRef<HTMLInputElement | null>(null);
  const broadcast = useStore((s) => s.broadcast);

  useEffect(() => {
    const interval = setInterval(() => {
      setPlaceholderIdx((i) => (i + 1) % PLACEHOLDERS.length);
    }, 6000);
    return () => clearInterval(interval);
  }, []);

  const mentions = parseMentions(value);

  function submit() {
    const trimmed = value;
    if (trimmed.length === 0) return;

    if (broadcast) {
      const panes = useStore.getState().panes.filter((p) => p.workspaceId === pane.workspaceId);
      for (const p of panes) {
        void sendPrompt(p.id, trimmed);
      }
    } else {
      void sendPrompt(pane.id, trimmed);
    }

    useStore.getState().pushHistory(pane.id, trimmed);
    setValue("");
    setNavIndex(null);
    setDraft("");
  }

  function getHistory(): string[] {
    return useStore.getState().panes.find((p) => p.id === pane.id)?.history ?? [];
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    e.stopPropagation();

    if (value === "" && e.key === "/") {
      e.preventDefault();
      e.stopPropagation();
      void writePty(pane.id, "/");
      focusTerminal(pane.id);
      return;
    }

    if (e.key === "Enter") {
      submit();
      return;
    }

    if (e.key === "ArrowUp") {
      const history = getHistory();
      if (history.length === 0) return;
      e.preventDefault();
      if (navIndex === null) {
        setDraft(value);
        const idx = history.length - 1;
        setNavIndex(idx);
        setValue(history[idx]);
      } else {
        const idx = Math.max(0, navIndex - 1);
        setNavIndex(idx);
        setValue(history[idx]);
      }
      return;
    }

    if (e.key === "ArrowDown") {
      if (navIndex === null) return;
      e.preventDefault();
      const history = getHistory();
      const idx = navIndex + 1;
      if (idx >= history.length) {
        setNavIndex(null);
        setValue(draft);
      } else {
        setNavIndex(idx);
        setValue(history[idx]);
      }
      return;
    }

    if (e.key === "Escape") {
      if (navIndex !== null) {
        e.preventDefault();
        setNavIndex(null);
        setValue(draft);
      }
      return;
    }
  }

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    if (navIndex !== null) {
      setNavIndex(null);
    }
    setValue(e.target.value);
  }

  return (
    <div className="pane-input-bar">
      {mentions.length > 0 && (
        <div className="pane-mention-strip">
          {mentions.map((m, i) => (
            <span key={`${m}-${i}`} className="pane-mention-pill">
              {m}
            </span>
          ))}
        </div>
      )}
      <div className="pane-input-row">
        <input
          ref={inputRef}
          type="text"
          className="pane-input"
          value={value}
          placeholder={PLACEHOLDERS[placeholderIdx]}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          onKeyUp={(e) => e.stopPropagation()}
          onKeyPress={(e) => e.stopPropagation()}
        />
        <button
          type="button"
          className={broadcast ? "pane-send-btn pane-send-btn-broadcast" : "pane-send-btn"}
          title="send"
          onClick={submit}
        >
          &#10148;
        </button>
      </div>
    </div>
  );
}
