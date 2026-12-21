export type TelegramDeliveryStatus = "SENT" | "FAILED";

export interface TelegramNotificationResultDto {
  notificationId: number;
  tripId: number;
  deliveryStatus: TelegramDeliveryStatus;
  externalMessageId: string | null;
  simulated: boolean;
  errorMessage: string | null;
  sentAt: string;
}
