import { beforeEach, describe, expect, it, vi } from "vitest";

import { DuplicateShortCodeError, LinkNotFoundError, LinksService } from "./links-service.js";
import type { LinkWithAccessCount, LinksRepository } from "../repositories/links-repository.js";
import type { ReportsStorage } from "../storage/reports-storage.js";

const ownerId = "7a26f4f7-1860-4120-a702-f7ca4244bc27";

function createRepositoryMock() {
  return {
    create: vi.fn(),
    findByShortCode: vi.fn(),
    shortCodeExists: vi.fn(),
    customShortCodeExists: vi.fn(),
    listWithAccessCount: vi.fn(),
    deleteById: vi.fn(),
    createAccessLog: vi.fn()
  } satisfies Record<keyof LinksRepository, ReturnType<typeof vi.fn>>;
}

describe("LinksService", () => {
  let repository: ReturnType<typeof createRepositoryMock>;
  let reportsStorage: { uploadCsv: ReturnType<typeof vi.fn> };
  let service: LinksService;

  beforeEach(() => {
    repository = createRepositoryMock();
    reportsStorage = {
      uploadCsv: vi.fn()
    };
    service = new LinksService(
      repository as unknown as LinksRepository,
      reportsStorage as unknown as ReportsStorage
    );
  });

  it("creates a link with valid url", async () => {
    const createdAt = new Date("2026-05-09T12:00:00.000Z");
    repository.customShortCodeExists.mockResolvedValue(false);
    repository.create.mockResolvedValue({
      id: "1",
      originalUrl: "https://rocketseat.com.br",
      shortCode: "rocketseat",
      ownerId,
      createdAt
    });

    const link = await service.create({
      originalUrl: "https://rocketseat.com.br",
      shortCode: "rocketseat",
      ownerId
    });

    expect(link).toMatchObject({
      originalUrl: "https://rocketseat.com.br",
      shortCode: "rocketseat",
      shortUrl: "http://localhost:5173/rocketseat",
      createdAt: createdAt.toISOString(),
      accessCount: 0
    });
  });

  it("rejects invalid urls", async () => {
    await expect(service.create({ originalUrl: "not-a-url", ownerId })).rejects.toThrow();
  });

  it("rejects duplicate custom short code", async () => {
    repository.customShortCodeExists.mockResolvedValue(true);

    await expect(
      service.create({
        originalUrl: "https://rocketseat.com.br",
        shortCode: "rocketseat",
        ownerId
      })
    ).rejects.toBeInstanceOf(DuplicateShortCodeError);
  });

  it("lists links with access count", async () => {
    const createdAt = new Date("2026-05-09T12:00:00.000Z");
    repository.listWithAccessCount.mockResolvedValue([
      {
        id: "1",
        originalUrl: "https://rocketseat.com.br",
        shortCode: "rs",
        ownerId,
        createdAt,
        accessCount: 3
      } satisfies LinkWithAccessCount
    ]);

    await expect(service.list(ownerId)).resolves.toEqual([
      {
        id: "1",
        originalUrl: "https://rocketseat.com.br",
        shortCode: "rs",
        shortUrl: "http://localhost:5173/rs",
        createdAt: createdAt.toISOString(),
        accessCount: 3
      }
    ]);
    expect(repository.listWithAccessCount).toHaveBeenCalledWith(ownerId);
  });

  it("redirects and records access", async () => {
    repository.findByShortCode.mockResolvedValue({
      id: "1",
      originalUrl: "https://rocketseat.com.br",
      shortCode: "rs",
      ownerId,
      createdAt: new Date()
    });

    const originalUrl = await service.redirect("rs", {
      ip: "127.0.0.1",
      userAgent: "vitest",
      referer: "https://example.com"
    });

    expect(originalUrl).toBe("https://rocketseat.com.br");
    expect(repository.createAccessLog).toHaveBeenCalledWith({
      linkId: "1",
      ip: "127.0.0.1",
      userAgent: "vitest",
      referer: "https://example.com"
    });
  });

  it("throws when redirect link is missing", async () => {
    repository.findByShortCode.mockResolvedValue(null);

    await expect(service.redirect("missing", {})).rejects.toBeInstanceOf(LinkNotFoundError);
  });

  it("exports csv report", async () => {
    repository.listWithAccessCount.mockResolvedValue([
      {
        id: "1",
        originalUrl: "https://rocketseat.com.br",
        shortCode: "rs",
        ownerId,
        createdAt: new Date("2026-05-09T12:00:00.000Z"),
        accessCount: 2
      } satisfies LinkWithAccessCount
    ]);
    reportsStorage.uploadCsv.mockResolvedValue("https://cdn.example.com/reports/report.csv");

    await expect(service.exportCsv(ownerId)).resolves.toEqual({
      url: "https://cdn.example.com/reports/report.csv"
    });
    expect(reportsStorage.uploadCsv).toHaveBeenCalledWith(
      expect.stringMatching(/^reports\/.+\.csv$/),
      "original_url,short_url,created_at,access_count\nhttps://rocketseat.com.br,http://localhost:5173/rs,2026-05-09T12:00:00.000Z,2\n"
    );
  });
});
