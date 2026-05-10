import { describe, expect, it } from "vitest";

import { getExportUrl } from "./api";

describe("api client", () => {
  it("builds the csv export url", () => {
    expect(getExportUrl()).toBe("http://localhost:3333/links/export");
  });
});
