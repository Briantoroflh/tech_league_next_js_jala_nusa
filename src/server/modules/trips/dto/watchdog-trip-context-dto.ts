export interface WatchdogTripContextDto {
  tripId: number;
  vesselId: number;
  vesselName: string;
  captainId: number;
  vesselOwnerId: number;
  departurePortId: number;
  portName: string;
  portLatitude: number;
  portLongitude: number;
  targetZoneId: number;
  targetZoneCode: string;
  targetZoneName: string;
  status:
    | "APPROVED"
    | "IN_PROGRESS"
    | "COMPLETED"
    | "OVERDUE"
    | "CANCELLED"
    | "DRAFT";
  estimatedReturnAt: string;
}
