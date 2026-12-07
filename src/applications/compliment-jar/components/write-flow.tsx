"use client";

import { Lock } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { trpc } from "@/lib/trpc/client";
import {
  COMPLIMENT_JAR_CLOSES_AT,
  COMPLIMENT_JAR_RECIPIENT_NAME,
} from "@/server/features/compliment-jar/compliment-jar.config";

import { formatTimeLeft } from "../logic/format-time-left";
import { JarPhysicsWorld } from "../logic/jar-physics";
import { useSavedAuthor } from "../logic/use-saved-author";
import type { CelebrationHandle } from "./celebration-canvas";
import DoneStep from "./steps/done-step";
import MessageStep from "./steps/message-step";
import NameStep from "./steps/name-step";
import SavedStep from "./steps/saved-step";
import WelcomeStep from "./steps/welcome-step";

type WriteFlowStep = "welcome" | "name" | "message" | "saved" | "done";

const STATUS_REFRESH_MILLISECONDS = 30_000;

export default function WriteFlow({ celebration }: { celebration: React.RefObject<CelebrationHandle | null> }) {
  const [step, setStep] = useState<WriteFlowStep>("welcome");
  const [submitErrorMessage, setSubmitErrorMessage] = useState<string | null>(null);
  const [now, setNow] = useState(() => new Date());
  const { savedAuthor, setAuthorName, recordSubmittedMessage } = useSavedAuthor();
  const scrollAnchorRef = useRef<HTMLDivElement>(null);
  const [jarWorld] = useState(() => new JarPhysicsWorld());
  const totalNotesAfterLastSubmitRef = useRef<number | null>(null);

  const statusQuery = trpc.complimentJar.status.useQuery(undefined, {
    refetchInterval: STATUS_REFRESH_MILLISECONDS,
  });
  const submitMutation = trpc.complimentJar.submit.useMutation();
  const utils = trpc.useContext();

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 30_000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    scrollAnchorRef.current?.scrollIntoView({ block: "start", behavior: "smooth" });
  }, [step]);

  const totalNotes = statusQuery.data?.totalNotes ?? 0;

  useEffect(() => {
    if (statusQuery.data) jarWorld.syncToNoteCount(statusQuery.data.totalNotes);
  }, [jarWorld, statusQuery.data]);
  const recipientName = statusQuery.data?.recipientName ?? COMPLIMENT_JAR_RECIPIENT_NAME;
  const isClosed = statusQuery.data ? !statusQuery.data.isOpen : now >= COMPLIMENT_JAR_CLOSES_AT;

  const goToWriting = () => setStep(savedAuthor.authorName ? "message" : "name");

  const submitMessage = async (message: string): Promise<boolean> => {
    setSubmitErrorMessage(null);
    try {
      const result = await submitMutation.mutateAsync({ authorName: savedAuthor.authorName, message });
      recordSubmittedMessage(message);
      totalNotesAfterLastSubmitRef.current = result.totalNotes;
      return true;
    } catch (error) {
      const code = (error as { data?: { code?: string } }).data?.code;
      setSubmitErrorMessage(
        code === "NOT_FOUND"
          ? "The jar has been sealed, sorry!"
          : code === "BAD_REQUEST"
            ? "That note has something we can't write on paper. Try plain text."
            : "Couldn't save that one. Check your connection and try again.",
      );
      return false;
    }
  };

  // The written slip has flown off the page: show the jar, drop it in, and
  // only count it once it lands so the jar does not rain in a duplicate.
  const handleSlipSent = () => {
    setStep("saved");
    jarWorld.dropSlip(() => {
      celebration.current?.partyPoppers();
      const totalNotesAfterSubmit = totalNotesAfterLastSubmitRef.current;
      if (totalNotesAfterSubmit === null) return;
      utils.complimentJar.status.setData(undefined, (previous) =>
        previous ? { ...previous, totalNotes: Math.max(previous.totalNotes, totalNotesAfterSubmit) } : previous,
      );
    });
  };

  if (isClosed) {
    return (
      <div className="flex flex-col items-center text-center text-white/80">
        <Lock className="h-10 w-10 text-[#ffd166]" />
        <h2 className="mt-4 text-3xl font-extrabold text-white">The jar is sealed</h2>
        <p className="mt-2 max-w-xs text-sm">Thanks to everyone who wrote something for {recipientName}.</p>
      </div>
    );
  }

  return (
    <>
      <div ref={scrollAnchorRef} className="absolute top-0" />
      {step === "welcome" && (
        <WelcomeStep
          jarWorld={jarWorld}
          recipientName={recipientName}
          totalNotes={totalNotes}
          timeLeftLabel={formatTimeLeft(COMPLIMENT_JAR_CLOSES_AT, now)}
          returningAuthorName={savedAuthor.submittedMessages.length > 0 ? savedAuthor.authorName : ""}
          onStart={goToWriting}
        />
      )}
      {step === "name" && (
        <NameStep
          initialName={savedAuthor.authorName}
          recipientName={recipientName}
          onSubmit={(authorName) => {
            setAuthorName(authorName);
            setStep("message");
          }}
        />
      )}
      {step === "message" && (
        <MessageStep
          authorName={savedAuthor.authorName}
          recipientName={recipientName}
          submittedCount={savedAuthor.submittedMessages.length}
          isSubmitting={submitMutation.isLoading}
          errorMessage={submitErrorMessage}
          onSubmit={submitMessage}
          onSlipSent={handleSlipSent}
          onChangeName={() => setStep("name")}
        />
      )}
      {step === "saved" && (
        <SavedStep
          jarWorld={jarWorld}
          authorName={savedAuthor.authorName}
          recipientName={recipientName}
          submittedMessages={savedAuthor.submittedMessages}
          totalNotes={totalNotes}
          onAddAnother={() => setStep("message")}
          onFinish={() => {
            celebration.current?.partyPoppers();
            window.setTimeout(() => celebration.current?.partyPoppers(), 450);
            setStep("done");
          }}
        />
      )}
      {step === "done" && (
        <DoneStep
          jarWorld={jarWorld}
          authorName={savedAuthor.authorName}
          recipientName={recipientName}
          totalNotes={totalNotes}
          onCelebrateAgain={() => celebration.current?.partyPoppers()}
          onWriteAnother={() => setStep("message")}
        />
      )}
    </>
  );
}
