import "server-cli-only";

import { database } from "@/database";
import Logger from "@/lib/logger";

import {
  COMPLIMENT_JAR_CLOSES_AT,
  COMPLIMENT_JAR_MAX_TOTAL_NOTES,
  COMPLIMENT_JAR_OWNER_EMAIL,
  COMPLIMENT_JAR_RECIPIENT_NAME,
  isComplimentJarOpen,
} from "./compliment-jar.config";
import type { SubmitComplimentInput } from "./compliment-jar.input";
import { InMemoryComplimentJarRepository } from "./compliment-jar.memory.repository";
import { ComplimentJarRepository } from "./compliment-jar.repository";
import type {
  ComplimentJarNoteRecord,
  ComplimentJarNoteStore,
  ComplimentJarStatus,
  ComplimentJarViewer,
} from "./compliment-jar.types";

export class ComplimentJarClosedError extends Error {
  constructor() {
    super("The compliment jar is closed.");
  }
}

export class ComplimentJarFullError extends Error {
  constructor() {
    super("The compliment jar is full.");
  }
}

export class ComplimentJarForbiddenError extends Error {
  constructor() {
    super("Only the jar owner can read the notes.");
  }
}

function createDefaultNoteStore(): ComplimentJarNoteStore {
  return database ? new ComplimentJarRepository() : new InMemoryComplimentJarRepository();
}

// Local development without a database has no real sign-in, so the owner
// view is opened up there. Production always requires the owner's account.
function isLocalOfflineDevelopment(): boolean {
  return process.env.NODE_ENV === "development" && !database;
}

export class ComplimentJarService {
  constructor(
    private readonly noteStore: ComplimentJarNoteStore = createDefaultNoteStore(),
    private readonly getCurrentTime: () => Date = () => new Date(),
    private readonly allowOwnerViewWithoutSignIn: boolean = isLocalOfflineDevelopment(),
    private readonly logger: Logger = new Logger("ComplimentJarService"),
  ) {}

  public async getStatus(): Promise<ComplimentJarStatus> {
    return {
      isOpen: isComplimentJarOpen(this.getCurrentTime()),
      closesAt: COMPLIMENT_JAR_CLOSES_AT.toISOString(),
      recipientName: COMPLIMENT_JAR_RECIPIENT_NAME,
      totalNotes: await this.noteStore.countNotes(),
    };
  }

  public async submit(params: SubmitComplimentInput): Promise<{ totalNotes: number }> {
    const now = this.getCurrentTime();
    if (!isComplimentJarOpen(now)) {
      throw new ComplimentJarClosedError();
    }
    if ((await this.noteStore.countNotes()) >= COMPLIMENT_JAR_MAX_TOTAL_NOTES) {
      this.logger.error("submit(): jar reached its note cap.");
      throw new ComplimentJarFullError();
    }
    await this.noteStore.createNote({
      authorName: params.authorName,
      message: params.message,
      createdAt: now,
    });
    return { totalNotes: await this.noteStore.countNotes() };
  }

  public canViewNotes(viewer: ComplimentJarViewer): boolean {
    if (this.allowOwnerViewWithoutSignIn) return true;
    return (
      viewer.emailVerified &&
      viewer.email?.toLowerCase() === COMPLIMENT_JAR_OWNER_EMAIL.toLowerCase()
    );
  }

  public async listNotes(viewer: ComplimentJarViewer): Promise<ComplimentJarNoteRecord[]> {
    if (!this.canViewNotes(viewer)) {
      throw new ComplimentJarForbiddenError();
    }
    return this.noteStore.listNotes();
  }
}

export const complimentJarService = new ComplimentJarService();
