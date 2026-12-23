import type { SendDepartureNotificationInputDto } from "./dto/send-departure-notification-dto";
import type {
  TelegramDeliveryStatus,
  TelegramNotificationResultDto,
} from "./dto/telegram-notification-result-dto";

export type {
  SendDepartureNotificationInputDto,
  TelegramDeliveryStatus,
  TelegramNotificationResultDto,
};

export interface NotificationModuleContract {
  sendDepartureNotification(
    input: SendDepartureNotificationInputDto,
  ): Promise<TelegramNotificationResultDto>;
  sendArrivalNotification(
    input: SendDepartureNotificationInputDto,
  ): Promise<TelegramNotificationResultDto>;
  sendOverdueAlertNotification(
    input: SendDepartureNotificationInputDto,
  ): Promise<TelegramNotificationResultDto>;
}
