import { beforeEach, describe, expect, it, vi } from "vitest";

import { DuplicateShortCodeError, LinkNotFoundError, LinksService } from "./links-service.js";
import type { LinkWithAccessCount, LinksRepository } from "../repositories/links-repository.js";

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
  let service: LinksService;

  beforeEach(() => {
    repository = createRepositoryMock();
    service = new LinksService(repository as unknown as LinksRepository);
  });

  it("creates a link with valid url", async () => {
    const createdAt = new Date("2026-05-09T12:00:00.000Z");
    repository.customShortCodeExists.mockResolvedValue(false);
    repository.create.mockResolvedValue({
      id: "1",
      originalUrl: "https://rocketseat.com.br",
      shortCode: "rocketseat",
      createdAt
    });

    const link = await service.create({
      originalUrl: "https://rocketseat.com.br",
      shortCode: "rocketseat"
    });

    expect(link).toMatchObject({
      originalUrl: "https://rocketseat.com.br",
      shortCode: "rocketseat",
      shortUrl: "http://localhost:3333/rocketseat",
      createdAt: createdAt.toISOString(),
      accessCount: 0
    });
  });

  it("rejects invalid urls", async () => {
    await expect(service.create({ originalUrl: "not-a-url" })).rejects.toThrow();
  });

  it("rejects duplicate custom short code", async () => {
    repository.customShortCodeExists.mockResolvedValue(true);

    await expect(
      service.create({
        originalUrl: "https://rocketseat.com.br",
        shortCode: "rocketseat"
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
        createdAt,
        accessCount: 3
      } satisfies LinkWithAccessCount
    ]);

    await expect(service.list()).resolves.toEqual([
      {
        id: "1",
        originalUrl: "https://rocketseat.com.br",
        shortCode: "rs",
        shortUrl: "http://localhost:3333/rs",
        createdAt: createdAt.toISOString(),
        accessCount: 3
      }
    ]);
  });

  it("redirects and records access", async () => {
    repository.findByShortCode.mockResolvedValue({
      id: "1",
      originalUrl: "https://rocketseat.com.br",
      shortCode: "rs",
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
        createdAt: new Date("2026-05-09T12:00:00.000Z"),
        accessCount: 2
      } satisfies LinkWithAccessCount
    ]);

    await expect(service.exportCsv()).resolves.toBe(
      "original_url,short_url,created_at,access_count\nhttps://rocketseat.com.br,http://localhost:3333/rs,2026-05-09T12:00:00.000Z,2\n"
    );
  });
});
