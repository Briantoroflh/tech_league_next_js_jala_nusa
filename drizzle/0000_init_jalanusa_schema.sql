CREATE TABLE "agent_trace_logs" (
	"trace_id" bigserial PRIMARY KEY NOT NULL,
	"session_id" uuid NOT NULL,
	"trip_id" integer,
	"step_order" smallint NOT NULL,
	"tool_name" varchar(60) NOT NULL,
	"status" varchar(20) NOT NULL,
	"payload_metadata" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "agent_trace_logs_status_check" CHECK ("agent_trace_logs"."status" IN ('PROCESSING', 'COMPLETED', 'WAITING_HITL', 'ALARM_ACTIVE', 'FAILED'))
);
--> statement-breakpoint
CREATE TABLE "checklist_items" (
	"item_id" serial PRIMARY KEY NOT NULL,
	"item_name" varchar(150) NOT NULL,
	"category" varchar(30) NOT NULL,
	CONSTRAINT "checklist_items_item_name_unique" UNIQUE("item_name"),
	CONSTRAINT "checklist_items_category_check" CHECK ("checklist_items"."category" IN ('BEKAL', 'ALAT_TANGKAP', 'KESELAMATAN'))
);
--> statement-breakpoint
CREATE TABLE "fish_checklist_mappings" (
	"fish_id" integer NOT NULL,
	"item_id" integer NOT NULL,
	CONSTRAINT "fish_checklist_mappings_fish_id_item_id_pk" PRIMARY KEY("fish_id","item_id")
);
--> statement-breakpoint
CREATE TABLE "fish_market_prices" (
	"price_id" serial PRIMARY KEY NOT NULL,
	"fish_id" integer NOT NULL,
	"port_id" integer NOT NULL,
	"price_per_kg" numeric(12, 2) NOT NULL,
	"effective_date" date NOT NULL,
	"data_source" varchar(100) NOT NULL,
	"synced_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "fish_market_prices_fish_port_date_unique" UNIQUE("fish_id","port_id","effective_date"),
	CONSTRAINT "fish_market_prices_price_check" CHECK ("fish_market_prices"."price_per_kg" >= 0)
);
--> statement-breakpoint
CREATE TABLE "fish_species" (
	"fish_id" serial PRIMARY KEY NOT NULL,
	"common_name" varchar(100) NOT NULL,
	CONSTRAINT "fish_species_common_name_unique" UNIQUE("common_name")
);
--> statement-breakpoint
CREATE TABLE "fishing_zones" (
	"zone_id" serial PRIMARY KEY NOT NULL,
	"zone_code" varchar(20) NOT NULL,
	"zone_name" varchar(100) NOT NULL,
	"center_lat" numeric(9, 6) NOT NULL,
	"center_lng" numeric(9, 6) NOT NULL,
	CONSTRAINT "fishing_zones_zone_code_unique" UNIQUE("zone_code")
);
--> statement-breakpoint
CREATE TABLE "job_traces" (
	"job_trace_id" bigserial PRIMARY KEY NOT NULL,
	"job_id" bigint NOT NULL,
	"step_order" smallint NOT NULL,
	"step_name" varchar(100) NOT NULL,
	"status" varchar(20) NOT NULL,
	"message" text,
	"trace_metadata" jsonb,
	"started_at" timestamp with time zone DEFAULT now() NOT NULL,
	"finished_at" timestamp with time zone,
	CONSTRAINT "job_traces_job_id_step_order_unique" UNIQUE("job_id","step_order"),
	CONSTRAINT "job_traces_step_order_check" CHECK ("job_traces"."step_order" > 0),
	CONSTRAINT "job_traces_status_check" CHECK ("job_traces"."status" IN ('STARTED', 'COMPLETED', 'WAITING_HITL', 'FAILED', 'SKIPPED')),
	CONSTRAINT "job_traces_finished_after_started_check" CHECK ("job_traces"."finished_at" IS NULL OR "job_traces"."finished_at" >= "job_traces"."started_at")
);
--> statement-breakpoint
CREATE TABLE "jobs" (
	"job_id" bigserial PRIMARY KEY NOT NULL,
	"job_type" varchar(50) NOT NULL,
	"trip_id" integer,
	"triggered_by" integer,
	"status" varchar(20) DEFAULT 'PENDING' NOT NULL,
	"payload" jsonb,
	"result" jsonb,
	"error_message" text,
	"attempt_count" smallint DEFAULT 0 NOT NULL,
	"max_attempts" smallint DEFAULT 3 NOT NULL,
	"scheduled_at" timestamp with time zone DEFAULT now() NOT NULL,
	"started_at" timestamp with time zone,
	"completed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "jobs_job_type_check" CHECK ("jobs"."job_type" IN ('AUTO_SYNC_MARKET', 'TRIP_PLANNING', 'OVERDUE_WATCHDOG', 'TELEGRAM_DISPATCH', 'PROFIT_CALIBRATION')),
	CONSTRAINT "jobs_status_check" CHECK ("jobs"."status" IN ('PENDING', 'RUNNING', 'WAITING_HITL', 'COMPLETED', 'FAILED', 'CANCELLED')),
	CONSTRAINT "jobs_attempt_count_check" CHECK ("jobs"."attempt_count" >= 0),
	CONSTRAINT "jobs_max_attempts_check" CHECK ("jobs"."max_attempts" > 0),
	CONSTRAINT "jobs_completed_after_started_check" CHECK ("jobs"."completed_at" IS NULL OR "jobs"."started_at" IS NULL OR "jobs"."completed_at" >= "jobs"."started_at")
);
--> statement-breakpoint
CREATE TABLE "permissions" (
	"permission_id" serial PRIMARY KEY NOT NULL,
	"permission_code" varchar(100) NOT NULL,
	"resource" varchar(50) NOT NULL,
	"action" varchar(30) NOT NULL,
	"description" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "permissions_permission_code_unique" UNIQUE("permission_code"),
	CONSTRAINT "permissions_resource_action_unique" UNIQUE("resource","action")
);
--> statement-breakpoint
CREATE TABLE "ports" (
	"port_id" serial PRIMARY KEY NOT NULL,
	"port_name" varchar(100) NOT NULL,
	"latitude" numeric(9, 6) NOT NULL,
	"longitude" numeric(9, 6) NOT NULL,
	CONSTRAINT "ports_port_name_unique" UNIQUE("port_name")
);
--> statement-breakpoint
CREATE TABLE "role_permissions" (
	"role_id" integer NOT NULL,
	"permission_id" integer NOT NULL,
	"granted_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "role_permissions_role_id_permission_id_pk" PRIMARY KEY("role_id","permission_id")
);
--> statement-breakpoint
CREATE TABLE "roles" (
	"role_id" serial PRIMARY KEY NOT NULL,
	"role_code" varchar(30) NOT NULL,
	"role_name" varchar(100) NOT NULL,
	"description" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "roles_role_code_unique" UNIQUE("role_code")
);
--> statement-breakpoint
CREATE TABLE "telegram_notifications" (
	"notification_id" bigserial PRIMARY KEY NOT NULL,
	"trip_id" integer NOT NULL,
	"notification_type" varchar(20) NOT NULL,
	"external_message_id" varchar(100),
	"delivery_status" varchar(20) NOT NULL,
	"sent_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "telegram_notifications_type_check" CHECK ("telegram_notifications"."notification_type" IN ('DEPARTURE', 'ARRIVAL', 'OVERDUE_ALERT')),
	CONSTRAINT "telegram_notifications_delivery_status_check" CHECK ("telegram_notifications"."delivery_status" IN ('SENT', 'FAILED'))
);
--> statement-breakpoint
CREATE TABLE "trip_checkins" (
	"trip_id" integer PRIMARY KEY NOT NULL,
	"checked_in_by" integer NOT NULL,
	"actual_return_at" timestamp with time zone DEFAULT now() NOT NULL,
	"actual_profit" numeric(14, 2) NOT NULL
);
--> statement-breakpoint
CREATE TABLE "trip_checklists" (
	"trip_id" integer NOT NULL,
	"item_id" integer NOT NULL,
	"is_checked" boolean DEFAULT false NOT NULL,
	"checked_at" timestamp with time zone,
	CONSTRAINT "trip_checklists_trip_id_item_id_pk" PRIMARY KEY("trip_id","item_id")
);
--> statement-breakpoint
CREATE TABLE "trip_gps_logs" (
	"gps_log_id" bigserial PRIMARY KEY NOT NULL,
	"trip_id" integer NOT NULL,
	"latitude" numeric(9, 6) NOT NULL,
	"longitude" numeric(9, 6) NOT NULL,
	"recorded_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "trip_target_fishes" (
	"trip_id" integer NOT NULL,
	"fish_id" integer NOT NULL,
	CONSTRAINT "trip_target_fishes_trip_id_fish_id_pk" PRIMARY KEY("trip_id","fish_id")
);
--> statement-breakpoint
CREATE TABLE "trips" (
	"trip_id" serial PRIMARY KEY NOT NULL,
	"vessel_id" integer NOT NULL,
	"captain_id" integer NOT NULL,
	"departure_port_id" integer NOT NULL,
	"target_zone_id" integer NOT NULL,
	"fuel_liters" numeric(8, 2) NOT NULL,
	"fuel_price_per_liter" numeric(10, 2) NOT NULL,
	"ice_kg" numeric(8, 2) NOT NULL,
	"ice_price_per_kg" numeric(10, 2) NOT NULL,
	"planned_departure_at" timestamp with time zone NOT NULL,
	"estimated_return_at" timestamp with time zone NOT NULL,
	"overdue_tolerance_minutes" integer DEFAULT 90 NOT NULL,
	"estimated_gross_revenue" numeric(14, 2) NOT NULL,
	"status" varchar(20) DEFAULT 'DRAFT' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "trips_fuel_liters_check" CHECK ("trips"."fuel_liters" > 0),
	CONSTRAINT "trips_fuel_price_per_liter_check" CHECK ("trips"."fuel_price_per_liter" >= 0),
	CONSTRAINT "trips_ice_kg_check" CHECK ("trips"."ice_kg" >= 0),
	CONSTRAINT "trips_ice_price_per_kg_check" CHECK ("trips"."ice_price_per_kg" >= 0),
	CONSTRAINT "trips_overdue_tolerance_check" CHECK ("trips"."overdue_tolerance_minutes" > 0),
	CONSTRAINT "trips_estimated_gross_revenue_check" CHECK ("trips"."estimated_gross_revenue" >= 0),
	CONSTRAINT "trips_status_check" CHECK ("trips"."status" IN ('DRAFT', 'APPROVED', 'IN_PROGRESS', 'COMPLETED', 'OVERDUE', 'CANCELLED')),
	CONSTRAINT "trips_return_after_departure_check" CHECK ("trips"."estimated_return_at" > "trips"."planned_departure_at")
);
--> statement-breakpoint
CREATE TABLE "users" (
	"user_id" serial PRIMARY KEY NOT NULL,
	"role_id" integer NOT NULL,
	"full_name" varchar(100) NOT NULL,
	"phone_number" varchar(20),
	"is_demo_account" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "users_phone_number_unique" UNIQUE("phone_number")
);
--> statement-breakpoint
CREATE TABLE "vessels" (
	"vessel_id" serial PRIMARY KEY NOT NULL,
	"owner_id" integer NOT NULL,
	"home_port_id" integer NOT NULL,
	"vessel_name" varchar(100) NOT NULL,
	"engine_hp" integer NOT NULL,
	"fuel_consumption_l_per_km" numeric(6, 2) NOT NULL,
	"box_capacity_kg" numeric(8, 2) NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "vessels_engine_hp_check" CHECK ("vessels"."engine_hp" > 0),
	CONSTRAINT "vessels_fuel_consumption_check" CHECK ("vessels"."fuel_consumption_l_per_km" > 0),
	CONSTRAINT "vessels_box_capacity_check" CHECK ("vessels"."box_capacity_kg" > 0)
);
--> statement-breakpoint
CREATE TABLE "watchdog_alerts" (
	"alert_id" serial PRIMARY KEY NOT NULL,
	"trip_id" integer NOT NULL,
	"weather_id" integer NOT NULL,
	"last_gps_log_id" bigint,
	"triggered_at" timestamp with time zone DEFAULT now() NOT NULL,
	"is_simulated" boolean DEFAULT false NOT NULL,
	"resolution_status" varchar(20) DEFAULT 'OPEN' NOT NULL,
	"verified_by" integer,
	"verified_at" timestamp with time zone,
	"verification_notes" text,
	CONSTRAINT "watchdog_alerts_resolution_status_check" CHECK ("watchdog_alerts"."resolution_status" IN ('OPEN', 'VERIFIED_ARRIVED', 'ESCALATED_SAR'))
);
--> statement-breakpoint
CREATE TABLE "weather_snapshots" (
	"weather_id" serial PRIMARY KEY NOT NULL,
	"zone_id" integer NOT NULL,
	"wave_height_m" numeric(4, 2) NOT NULL,
	"wind_speed_knots" numeric(5, 2) NOT NULL,
	"precipitation_mm" numeric(6, 2) NOT NULL,
	"is_simulated" boolean DEFAULT false NOT NULL,
	"recorded_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "weather_snapshots_wave_height_check" CHECK ("weather_snapshots"."wave_height_m" >= 0),
	CONSTRAINT "weather_snapshots_wind_speed_check" CHECK ("weather_snapshots"."wind_speed_knots" >= 0),
	CONSTRAINT "weather_snapshots_precipitation_check" CHECK ("weather_snapshots"."precipitation_mm" >= 0)
);
--> statement-breakpoint
CREATE TABLE "zone_fish_seasons" (
	"zone_id" integer NOT NULL,
	"fish_id" integer NOT NULL,
	"month_number" smallint NOT NULL,
	"baseline_catch_kg" numeric(8, 2) NOT NULL,
	CONSTRAINT "zone_fish_seasons_zone_id_fish_id_month_number_pk" PRIMARY KEY("zone_id","fish_id","month_number"),
	CONSTRAINT "zone_fish_seasons_month_check" CHECK ("zone_fish_seasons"."month_number" BETWEEN 1 AND 12),
	CONSTRAINT "zone_fish_seasons_baseline_catch_check" CHECK ("zone_fish_seasons"."baseline_catch_kg" >= 0)
);
--> statement-breakpoint
ALTER TABLE "agent_trace_logs" ADD CONSTRAINT "agent_trace_logs_trip_id_trips_trip_id_fk" FOREIGN KEY ("trip_id") REFERENCES "public"."trips"("trip_id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "fish_checklist_mappings" ADD CONSTRAINT "fish_checklist_mappings_fish_id_fish_species_fish_id_fk" FOREIGN KEY ("fish_id") REFERENCES "public"."fish_species"("fish_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "fish_checklist_mappings" ADD CONSTRAINT "fish_checklist_mappings_item_id_checklist_items_item_id_fk" FOREIGN KEY ("item_id") REFERENCES "public"."checklist_items"("item_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "fish_market_prices" ADD CONSTRAINT "fish_market_prices_fish_id_fish_species_fish_id_fk" FOREIGN KEY ("fish_id") REFERENCES "public"."fish_species"("fish_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "fish_market_prices" ADD CONSTRAINT "fish_market_prices_port_id_ports_port_id_fk" FOREIGN KEY ("port_id") REFERENCES "public"."ports"("port_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "job_traces" ADD CONSTRAINT "job_traces_job_id_jobs_job_id_fk" FOREIGN KEY ("job_id") REFERENCES "public"."jobs"("job_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "jobs" ADD CONSTRAINT "jobs_trip_id_trips_trip_id_fk" FOREIGN KEY ("trip_id") REFERENCES "public"."trips"("trip_id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "jobs" ADD CONSTRAINT "jobs_triggered_by_users_user_id_fk" FOREIGN KEY ("triggered_by") REFERENCES "public"."users"("user_id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "role_permissions" ADD CONSTRAINT "role_permissions_role_id_roles_role_id_fk" FOREIGN KEY ("role_id") REFERENCES "public"."roles"("role_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "role_permissions" ADD CONSTRAINT "role_permissions_permission_id_permissions_permission_id_fk" FOREIGN KEY ("permission_id") REFERENCES "public"."permissions"("permission_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "telegram_notifications" ADD CONSTRAINT "telegram_notifications_trip_id_trips_trip_id_fk" FOREIGN KEY ("trip_id") REFERENCES "public"."trips"("trip_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trip_checkins" ADD CONSTRAINT "trip_checkins_trip_id_trips_trip_id_fk" FOREIGN KEY ("trip_id") REFERENCES "public"."trips"("trip_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trip_checkins" ADD CONSTRAINT "trip_checkins_checked_in_by_users_user_id_fk" FOREIGN KEY ("checked_in_by") REFERENCES "public"."users"("user_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trip_checklists" ADD CONSTRAINT "trip_checklists_trip_id_trips_trip_id_fk" FOREIGN KEY ("trip_id") REFERENCES "public"."trips"("trip_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trip_checklists" ADD CONSTRAINT "trip_checklists_item_id_checklist_items_item_id_fk" FOREIGN KEY ("item_id") REFERENCES "public"."checklist_items"("item_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trip_gps_logs" ADD CONSTRAINT "trip_gps_logs_trip_id_trips_trip_id_fk" FOREIGN KEY ("trip_id") REFERENCES "public"."trips"("trip_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trip_target_fishes" ADD CONSTRAINT "trip_target_fishes_trip_id_trips_trip_id_fk" FOREIGN KEY ("trip_id") REFERENCES "public"."trips"("trip_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trip_target_fishes" ADD CONSTRAINT "trip_target_fishes_fish_id_fish_species_fish_id_fk" FOREIGN KEY ("fish_id") REFERENCES "public"."fish_species"("fish_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trips" ADD CONSTRAINT "trips_vessel_id_vessels_vessel_id_fk" FOREIGN KEY ("vessel_id") REFERENCES "public"."vessels"("vessel_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trips" ADD CONSTRAINT "trips_captain_id_users_user_id_fk" FOREIGN KEY ("captain_id") REFERENCES "public"."users"("user_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trips" ADD CONSTRAINT "trips_departure_port_id_ports_port_id_fk" FOREIGN KEY ("departure_port_id") REFERENCES "public"."ports"("port_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trips" ADD CONSTRAINT "trips_target_zone_id_fishing_zones_zone_id_fk" FOREIGN KEY ("target_zone_id") REFERENCES "public"."fishing_zones"("zone_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "users" ADD CONSTRAINT "users_role_id_roles_role_id_fk" FOREIGN KEY ("role_id") REFERENCES "public"."roles"("role_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "vessels" ADD CONSTRAINT "vessels_owner_id_users_user_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."users"("user_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "vessels" ADD CONSTRAINT "vessels_home_port_id_ports_port_id_fk" FOREIGN KEY ("home_port_id") REFERENCES "public"."ports"("port_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "watchdog_alerts" ADD CONSTRAINT "watchdog_alerts_trip_id_trips_trip_id_fk" FOREIGN KEY ("trip_id") REFERENCES "public"."trips"("trip_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "watchdog_alerts" ADD CONSTRAINT "watchdog_alerts_weather_id_weather_snapshots_weather_id_fk" FOREIGN KEY ("weather_id") REFERENCES "public"."weather_snapshots"("weather_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "watchdog_alerts" ADD CONSTRAINT "watchdog_alerts_last_gps_log_id_trip_gps_logs_gps_log_id_fk" FOREIGN KEY ("last_gps_log_id") REFERENCES "public"."trip_gps_logs"("gps_log_id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "watchdog_alerts" ADD CONSTRAINT "watchdog_alerts_verified_by_users_user_id_fk" FOREIGN KEY ("verified_by") REFERENCES "public"."users"("user_id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "weather_snapshots" ADD CONSTRAINT "weather_snapshots_zone_id_fishing_zones_zone_id_fk" FOREIGN KEY ("zone_id") REFERENCES "public"."fishing_zones"("zone_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "zone_fish_seasons" ADD CONSTRAINT "zone_fish_seasons_zone_id_fishing_zones_zone_id_fk" FOREIGN KEY ("zone_id") REFERENCES "public"."fishing_zones"("zone_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "zone_fish_seasons" ADD CONSTRAINT "zone_fish_seasons_fish_id_fish_species_fish_id_fk" FOREIGN KEY ("fish_id") REFERENCES "public"."fish_species"("fish_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "idx_trace_session" ON "agent_trace_logs" USING btree ("session_id","step_order");--> statement-breakpoint
CREATE INDEX "idx_job_traces_job_step" ON "job_traces" USING btree ("job_id","step_order");--> statement-breakpoint
CREATE INDEX "idx_jobs_status_scheduled" ON "jobs" USING btree ("status","scheduled_at");--> statement-breakpoint
CREATE INDEX "idx_jobs_trip" ON "jobs" USING btree ("trip_id") WHERE "jobs"."trip_id" IS NOT NULL;--> statement-breakpoint
CREATE INDEX "idx_gps_trip_time" ON "trip_gps_logs" USING btree ("trip_id","recorded_at" DESC NULLS LAST);--> statement-breakpoint
CREATE INDEX "idx_trips_active_return" ON "trips" USING btree ("status","estimated_return_at");--> statement-breakpoint
CREATE VIEW "public"."v_zone_profit_calibration" AS (
  SELECT
    t.target_zone_id AS zone_id,
    COUNT(tc.trip_id) AS completed_trips_count,
    AVG(tc.actual_profit) AS avg_actual_profit,
    AVG(
      t.estimated_gross_revenue - (
        (t.fuel_liters * t.fuel_price_per_liter) +
        (t.ice_kg * t.ice_price_per_kg)
      )
    ) AS avg_estimated_net_profit
  FROM trips t
  JOIN trip_checkins tc ON t.trip_id = tc.trip_id
  GROUP BY t.target_zone_id
);--> statement-breakpoint
CREATE VIEW "public"."v_zone_weather_status" AS (
  SELECT
    w.weather_id,
    w.zone_id,
    w.wave_height_m,
    w.wind_speed_knots,
    w.precipitation_mm,
    w.is_simulated,
    w.recorded_at,
    CASE
      WHEN w.wave_height_m < 1.2 THEN 'HIJAU_AMAN'
      WHEN w.wave_height_m <= 1.8 THEN 'KUNING_WASPADA'
      ELSE 'MERAH_BAHAYA'
    END AS safety_status
  FROM weather_snapshots w
);