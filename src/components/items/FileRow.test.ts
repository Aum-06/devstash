import { describe, expect, it } from "vitest";

import { getFileRowIconKind } from "./FileRow";

describe("getFileRowIconKind", () => {
  it("maps document extensions to text", () => {
    expect(getFileRowIconKind("report.pdf")).toBe("text");
    expect(getFileRowIconKind("notes.TXT")).toBe("text");
    expect(getFileRowIconKind("readme.md")).toBe("text");
  });

  it("maps data extensions to code and csv to sheet", () => {
    expect(getFileRowIconKind("data.json")).toBe("code");
    expect(getFileRowIconKind("config.yaml")).toBe("code");
    expect(getFileRowIconKind("config.yml")).toBe("code");
    expect(getFileRowIconKind("feed.xml")).toBe("code");
    expect(getFileRowIconKind("settings.toml")).toBe("code");
    expect(getFileRowIconKind("setup.ini")).toBe("code");
    expect(getFileRowIconKind("rows.csv")).toBe("sheet");
  });

  it("falls back to file for unknown or missing names", () => {
    expect(getFileRowIconKind("archive.zip")).toBe("file");
    expect(getFileRowIconKind("no-extension")).toBe("file");
    expect(getFileRowIconKind(null)).toBe("file");
    expect(getFileRowIconKind(undefined)).toBe("file");
  });
});
