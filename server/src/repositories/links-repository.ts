import { and, count, desc, eq, ne } from "drizzle-orm";
import type { PostgresJsDatabase } from "drizzle-orm/postgres-js";

import { accessLogs, links } from "../db/schema.js";
import type * as schema from "../db/schema.js";
import type { NewAccessLog, NewLink } from "../db/schema.js";

export type Database = PostgresJsDatabase<typeof schema>;

export type LinkWithAccessCount = {
  id: string;
  originalUrl: string;
  shortCode: string;
  ownerId: string;
  createdAt: Date;
  accessCount: number;
};

export class LinksRepository {
  constructor(private readonly database: Database) {}

  async create(data: NewLink) {
    const [link] = await this.database.insert(links).values(data).returning();
    return link;
  }

  async findByShortCode(shortCode: string) {
    const [link] = await this.database.select().from(links).where(eq(links.shortCode, shortCode)).limit(1);
    return link ?? null;
  }

  async shortCodeExists(shortCode: string) {
    const [result] = await this.database
      .select({ value: count() })
      .from(links)
      .where(eq(links.shortCode, shortCode));

    return result.value > 0;
  }

  async customShortCodeExists(shortCode: string, ignoredId?: string) {
    const where = ignoredId
      ? and(eq(links.shortCode, shortCode), ne(links.id, ignoredId))
      : eq(links.shortCode, shortCode);

    const [result] = await this.database.select({ value: count() }).from(links).where(where);
    return result.value > 0;
  }

  async listWithAccessCount(ownerId: string): Promise<LinkWithAccessCount[]> {
    const rows = await this.database
      .select({
        id: links.id,
        originalUrl: links.originalUrl,
        shortCode: links.shortCode,
        ownerId: links.ownerId,
        createdAt: links.createdAt,
        accessCount: count(accessLogs.id)
      })
      .from(links)
      .leftJoin(accessLogs, eq(accessLogs.linkId, links.id))
      .where(eq(links.ownerId, ownerId))
      .groupBy(links.id)
      .orderBy(desc(links.createdAt));

    return rows;
  }

  async deleteById(id: string, ownerId: string) {
    const deleted = await this.database
      .delete(links)
      .where(and(eq(links.id, id), eq(links.ownerId, ownerId)))
      .returning({ id: links.id });
    return deleted.length > 0;
  }

  async createAccessLog(data: NewAccessLog) {
    await this.database.insert(accessLogs).values(data);
  }
}
