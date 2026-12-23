export interface CheckinTripResultDto {
  tripId: number;
  status: "COMPLETED";
  checkedInByUserId: number;
  checkedInByName: string;
  checkedInByRole: "NELAYAN" | "PETUGAS_DERMAGA";
  isOfficerOverride: boolean;
  actualReturnAt: string;
  actualProfit: number;
  estimatedNetProfit: number;
  profitDelta: number;
  closedAlertsCount: number;
  calibrationTriggered: boolean;
  telegramNotification: {
    notificationId: number;
    deliveryStatus: "SENT" | "FAILED";
    simulated: boolean;
    sentAt: string;
  } | null;
}
