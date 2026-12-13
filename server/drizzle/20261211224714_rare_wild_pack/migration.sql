ALTER TABLE "invitations" DROP COLUMN "status";--> statement-breakpoint
CREATE UNIQUE INDEX "invitations_room_invitee_uq" ON "invitations" ("room_id","invited_user_id");