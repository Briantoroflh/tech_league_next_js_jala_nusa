DROP INDEX "idx_users_password";--> statement-breakpoint
ALTER TABLE "auth_user" ADD COLUMN "address" text;--> statement-breakpoint
ALTER TABLE "auth_user" ADD COLUMN "gender" varchar(20);--> statement-breakpoint
ALTER TABLE "auth_user" ADD COLUMN "age" integer;--> statement-breakpoint
ALTER TABLE "auth_user" ADD COLUMN "nik" varchar(16);--> statement-breakpoint
ALTER TABLE "auth_user" ADD COLUMN "photo_user" text;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "address" text;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "gender" varchar(20);--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "age" integer;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "nik" varchar(16);--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "photo_user" text;--> statement-breakpoint
ALTER TABLE "users" DROP COLUMN "password";--> statement-breakpoint
ALTER TABLE "auth_user" ADD CONSTRAINT "auth_user_nik_unique" UNIQUE("nik");--> statement-breakpoint
ALTER TABLE "users" ADD CONSTRAINT "users_nik_unique" UNIQUE("nik");