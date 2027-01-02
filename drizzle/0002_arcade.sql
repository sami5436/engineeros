CREATE TABLE "game_results" (
	"user_id" uuid NOT NULL,
	"game" text NOT NULL,
	"key" text NOT NULL,
	"date" date NOT NULL,
	"ref_id" text,
	"score" integer DEFAULT 0 NOT NULL,
	"xp" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "game_results_user_id_game_key_pk" PRIMARY KEY("user_id","game","key")
);
--> statement-breakpoint
ALTER TABLE "game_results" ADD CONSTRAINT "game_results_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;