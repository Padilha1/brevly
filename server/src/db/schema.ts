import { relations } from "drizzle-orm";
import { index, pgTable, text, timestamp, uuid, varchar } from "drizzle-orm/pg-core";

export const links = pgTable(
  "links",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    originalUrl: text("original_url").notNull(),
    shortCode: varchar("short_code", { length: 32 }).notNull().unique(),
    ownerId: varchar("owner_id", { length: 64 }).notNull().default("legacy"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow()
  },
  (table) => ({
    ownerIdIdx: index("links_owner_id_idx").on(table.ownerId),
    shortCodeIdx: index("links_short_code_idx").on(table.shortCode)
  })
);

export const accessLogs = pgTable(
  "access_logs",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    linkId: uuid("link_id")
      .notNull()
      .references(() => links.id, { onDelete: "cascade" }),
    accessedAt: timestamp("accessed_at", { withTimezone: true }).notNull().defaultNow(),
    ip: text("ip"),
    userAgent: text("user_agent"),
    referer: text("referer")
  },
  (table) => ({
    linkIdIdx: index("access_logs_link_id_idx").on(table.linkId),
    accessedAtIdx: index("access_logs_accessed_at_idx").on(table.accessedAt)
  })
);

export const linksRelations = relations(links, ({ many }) => ({
  accessLogs: many(accessLogs)
}));

export const accessLogsRelations = relations(accessLogs, ({ one }) => ({
  link: one(links, {
    fields: [accessLogs.linkId],
    references: [links.id]
  })
}));

export type Link = typeof links.$inferSelect;
export type NewLink = typeof links.$inferInsert;
export type AccessLog = typeof accessLogs.$inferSelect;
export type NewAccessLog = typeof accessLogs.$inferInsert;
