import type { ReactNode } from "react";
import { Code, Search, Sparkles, Terminal } from "lucide-react";

const HIGHLIGHTS = [
  {
    icon: Code,
    title: "Snippets, prompts & commands",
    description: "Every reusable piece of knowledge, one search away.",
  },
  {
    icon: Search,
    title: "Blazing-fast search",
    description: "Find anything across titles, content, tags and types.",
  },
  {
    icon: Terminal,
    title: "Built for your workflow",
    description: "Collections, pins and favorites that match how you work.",
  },
  {
    icon: Sparkles,
    title: "AI superpowers",
    description: "Auto-tags, summaries and prompt optimization (Pro).",
  },
] as const;

interface AuthShellProps {
  children: ReactNode;
}

/**
 * Shared two-pane layout for the auth pages: brand storytelling on the
 * left (desktop only), form content on the right.
 */
export function AuthShell({ children }: AuthShellProps) {
  return (
    <main className="grid min-h-screen lg:grid-cols-[1.05fr_1fr]">
      <div className="relative hidden overflow-hidden bg-gradient-to-br from-violet-700 via-violet-800 to-indigo-950 lg:flex lg:flex-col lg:justify-between lg:p-12">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -left-24 size-96 rounded-full bg-violet-400/30 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -bottom-24 size-96 rounded-full bg-indigo-400/20 blur-3xl"
        />
        <div className="relative flex items-center gap-2.5">
          <div
            className="flex size-10 items-center justify-center rounded-xl bg-white/15 text-base font-bold text-white backdrop-blur"
            aria-hidden="true"
          >
            D
          </div>
          <div>
            <p className="text-base font-bold text-white">DevStash</p>
            <p className="text-xs text-violet-200">Your second brain</p>
          </div>
        </div>

        <div className="relative space-y-8">
          <div className="space-y-3">
            <h1 className="text-4xl font-bold tracking-tight text-white">
              Stop losing your best work.
            </h1>
            <p className="max-w-md text-base text-violet-200">
              One fast, searchable hub for your snippets, prompts, commands,
              links and notes — instead of scattered gists and chat histories.
            </p>
          </div>
          <ul className="space-y-5">
            {HIGHLIGHTS.map((item) => (
              <li key={item.title} className="flex gap-3.5">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-white/10 text-violet-100 backdrop-blur">
                  <item.icon aria-hidden="true" className="size-5" />
                </span>
                <span>
                  <span className="block text-sm font-semibold text-white">{item.title}</span>
                  <span className="block text-sm text-violet-200">{item.description}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>

        <p className="relative text-xs text-violet-300">
          Free for your first 50 items — no credit card required.
        </p>
      </div>

      <div className="flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-sm">{children}</div>
      </div>
    </main>
  );
}
