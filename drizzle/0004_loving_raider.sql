ALTER TABLE "auth_user" ADD COLUMN "phone_number" varchar(20);--> statement-breakpoint
ALTER TABLE "auth_user" ADD CONSTRAINT "auth_user_phone_number_unique" UNIQUE("phone_number");