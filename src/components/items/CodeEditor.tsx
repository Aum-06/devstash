"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Editor, { type BeforeMount } from "@monaco-editor/react";
import { Check, Copy } from "lucide-react";

import {
  getCodeEditorHeight,
  normalizeMonacoLanguage,
} from "@/lib/code-language";
import { cn } from "@/lib/utils";

const DEVSTASH_MONACO_THEME = "devstash-dark" as const;

/** macOS traffic-light dots — red/yellow/green per spec. */
const MAC_DOTS = ["#ff5f57", "#febc2e", "#28c840"] as const;

function defineDevstashTheme(monaco: Parameters<BeforeMount>[0]): void {
  monaco.editor.defineTheme(DEVSTASH_MONACO_THEME, {
    base: "vs-dark",
    inherit: true,
    rules: [],
    colors: {
      "editor.background": "#14121c",
      "scrollbarSlider.background": "#ffffff26",
      "scrollbarSlider.hoverBackground": "#ffffff40",
      "scrollbarSlider.activeBackground": "#ffffff59",
      "scrollbar.shadow": "#00000000",
      "editorOverviewRuler.background": "#00000000",
      "editor.lineHighlightBackground": "#ffffff0d",
    },
  });
}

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

export interface CodeEditorProps {
  value: string;
  /** Free-form language label (e.g. `"TypeScript"`) — normalized for Monaco. */
  language?: string | null;
  /** Label shown in the header next to copy (defaults to `language`). */
  displayLanguage?: string;
  readOnly?: boolean;
  onChange?: (value: string) => void;
  ariaLabel?: string;
}

/**
 * Monaco-backed code editor with a macOS-style header (traffic-light dots,
 * language label, copy button). Fluid height capped at 400px per spec.
 * Use for snippets + commands; other types keep the plain Textarea.
 */
export function CodeEditor({
  value,
  language,
  displayLanguage,
  readOnly = false,
  onChange,
  ariaLabel = "Code editor",
}: CodeEditorProps) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (timer.current !== null) window.clearTimeout(timer.current);
    },
    [],
  );

  const monacoLanguage = useMemo(
    () => normalizeMonacoLanguage(language),
    [language],
  );
  const height = useMemo(() => getCodeEditorHeight(value), [value]);
  const trimmedLabel = (displayLanguage ?? language ?? "").trim();
  const headerLabel = trimmedLabel === "" ? "code" : trimmedLabel;

  const handleCopy = async (): Promise<void> => {
    if (!(await copyText(value))) return;
    setCopied(true);
    if (timer.current !== null) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setCopied(false), 2000);
  };

  const handleBeforeMount: BeforeMount = (monaco) => {
    defineDevstashTheme(monaco);
  };

  return (
    <div className="overflow-hidden rounded-xl border">
      <div className="flex items-center gap-2 border-b bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
        <span aria-hidden="true" className="flex gap-1.5">
          {MAC_DOTS.map((color) => (
            <span
              key={color}
              className="size-2.5 rounded-full"
              style={{ backgroundColor: color }}
            />
          ))}
        </span>
        <span className="ml-1 font-medium">{headerLabel}</span>
        <button
          type="button"
          onClick={handleCopy}
          aria-label={copied ? "Copied" : "Copy code"}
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
      <div>
        <Editor
          height={height}
          language={monacoLanguage}
          value={value}
          theme={DEVSTASH_MONACO_THEME}
          beforeMount={handleBeforeMount}
          loading={
            <div
              aria-label="Loading code editor"
              className="animate-pulse bg-muted"
              style={{ height }}
            />
          }
          onChange={(next) => {
            if (!readOnly) onChange?.(next ?? "");
          }}
          options={{
            readOnly,
            domReadOnly: readOnly,
            minimap: { enabled: false },
            scrollBeyondLastLine: false,
            automaticLayout: true,
            fontSize: 13,
            fontFamily:
              "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace",
            lineNumbers: "on",
            lineNumbersMinChars: 3,
            folding: false,
            renderLineHighlight: "all",
            wordWrap: "on",
            wrappingIndent: "same",
            padding: { top: 8, bottom: 8 },
            overviewRulerLanes: 0,
            hideCursorInOverviewRuler: true,
            scrollbar: {
              vertical: "auto",
              horizontal: "auto",
              verticalScrollbarSize: 8,
              horizontalScrollbarSize: 8,
              useShadows: false,
            },
            stickyScroll: { enabled: false },
            ariaLabel,
          }}
        />
      </div>
    </div>
  );
}
