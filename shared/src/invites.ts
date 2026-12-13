import { z } from "zod";

export const createInviteSchema = z.object({
  roomId: z.uuid(),
  invitedUserId: z.uuid(),
});
