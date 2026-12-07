import { createTRPCRouter } from "@/server/features/trpc";

import { complimentJarRouter } from "./compliment-jar/compliment-jar.router";
import { chatRouter } from "./chat/chat.router";
import { meditationRouter } from "./meditation/meditation.router";

export const featureRouter = createTRPCRouter({
  chat: chatRouter,
  complimentJar: complimentJarRouter,
  meditation: meditationRouter,
});
