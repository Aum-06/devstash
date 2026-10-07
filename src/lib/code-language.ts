/** Monaco language normalization + fluid height helpers for the CodeEditor. */

/** Fluid editor bounds — spec caps the editor at 400px. */
export const CODE_EDITOR_MAX_HEIGHT = 400 as const;
export const CODE_EDITOR_MIN_HEIGHT = 120 as const;
const CODE_EDITOR_LINE_HEIGHT = 19 as const;
const CODE_EDITOR_VERTICAL_PADDING = 24 as const;

/** Aliases users type → Monaco language ids. */
const MONACO_LANGUAGE_ALIASES: Record<string, string> = {
  ts: "typescript",
  typescript: "typescript",
  tsx: "typescript",
  js: "javascript",
  javascript: "javascript",
  jsx: "javascript",
  py: "python",
  python: "python",
  rb: "ruby",
  ruby: "ruby",
  sh: "shell",
  bash: "shell",
  zsh: "shell",
  shell: "shell",
  fish: "shell",
  powershell: "powershell",
  ps1: "powershell",
  yml: "yaml",
  yaml: "yaml",
  md: "markdown",
  markdown: "markdown",
  dockerfile: "dockerfile",
  json: "json",
  html: "html",
  css: "css",
  scss: "scss",
  less: "less",
  sql: "sql",
  mysql: "mysql",
  pgsql: "pgsql",
  postgres: "pgsql",
  go: "go",
  golang: "go",
  rust: "rust",
  rs: "rust",
  java: "java",
  kotlin: "kotlin",
  kt: "kotlin",
  swift: "swift",
  php: "php",
  c: "c",
  h: "c",
  "c++": "cpp",
  cpp: "cpp",
  cc: "cpp",
  "c#": "csharp",
  csharp: "csharp",
  cs: "csharp",
  r: "r",
  lua: "lua",
  perl: "perl",
  scala: "scala",
  clojure: "clojure",
  clj: "clojure",
  elixir: "elixir",
  ex: "elixir",
  dart: "dart",
  graphql: "graphql",
  gql: "graphql",
  xml: "xml",
  ini: "ini",
  toml: "ini",
  vue: "html",
  svelte: "html",
};

/**
 * Map a free-form language label (e.g. `"TypeScript"`, `"Bash"`) to a Monaco
 * language id. Unknown/empty values fall back to `plaintext` so the editor
 * never throws on an unregistered language.
 */
export function normalizeMonacoLanguage(
  language: string | null | undefined,
): string {
  if (!language) return "plaintext";
  const key = language.trim().toLowerCase();
  if (key === "") return "plaintext";
  return MONACO_LANGUAGE_ALIASES[key] ?? "plaintext";
}

/**
 * Fluid height for the editor: grows with line count, clamped to
 * [CODE_EDITOR_MIN_HEIGHT, CODE_EDITOR_MAX_HEIGHT].
 */
export function getCodeEditorHeight(value: string): number {
  const lines = value === "" ? 1 : value.split("\n").length;
  const height = lines * CODE_EDITOR_LINE_HEIGHT + CODE_EDITOR_VERTICAL_PADDING;
  return Math.min(
    CODE_EDITOR_MAX_HEIGHT,
    Math.max(CODE_EDITOR_MIN_HEIGHT, height),
  );
}
