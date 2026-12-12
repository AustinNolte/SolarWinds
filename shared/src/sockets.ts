import { z } from "zod";

export const joinMessageSchema = z.object({
  type: z.literal("Join"),
  roomId: z.uuid(),
});

export const sendMessageSchema = z.object({
  type: z.literal("Message"),
  roomId: z.uuid(),
  content: z.string().min(1).max(255),
});

export const leaveSchema = z.object({
  type: z.literal("Leave"),
  roomId: z.uuid(),
});

export type Join = z.infer<typeof joinMessageSchema>;
export type SendMessage = z.infer<typeof sendMessageSchema>;
export type Leave = z.infer<typeof leaveSchema>;

export type ClientToServerMessages = Join | SendMessage | Leave;
export const clientToServerSchema = z.discriminatedUnion("type", [
  joinMessageSchema,
  sendMessageSchema,
  leaveSchema,
]);

export const joinedSchema = z.object({
  type: z.literal("Joined"),
  roomId: z.uuid(),
  userId: z.uuid(),
});

export const messagedSchema = z.object({
  type: z.literal("Messaged"),
  senderId: z.uuid(),
  roomId: z.uuid(),
  content: z.string().min(1).max(255),
  sentAt: z.iso.datetime({ local: true }),
  id: z.number(),
});

export const leftSchema = z.object({
  type: z.literal("Left"),
  roomId: z.uuid(),
  userId: z.uuid(),
});

export const errorSchema = z.object({
  type: z.literal("Error"),
  roomId: z.uuid().optional(),
  message: z.string(),
});

export const inviteSchema = z.object({
  type: z.literal("Invite"),
  roomId: z.uuid(),
  roomName: z.string().optional(),
  invitedByUserId: z.uuid(),
  inviteId: z.uuid(),
});

export const inviteAcceptedSchema = z.object({
  type: z.literal("InviteAccepted"),
  roomId: z.uuid(),
  acceptedUserId: z.uuid(),
});

export const inviteDeclinedSchema = z.object({
  type: z.literal("InviteDeclined"),
  roomId: z.uuid(),
});

export const serverToClientSchema = z.discriminatedUnion("type", [
  joinedSchema,
  inviteSchema,
  inviteAcceptedSchema,
  inviteDeclinedSchema,
  messagedSchema,
  leftSchema,
  errorSchema,
]);

export type Joined = z.infer<typeof joinedSchema>;
export type Messaged = z.infer<typeof messagedSchema>;
export type Left = z.infer<typeof leftSchema>;
export type Invite = z.infer<typeof inviteSchema>;
export type InviteAccepted = z.infer<typeof inviteAcceptedSchema>;
export type InviteDeclined = z.infer<typeof inviteDeclinedSchema>;
export type SocketError = z.infer<typeof errorSchema>;

export type ServerToClientMessages =
  Joined | Messaged | Left | Invite | InviteAccepted | InviteDeclined | SocketError;
