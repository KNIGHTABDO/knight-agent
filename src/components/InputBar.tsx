import { useEffect, useRef, useState } from "react";
import type { Pane } from "../types";
import { writePty } from "../lib/pty";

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
  const inputRef = useRef<HTMLInputElement | null>(null);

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
    void writePty(pane.id, trimmed + "\r");
    setValue("");
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    e.stopPropagation();
    if (e.key === "Enter") {
      submit();
    }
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
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={handleKeyDown}
          onKeyUp={(e) => e.stopPropagation()}
          onKeyPress={(e) => e.stopPropagation()}
        />
        <button type="button" className="pane-send-btn" title="send" onClick={submit}>
          &#10148;
        </button>
      </div>
    </div>
  );
}
