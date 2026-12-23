import type {
  NotificationModuleContract,
  SendDepartureNotificationInputDto,
  TelegramNotificationResultDto,
} from "./contract";
import type { NotificationRepository } from "./repository";

export class NotificationService implements NotificationModuleContract {
  constructor(private readonly repository: NotificationRepository) {}

  async sendDepartureNotification(
    input: SendDepartureNotificationInputDto,
  ): Promise<TelegramNotificationResultDto> {
    return this.sendNotification(input, "DEPARTURE");
  }

  async sendArrivalNotification(
    input: SendDepartureNotificationInputDto,
  ): Promise<TelegramNotificationResultDto> {
    return this.sendNotification(input, "ARRIVAL");
  }

  async sendOverdueAlertNotification(
    input: SendDepartureNotificationInputDto,
  ): Promise<TelegramNotificationResultDto> {
    return this.sendNotification(input, "OVERDUE_ALERT");
  }

  private async sendNotification(
    input: SendDepartureNotificationInputDto,
    notificationType: "DEPARTURE" | "ARRIVAL" | "OVERDUE_ALERT",
  ): Promise<TelegramNotificationResultDto> {
    const botToken = process.env.TELEGRAM_BOT_TOKEN?.trim();
    const chatId = process.env.TELEGRAM_POSKO_CHAT_ID?.trim();

    let deliveryStatus: "SENT" | "FAILED" = "SENT";
    let externalMessageId: string | null = null;
    let simulated = false;
    let errorMessage: string | null = null;

    if (!botToken || !chatId) {
      simulated = true;
      externalMessageId = `sim-tg-${notificationType.toLowerCase()}-${input.tripId}-${Date.now()}`;
    } else {
      try {
        const res = await fetch(
          `https://api.telegram.org/bot${botToken}/sendMessage`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              chat_id: chatId,
              text: input.messageText,
            }),
            signal: AbortSignal.timeout(8_000),
          },
        );

        if (!res.ok) {
          deliveryStatus = "FAILED";
          errorMessage = `Telegram API merespons HTTP ${res.status}`;
        } else {
          const data = (await res.json()) as {
            ok?: boolean;
            result?: { message_id?: number };
          };
          if (data.ok && data.result?.message_id !== undefined) {
            externalMessageId = String(data.result.message_id);
          } else {
            deliveryStatus = "FAILED";
            errorMessage = "Respons Telegram API tidak valid.";
          }
        }
      } catch (err) {
        deliveryStatus = "FAILED";
        errorMessage =
          err instanceof Error
            ? err.message
            : "Gagal menghubungi Telegram API.";
      }
    }

    const row = await this.repository.logNotification({
      tripId: input.tripId,
      notificationType,
      externalMessageId,
      deliveryStatus,
    });

    return {
      notificationId: row.notificationId,
      tripId: row.tripId,
      deliveryStatus: row.deliveryStatus,
      externalMessageId: row.externalMessageId ?? null,
      simulated,
      errorMessage,
      sentAt: row.sentAt.toISOString(),
    };
  }
}
