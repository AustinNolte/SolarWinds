import { z } from "zod";

export const messageSchema = z.object({
  content: z.string().min(1).max(255).nonoptional(),
  roomId: z.uuid().nonoptional(),
});

export type Message = z.infer<typeof messageSchema>;
