import { describe, expect, it } from "vitest";

import { getFrontendUrl } from "./api";

describe("api client", () => {
  it("uses the current origin as fallback frontend url", () => {
    expect(getFrontendUrl()).toBe("http://localhost:5173");
  });
});
