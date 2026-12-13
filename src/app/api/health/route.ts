import { sql } from "drizzle-orm";
import { db } from "@/server/db";
import { checkUploadBucket } from "@/server/storage";

export async function GET() {
  const [database, objectStorage] = await Promise.allSettled([
    db.execute(sql`select 1`),
    checkUploadBucket(),
  ]);

  if (database.status === "rejected") {
    console.error("Neon Postgres health check failed", database.reason);
  }
  if (objectStorage.status === "rejected") {
    console.error("Neon object storage health check failed", objectStorage.reason);
  }

  const services = {
    database: database.status === "fulfilled" ? "ok" : "unavailable",
    objectStorage:
      objectStorage.status === "fulfilled" ? "ok" : "unavailable",
  };
  const healthy = Object.values(services).every((status) => status === "ok");

  return Response.json(
    { status: healthy ? "ok" : "unavailable", services },
    { status: healthy ? 200 : 503 },
  );
}
