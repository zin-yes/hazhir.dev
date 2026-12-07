import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const complimentJarNote = sqliteTable("compliment_jar_note", {
  id: text("id")
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  authorName: text("authorName").notNull(),
  message: text("message").notNull(),
  createdAt: integer("createdAt", { mode: "timestamp_ms" }).notNull(),
});
