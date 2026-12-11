import { describe, expect, mock, test } from "bun:test";

mock.module("server-cli-only", () => ({}));
mock.module("@/database", () => ({ database: null }));

const { COMPLIMENT_JAR_CLOSES_AT, COMPLIMENT_JAR_MAX_TOTAL_NOTES } = await import(
  "./compliment-jar.config"
);
const { InMemoryComplimentJarRepository } = await import("./compliment-jar.memory.repository");
const {
  ComplimentJarClosedError,
  ComplimentJarForbiddenError,
  ComplimentJarFullError,
  ComplimentJarService,
} = await import("./compliment-jar.service");

const oneMinuteBeforeClose = new Date(COMPLIMENT_JAR_CLOSES_AT.getTime() - 60_000);
const exactlyAtClose = new Date(COMPLIMENT_JAR_CLOSES_AT.getTime());

function createService(currentTime: Date, allowOwnerViewWithoutSignIn = false) {
  const store = new InMemoryComplimentJarRepository();
  const service = new ComplimentJarService(store, () => currentTime, allowOwnerViewWithoutSignIn);
  return { store, service };
}

function timed(name: string, body: () => Promise<void>) {
  test(name, async () => {
    const startedAt = performance.now();
    await body();
    console.log(`${name}: ${(performance.now() - startedAt).toFixed(1)}ms`);
  });
}

describe("compliment jar service", () => {
  timed("accepts several notes from the same person before the deadline", async () => {
    const { service, store } = createService(oneMinuteBeforeClose);
    await service.submit({ authorName: "Lina", message: "Best desk neighbour" });
    const result = await service.submit({ authorName: "Lina", message: "Taught me git rebase" });
    expect(result.totalNotes).toBe(2);
    expect((await store.listNotes()).map((note) => note.message)).toEqual([
      "Best desk neighbour",
      "Taught me git rebase",
    ]);
  });

  timed("refuses notes from the stroke of midnight on Dec 12 Stockholm time", async () => {
    const { service, store } = createService(exactlyAtClose);
    await expect(service.submit({ authorName: "Late", message: "Too late!" })).rejects.toBeInstanceOf(
      ComplimentJarClosedError,
    );
    expect(await store.countNotes()).toBe(0);
    expect((await service.getStatus()).isOpen).toBe(false);
  });

  timed("the deadline is 23:00 UTC on Dec 11", async () => {
    expect(COMPLIMENT_JAR_CLOSES_AT.toISOString()).toBe("2026-12-11T23:00:00.000Z");
  });

  timed("stops accepting notes once the cap is reached", async () => {
    const { service, store } = createService(oneMinuteBeforeClose);
    for (let index = 0; index < COMPLIMENT_JAR_MAX_TOTAL_NOTES; index++) {
      await store.createNote({ authorName: "Bot", message: `note ${index}`, createdAt: oneMinuteBeforeClose });
    }
    await expect(service.submit({ authorName: "Lina", message: "One more" })).rejects.toBeInstanceOf(
      ComplimentJarFullError,
    );
  });

  timed("only the verified owner account can read notes", async () => {
    const { service } = createService(oneMinuteBeforeClose);
    await service.submit({ authorName: "Lina", message: "Secret compliment" });

    const strangers = [
      { email: null, emailVerified: false },
      { email: "someone@hazhir.dev", emailVerified: true },
      { email: "hey@hazhir.dev", emailVerified: false },
    ];
    for (const stranger of strangers) {
      await expect(service.listNotes(stranger)).rejects.toBeInstanceOf(ComplimentJarForbiddenError);
    }

    const ownerNotes = await service.listNotes({ email: "Hey@Hazhir.dev", emailVerified: true });
    expect(ownerNotes[0]?.message).toBe("Secret compliment");
  });

  timed("the owner can still read notes after the form closes", async () => {
    const { service, store } = createService(exactlyAtClose);
    await store.createNote({ authorName: "Lina", message: "Kept", createdAt: oneMinuteBeforeClose });
    const notes = await service.listNotes({ email: "hey@hazhir.dev", emailVerified: true });
    expect(notes).toHaveLength(1);
  });
});
