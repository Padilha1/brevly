import { nanoid } from "nanoid";
import { z } from "zod";

import { env } from "../env.js";
import { toCsv } from "../utils/csv.js";
import { type LinksRepository } from "../repositories/links-repository.js";

const shortCodeSchema = z
  .string()
  .trim()
  .min(3)
  .max(32)
  .regex(/^[a-zA-Z0-9_-]+$/, "Use apenas letras, numeros, _ ou -");

export class DuplicateShortCodeError extends Error {
  constructor() {
    super("Short code already exists");
  }
}

export class LinkNotFoundError extends Error {
  constructor() {
    super("Link not found");
  }
}

export type CreateLinkInput = {
  originalUrl: string;
  shortCode?: string;
};

export type AccessMetadata = {
  ip?: string;
  userAgent?: string;
  referer?: string;
};

export class LinksService {
  constructor(private readonly linksRepository: LinksRepository) {}

  async create(input: CreateLinkInput) {
    const originalUrl = z.string().url().parse(input.originalUrl);
    const shortCode = input.shortCode ? shortCodeSchema.parse(input.shortCode) : await this.generateUniqueShortCode();

    if (await this.linksRepository.customShortCodeExists(shortCode)) {
      throw new DuplicateShortCodeError();
    }

    const link = await this.linksRepository.create({
      originalUrl,
      shortCode
    });

    return this.serializeLink(link, 0);
  }

  async list() {
    const links = await this.linksRepository.listWithAccessCount();
    return links.map((link) => this.serializeLink(link, link.accessCount));
  }

  async remove(id: string) {
    const deleted = await this.linksRepository.deleteById(id);

    if (!deleted) {
      throw new LinkNotFoundError();
    }
  }

  async redirect(shortCode: string, metadata: AccessMetadata) {
    const link = await this.linksRepository.findByShortCode(shortCode);

    if (!link) {
      throw new LinkNotFoundError();
    }

    await this.linksRepository.createAccessLog({
      linkId: link.id,
      ip: metadata.ip,
      userAgent: metadata.userAgent,
      referer: metadata.referer
    });

    return link.originalUrl;
  }

  async exportCsv() {
    const rows = await this.linksRepository.listWithAccessCount();
    const csvRows = [
      ["original_url", "short_url", "created_at", "access_count"],
      ...rows.map((link) => [
        link.originalUrl,
        this.buildShortUrl(link.shortCode),
        link.createdAt.toISOString(),
        link.accessCount
      ])
    ];

    return toCsv(csvRows);
  }

  private async generateUniqueShortCode() {
    for (let attempt = 0; attempt < 5; attempt += 1) {
      const shortCode = nanoid(7);

      if (!(await this.linksRepository.shortCodeExists(shortCode))) {
        return shortCode;
      }
    }

    throw new Error("Could not generate unique short code");
  }

  private serializeLink(
    link: { id: string; originalUrl: string; shortCode: string; createdAt: Date },
    accessCount: number
  ) {
    return {
      id: link.id,
      originalUrl: link.originalUrl,
      shortCode: link.shortCode,
      shortUrl: this.buildShortUrl(link.shortCode),
      createdAt: link.createdAt.toISOString(),
      accessCount
    };
  }

  private buildShortUrl(shortCode: string) {
    return new URL(shortCode, `${env.APP_BASE_URL}/`).toString();
  }
}
