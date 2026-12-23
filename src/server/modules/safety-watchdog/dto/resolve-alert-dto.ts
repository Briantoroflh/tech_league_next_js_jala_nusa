export interface ResolveAlertResultDto {
  alertId: number;
  tripId: number;
  resolutionStatus: "VERIFIED_ARRIVED" | "ESCALATED_SAR";
  tripStatus: "COMPLETED" | "OVERDUE";
  verifiedByUserId: number;
  verifiedByName: string;
  verifiedAt: string;
  verificationNotes: string | null;
}
