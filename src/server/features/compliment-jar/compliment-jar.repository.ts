import "server-cli-only";

import { asc, count, sql } from "drizzle-orm";

import { database } from "@/database";
import Logger from "@/lib/logger";
import { jts } from "@/lib/utils";

import { complimentJarNote } from "./compliment-jar.schema";
import type {
  ComplimentJarNoteRecord,
  ComplimentJarNoteStore,
  CreateComplimentJarNoteParams,
} from "./compliment-jar.types";

function toNoteRecord(row: typeof complimentJarNote.$inferSelect): ComplimentJarNoteRecord {
  return {
    id: row.id,
    authorName: row.authorName,
    message: row.message,
    createdAt: row.createdAt.toISOString(),
  };
}

export class ComplimentJarRepository implements ComplimentJarNoteStore {
  private tableReady: Promise<void> | null = null;

  constructor(
    private readonly db: typeof database = database,
    private readonly logger: Logger = new Logger("ComplimentJarRepository"),
  ) {}

  // The jar is a short-lived feature, so the table creates itself on first use
  // instead of depending on someone remembering to run a migration.
  private ensureTable(): Promise<void> {
    if (!this.db) {
      return Promise.reject(new Error("Database is not available."));
    }
    this.tableReady ??= this.db
      .run(
        sql`CREATE TABLE IF NOT EXISTS "compliment_jar_note" (
          "id" text PRIMARY KEY NOT NULL,
          "authorName" text NOT NULL,
          "message" text NOT NULL,
          "createdAt" integer NOT NULL
        )`,
      )
      .then(() => undefined)
      .catch((error: unknown) => {
        this.tableReady = null;
        throw error;
      });
    return this.tableReady;
  }

  public async countNotes(): Promise<number> {
    try {
      await this.ensureTable();
      const [row] = await this.db.select({ total: count() }).from(complimentJarNote);
      return row?.total ?? 0;
    } catch (error) {
      this.logger.error(`countNotes(): ${error instanceof Error ? error.message : "Unknown error."}`);
      throw error;
    }
  }

  public async listNotes(): Promise<ComplimentJarNoteRecord[]> {
    try {
      await this.ensureTable();
      const rows = await this.db
        .select()
        .from(complimentJarNote)
        .orderBy(asc(complimentJarNote.createdAt));
      return rows.map(toNoteRecord);
    } catch (error) {
      this.logger.error(`listNotes(): ${error instanceof Error ? error.message : "Unknown error."}`);
      throw error;
    }
  }

  public async createNote(params: CreateComplimentJarNoteParams): Promise<ComplimentJarNoteRecord> {
    try {
      await this.ensureTable();
      const [row] = await this.db
        .insert(complimentJarNote)
        .values({
          authorName: params.authorName,
          message: params.message,
          createdAt: params.createdAt,
        })
        .returning();
      const result = toNoteRecord(row);
      this.logger.debug(`createNote(${jts(params)}) -> ${jts(result)}`);
      return result;
    } catch (error) {
      this.logger.error(
        `createNote(${jts(params)}): ${error instanceof Error ? error.message : "Unknown error."}`,
      );
      throw error;
    }
  }
}
