CREATE TYPE "public"."question_source" AS ENUM('lesson', 'drill');--> statement-breakpoint
DROP INDEX "questions_skill_idx";--> statement-breakpoint
ALTER TABLE "questions" ADD COLUMN "source" "question_source" DEFAULT 'lesson' NOT NULL;--> statement-breakpoint
ALTER TABLE "questions" ADD COLUMN "level" integer;--> statement-breakpoint
ALTER TABLE "questions" ADD COLUMN "teach" text;--> statement-breakpoint
CREATE INDEX "questions_skill_idx" ON "questions" USING btree ("skill_id","source");--> statement-breakpoint
ALTER TABLE "questions" ADD CONSTRAINT "questions_drill_level" CHECK ("questions"."source" = 'lesson' OR ("questions"."level" BETWEEN 1 AND 3 AND "questions"."teach" IS NOT NULL));