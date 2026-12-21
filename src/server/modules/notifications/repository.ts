import type { Database } from "@/server/db";
import { telegramNotifications } from "@/server/db/jalanusa-schema";
import type { TelegramDeliveryStatus } from "./contract";

export class NotificationRepository {
  constructor(private readonly db: Database) {}

  async logNotification(input: {
    tripId: number;
    notificationType: "DEPARTURE" | "ARRIVAL" | "OVERDUE_ALERT";
    externalMessageId: string | null;
    deliveryStatus: TelegramDeliveryStatus;
  }) {
    const [row] = await this.db
      .insert(telegramNotifications)
      .values({
        tripId: input.tripId,
        notificationType: input.notificationType,
        externalMessageId: input.externalMessageId,
        deliveryStatus: input.deliveryStatus,
      })
      .returning();

    return row;
  }
}
