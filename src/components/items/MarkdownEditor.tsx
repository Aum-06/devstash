"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Check, Copy } from "lucide-react";
import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";

import { cn } from "@/lib/utils";

/** macOS traffic-light dots — matches CodeEditor header. */
const MAC_DOTS = ["#ff5f57", "#febc2e", "#28c840"] as const;

/** Write-pane fluid bounds — 400px cap matches the CodeEditor spec. */
const WRITE_MIN_HEIGHT = 180 as const;
const WRITE_MAX_HEIGHT = 400 as const;

type MarkdownTab = "write" | "preview";

async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall through to the legacy path below.
  }
  try {
    const area = document.createElement("textarea");
    area.value = text;
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    const copied = document.execCommand("copy");
    document.body.removeChild(area);
    return copied;
  } catch {
    return false;
  }
}

export interface MarkdownEditorProps {
  value: string;
  readOnly?: boolean;
  onChange?: (value: string) => void;
  ariaLabel?: string;
  placeholder?: string;
}

/**
 * Tabbed Markdown editor (Write/Preview) with GitHub Flavored Markdown
 * support via react-markdown + remark-gfm. Dark container (`bg-[#1e1e1e]`)
 * with `bg-[#2d2d2d]` header, macOS dots, and a CodeEditor-style copy
 * button. Readonly renders Preview only; edit mode defaults to Write.
 * Use for notes + prompts; snippets/commands keep the CodeEditor.
 */
export function MarkdownEditor({
  value,
  readOnly = false,
  onChange,
  ariaLabel = "Markdown editor",
  placeholder = "Write markdown here…",
}: MarkdownEditorProps) {
  const [tab, setTab] = useState<MarkdownTab>(readOnly ? "preview" : "write");
  const [copied, setCopied] = useState(false);
  const timer = useRef<number | null>(null);
  const writeRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(
    () => () => {
      if (timer.current !== null) window.clearTimeout(timer.current);
    },
    [],
  );

  // Fluid Write height like the CodeEditor: grow with content, clamp to
  // [WRITE_MIN_HEIGHT, WRITE_MAX_HEIGHT], internal scroll beyond the cap.
  useLayoutEffect(() => {
    if (readOnly || tab !== "write") return;
    const el = writeRef.current;
    if (!el) return;
    el.style.height = "auto";
    const next = Math.min(
      WRITE_MAX_HEIGHT,
      Math.max(WRITE_MIN_HEIGHT, el.scrollHeight),
    );
    el.style.height = `${next}px`;
  }, [readOnly, tab, value]);

  // Note: readonly renders preview unconditionally (see below), so no
  // tab sync is needed — view and edit usages mount separate instances.

  const handleCopy = async (): Promise<void> => {
    if (!(await copyText(value))) return;
    setCopied(true);
    if (timer.current !== null) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setCopied(false), 2000);
  };

  const isEmpty = value.trim() === "";

  return (
    <div className="overflow-hidden rounded-xl border bg-[#1e1e1e]">
      <div className="flex items-center gap-2 border-b bg-[#2d2d2d] px-3 py-2 text-xs text-muted-foreground">
        <span aria-hidden="true" className="flex gap-1.5">
          {MAC_DOTS.map((color) => (
            <span
              key={color}
              className="size-2.5 rounded-full"
              style={{ backgroundColor: color }}
            />
          ))}
        </span>
        {readOnly ? (
          <span className="ml-1 font-medium">Preview</span>
        ) : (
          <span role="tablist" aria-label="Markdown mode" className="ml-1 flex gap-1">
            {(["write", "preview"] as const).map((name) => (
              <button
                key={name}
                type="button"
                role="tab"
                aria-selected={tab === name}
                onClick={() => setTab(name)}
                className={cn(
                  "rounded-md px-2 py-1 font-medium capitalize transition-colors",
                  "hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
                  tab === name
                    ? "bg-white/10 text-foreground"
                    : "text-muted-foreground",
                )}
              >
                {name}
              </button>
            ))}
          </span>
        )}
        <button
          type="button"
          onClick={handleCopy}
          aria-label={copied ? "Copied" : "Copy markdown"}
          className={cn(
            "ml-auto flex items-center gap-1 rounded-md px-1.5 py-1 transition-colors",
            "hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
          )}
        >
          {copied ? (
            <Check aria-hidden="true" className="size-3.5 text-emerald-400" />
          ) : (
            <Copy aria-hidden="true" className="size-3.5" />
          )}
          <span className="sr-only sm:not-sr-only">
            {copied ? "Copied" : "Copy"}
          </span>
        </button>
      </div>
      {readOnly || tab === "preview" ? (
        <div className="max-h-[400px] min-h-[120px] overflow-auto px-3 py-2">
          {isEmpty ? (
            <p className="text-sm text-muted-foreground">Nothing to preview.</p>
          ) : (
            <div className="markdown-preview text-sm">
              <Markdown remarkPlugins={[remarkGfm]}>{value}</Markdown>
            </div>
          )}
        </div>
      ) : (
        <textarea
          ref={writeRef}
          value={value}
          onChange={(event) => onChange?.(event.target.value)}
          aria-label={ariaLabel}
          placeholder={placeholder}
          spellCheck={false}
          rows={8}
          className="w-full resize-none overflow-y-auto bg-transparent px-3 py-2 text-sm leading-relaxed outline-none placeholder:text-muted-foreground"
        />
      )}
    </div>
  );
}
