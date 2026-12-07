import "server-cli-only";

import { TRPCError } from "@trpc/server";

import { createTRPCRouter, publicProcedure } from "@/server/features/trpc";

import { submitComplimentValidator } from "./compliment-jar.input";
import {
  ComplimentJarClosedError,
  ComplimentJarForbiddenError,
  ComplimentJarFullError,
  complimentJarService,
} from "./compliment-jar.service";

function toTrpcError(error: unknown): TRPCError {
  if (error instanceof ComplimentJarClosedError) {
    return new TRPCError({ code: "NOT_FOUND", message: error.message });
  }
  if (error instanceof ComplimentJarFullError) {
    return new TRPCError({ code: "TOO_MANY_REQUESTS", message: error.message });
  }
  if (error instanceof ComplimentJarForbiddenError) {
    return new TRPCError({ code: "FORBIDDEN", message: error.message });
  }
  return new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Something went wrong." });
}

export const complimentJarRouter = createTRPCRouter({
  status: publicProcedure.query(async () => {
    try {
      return await complimentJarService.getStatus();
    } catch (error) {
      throw toTrpcError(error);
    }
  }),
  submit: publicProcedure.input(submitComplimentValidator).mutation(async ({ input }) => {
    try {
      return await complimentJarService.submit(input);
    } catch (error) {
      throw toTrpcError(error);
    }
  }),
  viewerAccess: publicProcedure.query(({ ctx }) => ({
    canViewNotes: complimentJarService.canViewNotes({
      email: ctx.userEmail,
      emailVerified: ctx.userEmailVerified,
    }),
  })),
  listNotes: publicProcedure.query(async ({ ctx }) => {
    try {
      return await complimentJarService.listNotes({
        email: ctx.userEmail,
        emailVerified: ctx.userEmailVerified,
      });
    } catch (error) {
      throw toTrpcError(error);
    }
  }),
});
