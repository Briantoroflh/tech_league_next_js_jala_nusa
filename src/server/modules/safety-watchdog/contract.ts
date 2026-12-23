import type {
  GpsPointDto,
  RecordGpsResultDto,
} from "./dto/record-gps-result-dto";
import type { ResolveAlertResultDto } from "./dto/resolve-alert-dto";
import type { ScanOverdueResultDto } from "./dto/scan-overdue-result-dto";
import type { TriggerWatchdogResultDto } from "./dto/trigger-watchdog-dto";
import type { RecordGpsInput } from "./validation/record-gps-validation";
import type { ResolveAlertInput } from "./validation/resolve-alert-validation";
import type { TriggerWatchdogInput } from "./validation/trigger-watchdog-validation";

export type {
  GpsPointDto,
  RecordGpsInput,
  RecordGpsResultDto,
  ResolveAlertInput,
  ResolveAlertResultDto,
  ScanOverdueResultDto,
  TriggerWatchdogInput,
  TriggerWatchdogResultDto,
};

export interface SafetyWatchdogModuleContract {
  recordLastKnownGps(
    userEmail: string,
    tripId: number,
    input: RecordGpsInput,
  ): Promise<RecordGpsResultDto>;

  triggerOverdueWatchdog(
    tripId: number,
    input?: TriggerWatchdogInput,
  ): Promise<TriggerWatchdogResultDto>;

  resolveWatchdogAlert(
    userEmail: string,
    alertId: number,
    input: ResolveAlertInput,
  ): Promise<ResolveAlertResultDto>;

  scanOverdueTrips(graceMinutes?: number): Promise<ScanOverdueResultDto>;
}
