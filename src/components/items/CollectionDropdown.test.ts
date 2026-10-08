import { describe, expect, it } from "vitest";

import { getCollectionDropdownLabel } from "./CollectionDropdown";

const options = [
  { id: "c1", name: "Alpha" },
  { id: "c2", name: "Beta" },
  { id: "c3", name: "Gamma" },
];

describe("getCollectionDropdownLabel", () => {
  it("shows a placeholder when nothing is selected", () => {
    expect(getCollectionDropdownLabel(options, [])).toBe("Select collections…");
  });

  it("shows the single collection name", () => {
    expect(getCollectionDropdownLabel(options, ["c2"])).toBe("Beta");
  });

  it("joins two collection names", () => {
    expect(getCollectionDropdownLabel(options, ["c1", "c3"])).toBe("Alpha, Gamma");
  });

  it("shows a count when three or more are selected", () => {
    expect(getCollectionDropdownLabel(options, ["c1", "c2", "c3"])).toBe(
      "3 selected",
    );
  });

  it("shows a count when a selected id is missing from options", () => {
    expect(getCollectionDropdownLabel(options, ["c1", "gone"])).toBe("2 selected");
    expect(getCollectionDropdownLabel([], ["gone"])).toBe("1 selected");
  });
});
