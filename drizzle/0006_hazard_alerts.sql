CREATE TABLE "hazard_events" (
	"hazard_event_id" serial PRIMARY KEY NOT NULL,
	"hazard_type" varchar(30) NOT NULL,
	"severity" varchar(20) NOT NULL,
	"source" varchar(20) NOT NULL,
	"external_ref" varchar(120),
	"title" varchar(200) NOT NULL,
	"description" text NOT NULL,
	"magnitude" numeric(4, 1),
	"depth_km" numeric(6, 1),
	"wave_height_m" numeric(4, 2),
	"epicenter_lat" numeric(9, 6) NOT NULL,
	"epicenter_lng" numeric(9, 6) NOT NULL,
	"radius_km" numeric(7, 1) NOT NULL,
	"has_tsunami_potential" boolean DEFAULT false NOT NULL,
	"is_simulated" boolean DEFAULT false NOT NULL,
	"status" varchar(20) DEFAULT 'ACTIVE' NOT NULL,
	"telegram_delivery_status" varchar(20),
	"triggered_by" integer,
	"resolved_by" integer,
	"occurred_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"resolved_at" timestamp with time zone,
	CONSTRAINT "hazard_events_type_check" CHECK ("hazard_events"."hazard_type" IN ('TSUNAMI_EARTHQUAKE', 'EARTHQUAKE', 'EXTREME_WAVE')),
	CONSTRAINT "hazard_events_severity_check" CHECK ("hazard_events"."severity" IN ('WASPADA', 'SIAGA', 'AWAS')),
	CONSTRAINT "hazard_events_source_check" CHECK ("hazard_events"."source" IN ('BMKG', 'MARINE_WEATHER', 'SIMULATION')),
	CONSTRAINT "hazard_events_status_check" CHECK ("hazard_events"."status" IN ('ACTIVE', 'RESOLVED')),
	CONSTRAINT "hazard_events_radius_check" CHECK ("hazard_events"."radius_km" > 0)
);
--> statement-breakpoint
CREATE TABLE "hazard_trip_exposures" (
	"hazard_event_id" integer NOT NULL,
	"trip_id" integer NOT NULL,
	"distance_km" numeric(8, 2) NOT NULL,
	"position_source" varchar(20) NOT NULL,
	"guidance_code" varchar(30) NOT NULL,
	"response_status" varchar(20) DEFAULT 'PENDING' NOT NULL,
	"responded_at" timestamp with time zone,
	"responded_by" integer,
	"response_lat" numeric(9, 6),
	"response_lng" numeric(9, 6),
	"response_notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "hazard_trip_exposures_hazard_event_id_trip_id_pk" PRIMARY KEY("hazard_event_id","trip_id"),
	CONSTRAINT "hazard_trip_exposures_position_source_check" CHECK ("hazard_trip_exposures"."position_source" IN ('LAST_GPS', 'TARGET_ZONE')),
	CONSTRAINT "hazard_trip_exposures_guidance_check" CHECK ("hazard_trip_exposures"."guidance_code" IN ('MOVE_TO_DEEP_SEA', 'EVACUATE_HIGH_GROUND', 'SEEK_SAFE_WATERS')),
	CONSTRAINT "hazard_trip_exposures_response_check" CHECK ("hazard_trip_exposures"."response_status" IN ('PENDING', 'SAFE', 'SOS'))
);
--> statement-breakpoint
CREATE TABLE "trip_insights" (
	"insight_id" bigserial PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"scope" varchar(20) NOT NULL,
	"trip_id" integer,
	"context_hash" varchar(64) NOT NULL,
	"items_json" jsonb NOT NULL,
	"source" varchar(20) DEFAULT 'LLM' NOT NULL,
	"model_name" varchar(120),
	"generated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "hazard_events" ADD CONSTRAINT "hazard_events_triggered_by_users_user_id_fk" FOREIGN KEY ("triggered_by") REFERENCES "public"."users"("user_id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hazard_events" ADD CONSTRAINT "hazard_events_resolved_by_users_user_id_fk" FOREIGN KEY ("resolved_by") REFERENCES "public"."users"("user_id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hazard_trip_exposures" ADD CONSTRAINT "hazard_trip_exposures_hazard_event_id_hazard_events_hazard_event_id_fk" FOREIGN KEY ("hazard_event_id") REFERENCES "public"."hazard_events"("hazard_event_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hazard_trip_exposures" ADD CONSTRAINT "hazard_trip_exposures_trip_id_trips_trip_id_fk" FOREIGN KEY ("trip_id") REFERENCES "public"."trips"("trip_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hazard_trip_exposures" ADD CONSTRAINT "hazard_trip_exposures_responded_by_users_user_id_fk" FOREIGN KEY ("responded_by") REFERENCES "public"."users"("user_id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trip_insights" ADD CONSTRAINT "trip_insights_user_id_users_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("user_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trip_insights" ADD CONSTRAINT "trip_insights_trip_id_trips_trip_id_fk" FOREIGN KEY ("trip_id") REFERENCES "public"."trips"("trip_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "hazard_events_external_ref_unique" ON "hazard_events" USING btree ("external_ref");--> statement-breakpoint
CREATE INDEX "idx_hazard_events_status" ON "hazard_events" USING btree ("status","created_at");--> statement-breakpoint
CREATE INDEX "idx_hazard_exposures_trip" ON "hazard_trip_exposures" USING btree ("trip_id");--> statement-breakpoint
CREATE INDEX "idx_trip_insights_lookup" ON "trip_insights" USING btree ("user_id","scope","trip_id","generated_at");