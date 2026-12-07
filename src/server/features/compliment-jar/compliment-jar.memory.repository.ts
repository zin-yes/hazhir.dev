import "server-cli-only";

import type {
  ComplimentJarNoteRecord,
  ComplimentJarNoteStore,
  CreateComplimentJarNoteParams,
} from "./compliment-jar.types";

// Used when no database is configured (local development and tests), so the
// jar works offline. Notes live only as long as the server process.
export class InMemoryComplimentJarRepository implements ComplimentJarNoteStore {
  constructor(private readonly notes: ComplimentJarNoteRecord[] = []) {}

  public async countNotes(): Promise<number> {
    return this.notes.length;
  }

  public async listNotes(): Promise<ComplimentJarNoteRecord[]> {
    return [...this.notes].sort((first, second) => first.createdAt.localeCompare(second.createdAt));
  }

  public async createNote(params: CreateComplimentJarNoteParams): Promise<ComplimentJarNoteRecord> {
    const note: ComplimentJarNoteRecord = {
      id: crypto.randomUUID(),
      authorName: params.authorName,
      message: params.message,
      createdAt: params.createdAt.toISOString(),
    };
    this.notes.push(note);
    return note;
  }
}
