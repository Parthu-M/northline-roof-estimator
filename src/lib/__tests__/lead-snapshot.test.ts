import { describe, expect, it } from "vitest";
import { seedConfig } from "@/data/seed";
import { createAnswerSnapshot } from "@/lib/lead-snapshot";

describe("createAnswerSnapshot", () => {
  it("stores the labels and display values used at submission time", () => {
    const snapshot = createAnswerSnapshot(
      { roof_area: 900, material: "metal_standing" },
      seedConfig.questions,
    );
    expect(snapshot).toEqual([
      { key: "roof_area", label: "Roughly how big is your roof?", value: 900, display_value: "900" },
      { key: "material", label: "What material do you want?", value: "metal_standing", display_value: "Standing seam metal" },
    ]);
  });

  it("keeps legacy answers readable when their old config is unavailable", () => {
    expect(createAnswerSnapshot({ chimney_count: 2 }, [])).toEqual([
      { key: "chimney_count", label: "Chimney Count", value: 2, display_value: "2" },
    ]);
  });
});
