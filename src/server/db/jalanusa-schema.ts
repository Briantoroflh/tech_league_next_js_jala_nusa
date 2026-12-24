import { relations, sql } from "drizzle-orm";
import {
  bigint,
  bigserial,
  boolean,
  check,
  date,
  decimal,
  index,
  integer,
  jsonb,
  numeric,
  pgTable,
  pgView,
  primaryKey,
  serial,
  smallint,
  text,
  timestamp,
  unique,
  uniqueIndex,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";

// ============================================================================
// 1. MASTER DATA & PENGGUNA (TANPA ADMIN MANUAL)
// ============================================================================

export const ports = pgTable("ports", {
  portId: serial("port_id").primaryKey(),
  portName: varchar("port_name", { length: 100 }).notNull().unique(),
  latitude: decimal("latitude", { precision: 9, scale: 6 }).notNull(),
  longitude: decimal("longitude", { precision: 9, scale: 6 }).notNull(),
});

export const roles = pgTable("roles", {
  roleId: serial("role_id").primaryKey(),
  roleCode: varchar("role_code", { length: 30 }).notNull().unique(),
  roleName: varchar("role_name", { length: 100 }).notNull(),
  description: text("description"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const permissions = pgTable(
  "permissions",
  {
    permissionId: serial("permission_id").primaryKey(),
    permissionCode: varchar("permission_code", { length: 100 })
      .notNull()
      .unique(),
    resource: varchar("resource", { length: 50 }).notNull(),
    action: varchar("action", { length: 30 }).notNull(),
    description: text("description"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    unique("permissions_resource_action_unique").on(
      table.resource,
      table.action,
    ),
  ],
);

export const rolePermissions = pgTable(
  "role_permissions",
  {
    roleId: integer("role_id")
      .notNull()
      .references(() => roles.roleId, { onDelete: "cascade" }),
    permissionId: integer("permission_id")
      .notNull()
      .references(() => permissions.permissionId, { onDelete: "cascade" }),
    grantedAt: timestamp("granted_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [primaryKey({ columns: [table.roleId, table.permissionId] })],
);

export const users = pgTable(
  "users",
  {
    userId: serial("user_id").primaryKey(),
    roleId: integer("role_id").references(() => roles.roleId, {
      onDelete: "restrict",
    }),
    fullName: varchar("full_name", { length: 100 }).notNull(),
    phoneNumber: varchar("phone_number", { length: 20 }).unique(),
    email: varchar("email", { length: 255 }),
    address: text("address"),
    gender: varchar("gender", { length: 20 }),
    age: integer("age"),
    nik: varchar("nik", { length: 16 }).unique(),
    photoUser: text("photo_user"),
    isDemoAccount: boolean("is_demo_account").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    uniqueIndex("users_email_unique").on(table.email),
  ],
);

export const authUser = pgTable("auth_user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  phoneNumber: varchar("phone_number", { length: 20 }).unique(),
  address: text("address"),
  gender: varchar("gender", { length: 20 }),
  age: integer("age"),
  nik: varchar("nik", { length: 16 }).unique(),
  photoUser: text("photo_user"),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text("image"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const authSession = pgTable(
  "auth_session",
  {
    id: text("id").primaryKey(),
    expiresAt: timestamp("expires_at").notNull(),
    token: text("token").notNull().unique(),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    userId: text("user_id")
      .notNull()
      .references(() => authUser.id, { onDelete: "cascade" }),
  },
  (table) => [index("auth_session_user_id_idx").on(table.userId)],
);

export const authAccount = pgTable(
  "auth_account",
  {
    id: text("id").primaryKey(),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => authUser.id, { onDelete: "cascade" }),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: timestamp("access_token_expires_at"),
    refreshTokenExpiresAt: timestamp("refresh_token_expires_at"),
    scope: text("scope"),
    password: text("password"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (table) => [index("auth_account_user_id_idx").on(table.userId)],
);

export const authVerification = pgTable(
  "auth_verification",
  {
    id: text("id").primaryKey(),
    identifier: text("identifier").notNull(),
    value: text("value").notNull(),
    expiresAt: timestamp("expires_at").notNull(),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (table) => [index("auth_verification_identifier_idx").on(table.identifier)],
);

export const vessels = pgTable(
  "vessels",
  {
    vesselId: serial("vessel_id").primaryKey(),
    ownerId: integer("owner_id")
      .notNull()
      .references(() => users.userId, { onDelete: "restrict" }),
    homePortId: integer("home_port_id")
      .notNull()
      .references(() => ports.portId, { onDelete: "restrict" }),
    vesselName: varchar("vessel_name", { length: 100 }).notNull(),
    engineHp: integer("engine_hp").notNull(),
    fuelConsumptionLPerKm: decimal("fuel_consumption_l_per_km", {
      precision: 6,
      scale: 2,
    }).notNull(),
    boxCapacityKg: decimal("box_capacity_kg", {
      precision: 8,
      scale: 2,
    }).notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    check("vessels_engine_hp_check", sql`${table.engineHp} > 0`),
    check(
      "vessels_fuel_consumption_check",
      sql`${table.fuelConsumptionLPerKm} > 0`,
    ),
    check("vessels_box_capacity_check", sql`${table.boxCapacityKg} > 0`),
  ],
);

export const fishingZones = pgTable("fishing_zones", {
  zoneId: serial("zone_id").primaryKey(),
  zoneCode: varchar("zone_code", { length: 20 }).notNull().unique(),
  zoneName: varchar("zone_name", { length: 100 }).notNull(),
  centerLat: decimal("center_lat", { precision: 9, scale: 6 }).notNull(),
  centerLng: decimal("center_lng", { precision: 9, scale: 6 }).notNull(),
});

export const fishSpecies = pgTable("fish_species", {
  fishId: serial("fish_id").primaryKey(),
  commonName: varchar("common_name", { length: 100 }).notNull().unique(),
});

export const checklistItems = pgTable(
  "checklist_items",
  {
    itemId: serial("item_id").primaryKey(),
    itemName: varchar("item_name", { length: 150 }).notNull().unique(),
    category: varchar("category", { length: 30 })
      .$type<"BEKAL" | "ALAT_TANGKAP" | "KESELAMATAN">()
      .notNull(),
  },
  (table) => [
    check(
      "checklist_items_category_check",
      sql`${table.category} IN ('BEKAL', 'ALAT_TANGKAP', 'KESELAMATAN')`,
    ),
  ],
);

export const fishChecklistMappings = pgTable(
  "fish_checklist_mappings",
  {
    fishId: integer("fish_id")
      .notNull()
      .references(() => fishSpecies.fishId, { onDelete: "cascade" }),
    itemId: integer("item_id")
      .notNull()
      .references(() => checklistItems.itemId, { onDelete: "cascade" }),
  },
  (table) => [primaryKey({ columns: [table.fishId, table.itemId] })],
);

// ============================================================================
// 2. DATA PASAR (AUTO-SYNC) & CUACA LAUT (OPEN-METEO MARINE API)
// ============================================================================

export const fishMarketPrices = pgTable(
  "fish_market_prices",
  {
    priceId: serial("price_id").primaryKey(),
    fishId: integer("fish_id")
      .notNull()
      .references(() => fishSpecies.fishId, { onDelete: "cascade" }),
    portId: integer("port_id")
      .notNull()
      .references(() => ports.portId, { onDelete: "cascade" }),
    pricePerKg: numeric("price_per_kg", { precision: 12, scale: 2 }).notNull(),
    effectiveDate: date("effective_date").notNull(),
    dataSource: varchar("data_source", { length: 100 }).notNull(),
    syncedAt: timestamp("synced_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    unique("fish_market_prices_fish_port_date_unique").on(
      table.fishId,
      table.portId,
      table.effectiveDate,
    ),
    check("fish_market_prices_price_check", sql`${table.pricePerKg} >= 0`),
  ],
);

export const zoneFishSeasons = pgTable(
  "zone_fish_seasons",
  {
    zoneId: integer("zone_id")
      .notNull()
      .references(() => fishingZones.zoneId, { onDelete: "cascade" }),
    fishId: integer("fish_id")
      .notNull()
      .references(() => fishSpecies.fishId, { onDelete: "cascade" }),
    monthNumber: smallint("month_number").notNull(),
    baselineCatchKg: decimal("baseline_catch_kg", {
      precision: 8,
      scale: 2,
    }).notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.zoneId, table.fishId, table.monthNumber] }),
    check(
      "zone_fish_seasons_month_check",
      sql`${table.monthNumber} BETWEEN 1 AND 12`,
    ),
    check(
      "zone_fish_seasons_baseline_catch_check",
      sql`${table.baselineCatchKg} >= 0`,
    ),
  ],
);

export const weatherSnapshots = pgTable(
  "weather_snapshots",
  {
    weatherId: serial("weather_id").primaryKey(),
    zoneId: integer("zone_id")
      .notNull()
      .references(() => fishingZones.zoneId, { onDelete: "cascade" }),
    waveHeightM: decimal("wave_height_m", {
      precision: 4,
      scale: 2,
    }).notNull(),
    windSpeedKnots: decimal("wind_speed_knots", {
      precision: 5,
      scale: 2,
    }).notNull(),
    precipitationMm: decimal("precipitation_mm", {
      precision: 6,
      scale: 2,
    }).notNull(),
    isSimulated: boolean("is_simulated").notNull().default(false),
    recordedAt: timestamp("recorded_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    check("weather_snapshots_wave_height_check", sql`${table.waveHeightM} >= 0`),
    check(
      "weather_snapshots_wind_speed_check",
      sql`${table.windSpeedKnots} >= 0`,
    ),
    check(
      "weather_snapshots_precipitation_check",
      sql`${table.precipitationMm} >= 0`,
    ),
  ],
);

// ============================================================================
// 3. OPERASIONAL PELAYARAN, HITL & CHECK-IN
// ============================================================================

export const trips = pgTable(
  "trips",
  {
    tripId: serial("trip_id").primaryKey(),
    vesselId: integer("vessel_id")
      .notNull()
      .references(() => vessels.vesselId, { onDelete: "restrict" }),
    captainId: integer("captain_id")
      .notNull()
      .references(() => users.userId, { onDelete: "restrict" }),
    departurePortId: integer("departure_port_id")
      .notNull()
      .references(() => ports.portId, { onDelete: "restrict" }),
    targetZoneId: integer("target_zone_id")
      .notNull()
      .references(() => fishingZones.zoneId, { onDelete: "restrict" }),
    fuelLiters: decimal("fuel_liters", { precision: 8, scale: 2 }).notNull(),
    fuelPricePerLiter: numeric("fuel_price_per_liter", {
      precision: 10,
      scale: 2,
    }).notNull(),
    iceKg: decimal("ice_kg", { precision: 8, scale: 2 }).notNull(),
    icePricePerKg: numeric("ice_price_per_kg", {
      precision: 10,
      scale: 2,
    }).notNull(),
    plannedDepartureAt: timestamp("planned_departure_at", {
      withTimezone: true,
    }).notNull(),
    estimatedReturnAt: timestamp("estimated_return_at", {
      withTimezone: true,
    }).notNull(),
    overdueToleranceMinutes: integer("overdue_tolerance_minutes")
      .notNull()
      .default(90),
    estimatedGrossRevenue: numeric("estimated_gross_revenue", {
      precision: 14,
      scale: 2,
    }).notNull(),
    status: varchar("status", { length: 20 })
      .$type<
        | "DRAFT"
        | "APPROVED"
        | "IN_PROGRESS"
        | "COMPLETED"
        | "OVERDUE"
        | "CANCELLED"
      >()
      .notNull()
      .default("DRAFT"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("idx_trips_active_return").on(table.status, table.estimatedReturnAt),
    check("trips_fuel_liters_check", sql`${table.fuelLiters} > 0`),
    check(
      "trips_fuel_price_per_liter_check",
      sql`${table.fuelPricePerLiter} >= 0`,
    ),
    check("trips_ice_kg_check", sql`${table.iceKg} >= 0`),
    check("trips_ice_price_per_kg_check", sql`${table.icePricePerKg} >= 0`),
    check(
      "trips_overdue_tolerance_check",
      sql`${table.overdueToleranceMinutes} > 0`,
    ),
    check(
      "trips_estimated_gross_revenue_check",
      sql`${table.estimatedGrossRevenue} >= 0`,
    ),
    check(
      "trips_status_check",
      sql`${table.status} IN ('DRAFT', 'APPROVED', 'IN_PROGRESS', 'COMPLETED', 'OVERDUE', 'CANCELLED')`,
    ),
    check(
      "trips_return_after_departure_check",
      sql`${table.estimatedReturnAt} > ${table.plannedDepartureAt}`,
    ),
  ],
);

export const tripTargetFishes = pgTable(
  "trip_target_fishes",
  {
    tripId: integer("trip_id")
      .notNull()
      .references(() => trips.tripId, { onDelete: "cascade" }),
    fishId: integer("fish_id")
      .notNull()
      .references(() => fishSpecies.fishId, { onDelete: "restrict" }),
  },
  (table) => [primaryKey({ columns: [table.tripId, table.fishId] })],
);

export const tripChecklists = pgTable(
  "trip_checklists",
  {
    tripId: integer("trip_id")
      .notNull()
      .references(() => trips.tripId, { onDelete: "cascade" }),
    itemId: integer("item_id")
      .notNull()
      .references(() => checklistItems.itemId, { onDelete: "restrict" }),
    isChecked: boolean("is_checked").notNull().default(false),
    checkedAt: timestamp("checked_at", { withTimezone: true }),
  },
  (table) => [primaryKey({ columns: [table.tripId, table.itemId] })],
);

export const tripCheckins = pgTable("trip_checkins", {
  tripId: integer("trip_id")
    .primaryKey()
    .references(() => trips.tripId, { onDelete: "cascade" }),
  checkedInBy: integer("checked_in_by")
    .notNull()
    .references(() => users.userId, { onDelete: "restrict" }),
  actualReturnAt: timestamp("actual_return_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  actualProfit: numeric("actual_profit", { precision: 14, scale: 2 }).notNull(),
});

// ============================================================================
// 4. KESELAMATAN (LAST KNOWN GPS & WATCHDOG), NOTIFIKASI & LIVE AGENT TRACE
// ============================================================================

export const tripGpsLogs = pgTable(
  "trip_gps_logs",
  {
    gpsLogId: bigserial("gps_log_id", { mode: "number" }).primaryKey(),
    tripId: integer("trip_id")
      .notNull()
      .references(() => trips.tripId, { onDelete: "cascade" }),
    latitude: decimal("latitude", { precision: 9, scale: 6 }).notNull(),
    longitude: decimal("longitude", { precision: 9, scale: 6 }).notNull(),
    recordedAt: timestamp("recorded_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("idx_gps_trip_time").on(table.tripId, table.recordedAt.desc()),
  ],
);

export const watchdogAlerts = pgTable(
  "watchdog_alerts",
  {
    alertId: serial("alert_id").primaryKey(),
    tripId: integer("trip_id")
      .notNull()
      .references(() => trips.tripId, { onDelete: "cascade" }),
    weatherId: integer("weather_id")
      .notNull()
      .references(() => weatherSnapshots.weatherId, { onDelete: "restrict" }),
    lastGpsLogId: bigint("last_gps_log_id", { mode: "number" }).references(
      () => tripGpsLogs.gpsLogId,
      { onDelete: "set null" },
    ),
    triggeredAt: timestamp("triggered_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    isSimulated: boolean("is_simulated").notNull().default(false),
    resolutionStatus: varchar("resolution_status", { length: 20 })
      .$type<"OPEN" | "VERIFIED_ARRIVED" | "ESCALATED_SAR">()
      .notNull()
      .default("OPEN"),
    verifiedBy: integer("verified_by").references(() => users.userId, {
      onDelete: "restrict",
    }),
    verifiedAt: timestamp("verified_at", { withTimezone: true }),
    verificationNotes: text("verification_notes"),
  },
  (table) => [
    check(
      "watchdog_alerts_resolution_status_check",
      sql`${table.resolutionStatus} IN ('OPEN', 'VERIFIED_ARRIVED', 'ESCALATED_SAR')`,
    ),
  ],
);

export const telegramNotifications = pgTable(
  "telegram_notifications",
  {
    notificationId: bigserial("notification_id", {
      mode: "number",
    }).primaryKey(),
    tripId: integer("trip_id")
      .notNull()
      .references(() => trips.tripId, { onDelete: "cascade" }),
    notificationType: varchar("notification_type", { length: 20 })
      .$type<"DEPARTURE" | "ARRIVAL" | "OVERDUE_ALERT">()
      .notNull(),
    externalMessageId: varchar("external_message_id", { length: 100 }),
    deliveryStatus: varchar("delivery_status", { length: 20 })
      .$type<"SENT" | "FAILED">()
      .notNull(),
    sentAt: timestamp("sent_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    check(
      "telegram_notifications_type_check",
      sql`${table.notificationType} IN ('DEPARTURE', 'ARRIVAL', 'OVERDUE_ALERT')`,
    ),
    check(
      "telegram_notifications_delivery_status_check",
      sql`${table.deliveryStatus} IN ('SENT', 'FAILED')`,
    ),
  ],
);

export const agentTraceLogs = pgTable(
  "agent_trace_logs",
  {
    traceId: bigserial("trace_id", { mode: "number" }).primaryKey(),
    sessionId: uuid("session_id").notNull(),
    tripId: integer("trip_id").references(() => trips.tripId, {
      onDelete: "set null",
    }),
    stepOrder: smallint("step_order").notNull(),
    toolName: varchar("tool_name", { length: 60 }).notNull(),
    status: varchar("status", { length: 20 })
      .$type<
        "PROCESSING" | "COMPLETED" | "WAITING_HITL" | "ALARM_ACTIVE" | "FAILED"
      >()
      .notNull(),
    payloadMetadata: jsonb("payload_metadata"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("idx_trace_session").on(table.sessionId, table.stepOrder),
    check(
      "agent_trace_logs_status_check",
      sql`${table.status} IN ('PROCESSING', 'COMPLETED', 'WAITING_HITL', 'ALARM_ACTIVE', 'FAILED')`,
    ),
  ],
);

// ============================================================================
// 5. BACKGROUND JOBS & JOB TRACES (EKSEKUSI ASINKRON & OBSERVABILITAS)
// ============================================================================

export const jobs = pgTable(
  "jobs",
  {
    jobId: bigserial("job_id", { mode: "number" }).primaryKey(),
    jobType: varchar("job_type", { length: 50 })
      .$type<
        | "AUTO_SYNC_MARKET"
        | "TRIP_PLANNING"
        | "OVERDUE_WATCHDOG"
        | "TELEGRAM_DISPATCH"
        | "PROFIT_CALIBRATION"
      >()
      .notNull(),
    tripId: integer("trip_id").references(() => trips.tripId, {
      onDelete: "set null",
    }),
    triggeredBy: integer("triggered_by").references(() => users.userId, {
      onDelete: "set null",
    }),
    status: varchar("status", { length: 20 })
      .$type<
        | "PENDING"
        | "RUNNING"
        | "WAITING_HITL"
        | "COMPLETED"
        | "FAILED"
        | "CANCELLED"
      >()
      .notNull()
      .default("PENDING"),
    payload: jsonb("payload"),
    result: jsonb("result"),
    errorMessage: text("error_message"),
    attemptCount: smallint("attempt_count").notNull().default(0),
    maxAttempts: smallint("max_attempts").notNull().default(3),
    scheduledAt: timestamp("scheduled_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    startedAt: timestamp("started_at", { withTimezone: true }),
    completedAt: timestamp("completed_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("idx_jobs_status_scheduled").on(table.status, table.scheduledAt),
    index("idx_jobs_trip")
      .on(table.tripId)
      .where(sql`${table.tripId} IS NOT NULL`),
    check(
      "jobs_job_type_check",
      sql`${table.jobType} IN ('AUTO_SYNC_MARKET', 'TRIP_PLANNING', 'OVERDUE_WATCHDOG', 'TELEGRAM_DISPATCH', 'PROFIT_CALIBRATION')`,
    ),
    check(
      "jobs_status_check",
      sql`${table.status} IN ('PENDING', 'RUNNING', 'WAITING_HITL', 'COMPLETED', 'FAILED', 'CANCELLED')`,
    ),
    check("jobs_attempt_count_check", sql`${table.attemptCount} >= 0`),
    check("jobs_max_attempts_check", sql`${table.maxAttempts} > 0`),
    check(
      "jobs_completed_after_started_check",
      sql`${table.completedAt} IS NULL OR ${table.startedAt} IS NULL OR ${table.completedAt} >= ${table.startedAt}`,
    ),
  ],
);

export const jobTraces = pgTable(
  "job_traces",
  {
    jobTraceId: bigserial("job_trace_id", { mode: "number" }).primaryKey(),
    jobId: bigint("job_id", { mode: "number" })
      .notNull()
      .references(() => jobs.jobId, { onDelete: "cascade" }),
    stepOrder: smallint("step_order").notNull(),
    stepName: varchar("step_name", { length: 100 }).notNull(),
    status: varchar("status", { length: 20 })
      .$type<"STARTED" | "COMPLETED" | "WAITING_HITL" | "FAILED" | "SKIPPED">()
      .notNull(),
    message: text("message"),
    traceMetadata: jsonb("trace_metadata"),
    startedAt: timestamp("started_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    finishedAt: timestamp("finished_at", { withTimezone: true }),
  },
  (table) => [
    unique("job_traces_job_id_step_order_unique").on(
      table.jobId,
      table.stepOrder,
    ),
    index("idx_job_traces_job_step").on(table.jobId, table.stepOrder),
    check("job_traces_step_order_check", sql`${table.stepOrder} > 0`),
    check(
      "job_traces_status_check",
      sql`${table.status} IN ('STARTED', 'COMPLETED', 'WAITING_HITL', 'FAILED', 'SKIPPED')`,
    ),
    check(
      "job_traces_finished_after_started_check",
      sql`${table.finishedAt} IS NULL OR ${table.finishedAt} >= ${table.startedAt}`,
    ),
  ],
);

// ============================================================================
// 5B. PERINGATAN BENCANA LAUT (GEMPA, TSUNAMI, GELOMBANG EKSTREM)
// ============================================================================

export const hazardEvents = pgTable(
  "hazard_events",
  {
    hazardEventId: serial("hazard_event_id").primaryKey(),
    hazardType: varchar("hazard_type", { length: 30 })
      .$type<"TSUNAMI_EARTHQUAKE" | "EARTHQUAKE" | "EXTREME_WAVE">()
      .notNull(),
    severity: varchar("severity", { length: 20 })
      .$type<"WASPADA" | "SIAGA" | "AWAS">()
      .notNull(),
    source: varchar("source", { length: 20 })
      .$type<"BMKG" | "MARINE_WEATHER" | "SIMULATION">()
      .notNull(),
    externalRef: varchar("external_ref", { length: 120 }),
    title: varchar("title", { length: 200 }).notNull(),
    description: text("description").notNull(),
    magnitude: decimal("magnitude", { precision: 4, scale: 1 }),
    depthKm: decimal("depth_km", { precision: 6, scale: 1 }),
    waveHeightM: decimal("wave_height_m", { precision: 4, scale: 2 }),
    epicenterLat: decimal("epicenter_lat", { precision: 9, scale: 6 }).notNull(),
    epicenterLng: decimal("epicenter_lng", { precision: 9, scale: 6 }).notNull(),
    radiusKm: decimal("radius_km", { precision: 7, scale: 1 }).notNull(),
    hasTsunamiPotential: boolean("has_tsunami_potential")
      .notNull()
      .default(false),
    isSimulated: boolean("is_simulated").notNull().default(false),
    status: varchar("status", { length: 20 })
      .$type<"ACTIVE" | "RESOLVED">()
      .notNull()
      .default("ACTIVE"),
    telegramDeliveryStatus: varchar("telegram_delivery_status", {
      length: 20,
    }).$type<"SENT" | "FAILED">(),
    triggeredBy: integer("triggered_by").references(() => users.userId, {
      onDelete: "set null",
    }),
    resolvedBy: integer("resolved_by").references(() => users.userId, {
      onDelete: "set null",
    }),
    occurredAt: timestamp("occurred_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    resolvedAt: timestamp("resolved_at", { withTimezone: true }),
  },
  (table) => [
    uniqueIndex("hazard_events_external_ref_unique").on(table.externalRef),
    index("idx_hazard_events_status").on(table.status, table.createdAt),
    check(
      "hazard_events_type_check",
      sql`${table.hazardType} IN ('TSUNAMI_EARTHQUAKE', 'EARTHQUAKE', 'EXTREME_WAVE')`,
    ),
    check(
      "hazard_events_severity_check",
      sql`${table.severity} IN ('WASPADA', 'SIAGA', 'AWAS')`,
    ),
    check(
      "hazard_events_source_check",
      sql`${table.source} IN ('BMKG', 'MARINE_WEATHER', 'SIMULATION')`,
    ),
    check(
      "hazard_events_status_check",
      sql`${table.status} IN ('ACTIVE', 'RESOLVED')`,
    ),
    check("hazard_events_radius_check", sql`${table.radiusKm} > 0`),
  ],
);

export const hazardTripExposures = pgTable(
  "hazard_trip_exposures",
  {
    hazardEventId: integer("hazard_event_id")
      .notNull()
      .references(() => hazardEvents.hazardEventId, { onDelete: "cascade" }),
    tripId: integer("trip_id")
      .notNull()
      .references(() => trips.tripId, { onDelete: "cascade" }),
    distanceKm: decimal("distance_km", { precision: 8, scale: 2 }).notNull(),
    positionSource: varchar("position_source", { length: 20 })
      .$type<"LAST_GPS" | "TARGET_ZONE">()
      .notNull(),
    guidanceCode: varchar("guidance_code", { length: 30 })
      .$type<
        "MOVE_TO_DEEP_SEA" | "EVACUATE_HIGH_GROUND" | "SEEK_SAFE_WATERS"
      >()
      .notNull(),
    responseStatus: varchar("response_status", { length: 20 })
      .$type<"PENDING" | "SAFE" | "SOS">()
      .notNull()
      .default("PENDING"),
    respondedAt: timestamp("responded_at", { withTimezone: true }),
    respondedBy: integer("responded_by").references(() => users.userId, {
      onDelete: "set null",
    }),
    responseLat: decimal("response_lat", { precision: 9, scale: 6 }),
    responseLng: decimal("response_lng", { precision: 9, scale: 6 }),
    responseNotes: text("response_notes"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    primaryKey({ columns: [table.hazardEventId, table.tripId] }),
    index("idx_hazard_exposures_trip").on(table.tripId),
    check(
      "hazard_trip_exposures_position_source_check",
      sql`${table.positionSource} IN ('LAST_GPS', 'TARGET_ZONE')`,
    ),
    check(
      "hazard_trip_exposures_guidance_check",
      sql`${table.guidanceCode} IN ('MOVE_TO_DEEP_SEA', 'EVACUATE_HIGH_GROUND', 'SEEK_SAFE_WATERS')`,
    ),
    check(
      "hazard_trip_exposures_response_check",
      sql`${table.responseStatus} IN ('PENDING', 'SAFE', 'SOS')`,
    ),
  ],
);

// ============================================================================
// 6. DATABASE VIEWS (PENGGANTI KOLOM TURUNAN AGAR TETAP 3NF)
// ============================================================================

export const vZoneWeatherStatus = pgView("v_zone_weather_status", {
  weatherId: integer("weather_id").notNull(),
  zoneId: integer("zone_id").notNull(),
  waveHeightM: decimal("wave_height_m", { precision: 4, scale: 2 }).notNull(),
  windSpeedKnots: decimal("wind_speed_knots", {
    precision: 5,
    scale: 2,
  }).notNull(),
  precipitationMm: decimal("precipitation_mm", {
    precision: 6,
    scale: 2,
  }).notNull(),
  isSimulated: boolean("is_simulated").notNull(),
  recordedAt: timestamp("recorded_at", { withTimezone: true }).notNull(),
  safetyStatus: varchar("safety_status", { length: 20 })
    .$type<"HIJAU_AMAN" | "KUNING_WASPADA" | "MERAH_BAHAYA">()
    .notNull(),
}).as(sql`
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
`);

export const vZoneProfitCalibration = pgView("v_zone_profit_calibration", {
  zoneId: integer("zone_id").notNull(),
  completedTripsCount: bigint("completed_trips_count", {
    mode: "number",
  }).notNull(),
  avgActualProfit: numeric("avg_actual_profit"),
  avgEstimatedNetProfit: numeric("avg_estimated_net_profit"),
}).as(sql`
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
`);

// ============================================================================
// 7. DRIZZLE RELATIONS
// ============================================================================

export const portsRelations = relations(ports, ({ many }) => ({
  vessels: many(vessels),
  fishMarketPrices: many(fishMarketPrices),
  trips: many(trips),
}));

export const rolesRelations = relations(roles, ({ many }) => ({
  users: many(users),
  rolePermissions: many(rolePermissions),
}));

export const permissionsRelations = relations(permissions, ({ many }) => ({
  rolePermissions: many(rolePermissions),
}));

export const rolePermissionsRelations = relations(
  rolePermissions,
  ({ one }) => ({
    role: one(roles, {
      fields: [rolePermissions.roleId],
      references: [roles.roleId],
    }),
    permission: one(permissions, {
      fields: [rolePermissions.permissionId],
      references: [permissions.permissionId],
    }),
  }),
);

export const usersRelations = relations(users, ({ one, many }) => ({
  role: one(roles, {
    fields: [users.roleId],
    references: [roles.roleId],
  }),
  vessels: many(vessels),
  captainedTrips: many(trips),
  tripCheckins: many(tripCheckins),
  verifiedWatchdogAlerts: many(watchdogAlerts),
  triggeredJobs: many(jobs),
}));

export const vesselsRelations = relations(vessels, ({ one, many }) => ({
  owner: one(users, {
    fields: [vessels.ownerId],
    references: [users.userId],
  }),
  homePort: one(ports, {
    fields: [vessels.homePortId],
    references: [ports.portId],
  }),
  trips: many(trips),
}));

export const fishingZonesRelations = relations(fishingZones, ({ many }) => ({
  seasons: many(zoneFishSeasons),
  weatherSnapshots: many(weatherSnapshots),
  trips: many(trips),
}));

export const fishSpeciesRelations = relations(fishSpecies, ({ many }) => ({
  checklistMappings: many(fishChecklistMappings),
  marketPrices: many(fishMarketPrices),
  seasons: many(zoneFishSeasons),
  tripTargets: many(tripTargetFishes),
}));

export const checklistItemsRelations = relations(
  checklistItems,
  ({ many }) => ({
    fishMappings: many(fishChecklistMappings),
    tripChecklists: many(tripChecklists),
  }),
);

export const fishChecklistMappingsRelations = relations(
  fishChecklistMappings,
  ({ one }) => ({
    fish: one(fishSpecies, {
      fields: [fishChecklistMappings.fishId],
      references: [fishSpecies.fishId],
    }),
    item: one(checklistItems, {
      fields: [fishChecklistMappings.itemId],
      references: [checklistItems.itemId],
    }),
  }),
);

export const fishMarketPricesRelations = relations(
  fishMarketPrices,
  ({ one }) => ({
    fish: one(fishSpecies, {
      fields: [fishMarketPrices.fishId],
      references: [fishSpecies.fishId],
    }),
    port: one(ports, {
      fields: [fishMarketPrices.portId],
      references: [ports.portId],
    }),
  }),
);

export const zoneFishSeasonsRelations = relations(
  zoneFishSeasons,
  ({ one }) => ({
    zone: one(fishingZones, {
      fields: [zoneFishSeasons.zoneId],
      references: [fishingZones.zoneId],
    }),
    fish: one(fishSpecies, {
      fields: [zoneFishSeasons.fishId],
      references: [fishSpecies.fishId],
    }),
  }),
);

export const weatherSnapshotsRelations = relations(
  weatherSnapshots,
  ({ one, many }) => ({
    zone: one(fishingZones, {
      fields: [weatherSnapshots.zoneId],
      references: [fishingZones.zoneId],
    }),
    watchdogAlerts: many(watchdogAlerts),
  }),
);

export const tripsRelations = relations(trips, ({ one, many }) => ({
  vessel: one(vessels, {
    fields: [trips.vesselId],
    references: [vessels.vesselId],
  }),
  captain: one(users, {
    fields: [trips.captainId],
    references: [users.userId],
  }),
  departurePort: one(ports, {
    fields: [trips.departurePortId],
    references: [ports.portId],
  }),
  targetZone: one(fishingZones, {
    fields: [trips.targetZoneId],
    references: [fishingZones.zoneId],
  }),
  targetFishes: many(tripTargetFishes),
  checklists: many(tripChecklists),
  checkin: one(tripCheckins, {
    fields: [trips.tripId],
    references: [tripCheckins.tripId],
  }),
  gpsLogs: many(tripGpsLogs),
  watchdogAlerts: many(watchdogAlerts),
  telegramNotifications: many(telegramNotifications),
  agentTraceLogs: many(agentTraceLogs),
  jobs: many(jobs),
}));

export const tripTargetFishesRelations = relations(
  tripTargetFishes,
  ({ one }) => ({
    trip: one(trips, {
      fields: [tripTargetFishes.tripId],
      references: [trips.tripId],
    }),
    fish: one(fishSpecies, {
      fields: [tripTargetFishes.fishId],
      references: [fishSpecies.fishId],
    }),
  }),
);

export const tripChecklistsRelations = relations(tripChecklists, ({ one }) => ({
  trip: one(trips, {
    fields: [tripChecklists.tripId],
    references: [trips.tripId],
  }),
  item: one(checklistItems, {
    fields: [tripChecklists.itemId],
    references: [checklistItems.itemId],
  }),
}));

export const tripCheckinsRelations = relations(tripCheckins, ({ one }) => ({
  trip: one(trips, {
    fields: [tripCheckins.tripId],
    references: [trips.tripId],
  }),
  checkedInByUser: one(users, {
    fields: [tripCheckins.checkedInBy],
    references: [users.userId],
  }),
}));

export const tripGpsLogsRelations = relations(tripGpsLogs, ({ one, many }) => ({
  trip: one(trips, {
    fields: [tripGpsLogs.tripId],
    references: [trips.tripId],
  }),
  watchdogAlerts: many(watchdogAlerts),
}));

export const watchdogAlertsRelations = relations(watchdogAlerts, ({ one }) => ({
  trip: one(trips, {
    fields: [watchdogAlerts.tripId],
    references: [trips.tripId],
  }),
  weather: one(weatherSnapshots, {
    fields: [watchdogAlerts.weatherId],
    references: [weatherSnapshots.weatherId],
  }),
  lastGpsLog: one(tripGpsLogs, {
    fields: [watchdogAlerts.lastGpsLogId],
    references: [tripGpsLogs.gpsLogId],
  }),
  verifiedByUser: one(users, {
    fields: [watchdogAlerts.verifiedBy],
    references: [users.userId],
  }),
}));

export const telegramNotificationsRelations = relations(
  telegramNotifications,
  ({ one }) => ({
    trip: one(trips, {
      fields: [telegramNotifications.tripId],
      references: [trips.tripId],
    }),
  }),
);

export const agentTraceLogsRelations = relations(agentTraceLogs, ({ one }) => ({
  trip: one(trips, {
    fields: [agentTraceLogs.tripId],
    references: [trips.tripId],
  }),
}));

export const jobsRelations = relations(jobs, ({ one, many }) => ({
  trip: one(trips, {
    fields: [jobs.tripId],
    references: [trips.tripId],
  }),
  triggeredByUser: one(users, {
    fields: [jobs.triggeredBy],
    references: [users.userId],
  }),
  traces: many(jobTraces),
}));

export const jobTracesRelations = relations(jobTraces, ({ one }) => ({
  job: one(jobs, {
    fields: [jobTraces.jobId],
    references: [jobs.jobId],
  }),
}));

// ============================================================================
// 6. TRIP INSIGHTS (CACHE HASIL ANALISIS LLM RIWAYAT PELAYARAN)
// ============================================================================

export const tripInsights = pgTable(
  "trip_insights",
  {
    insightId: bigserial("insight_id", { mode: "number" }).primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.userId, { onDelete: "cascade" }),
    scope: varchar("scope", { length: 20 })
      .$type<"OVERALL" | "SINGLE_TRIP">()
      .notNull(),
    tripId: integer("trip_id").references(() => trips.tripId, {
      onDelete: "cascade",
    }),
    contextHash: varchar("context_hash", { length: 64 }).notNull(),
    itemsJson: jsonb("items_json")
      .$type<
        Array<{
          severity: "negative" | "warning" | "positive";
          headline: string;
          detail: string;
        }>
      >()
      .notNull(),
    source: varchar("source", { length: 20 })
      .$type<"LLM" | "FALLBACK">()
      .notNull()
      .default("LLM"),
    modelName: varchar("model_name", { length: 120 }),
    generatedAt: timestamp("generated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("idx_trip_insights_lookup").on(
      table.userId,
      table.scope,
      table.tripId,
      table.generatedAt,
    ),
  ],
);

export const tripInsightsRelations = relations(tripInsights, ({ one }) => ({
  user: one(users, {
    fields: [tripInsights.userId],
    references: [users.userId],
  }),
  trip: one(trips, {
    fields: [tripInsights.tripId],
    references: [trips.tripId],
  }),
}));
