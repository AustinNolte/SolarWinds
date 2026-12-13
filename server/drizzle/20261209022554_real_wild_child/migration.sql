ALTER TABLE "messages" DROP CONSTRAINT "messages_pkey";--> statement-breakpoint
ALTER TABLE "messages" DROP COLUMN "id";--> statement-breakpoint
CREATE SEQUENCE "messages_id_seq";--> statement-breakpoint
ALTER TABLE "messages" ADD COLUMN "id" bigint NOT NULL DEFAULT nextval('messages_id_seq');--> statement-breakpoint
ALTER SEQUENCE "messages_id_seq" OWNED BY "public"."messages"."id";--> statement-breakpoint
ALTER TABLE "messages" ADD CONSTRAINT "messages_pkey" PRIMARY KEY ("id");--> statement-breakpoint
DROP INDEX "room_id_idx";--> statement-breakpoint
CREATE INDEX "room_id_messages_id_idx" ON "messages" ("room_id","id");
