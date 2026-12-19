import "client-only";

import type { CaptainOptionDto } from "@/server/modules/vessels/dto/captain-option-dto";
import type { PortDto } from "@/server/modules/vessels/dto/port-dto";
import type { SelectOptionDto } from "@/server/modules/vessels/dto/select-option-dto";
import type {
  RoleCode,
  RoleDto,
  SessionRoleDto,
} from "@/server/modules/vessels/dto/session-role-dto";
import type {
  DeleteVesselResultDto,
  VesselListResponseDto,
  VesselOwnerDto,
  VesselProfileDto,
} from "@/server/modules/vessels/dto/vessel-profile-dto";

export type {
  CaptainOptionDto,
  DeleteVesselResultDto,
  PortDto,
  RoleCode,
  RoleDto,
  SelectOptionDto,
  SessionRoleDto,
  VesselListResponseDto,
  VesselOwnerDto,
  VesselProfileDto,
};

export interface ApiErrorDetail {
  field?: string;
  message: string;
}

interface ApiErrorBody {
  error?: {
    code?: string;
    message?: string;
    details?: ApiErrorDetail[];
  };
}

export class VesselApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details: ApiErrorDetail[];

  constructor(
    status: number,
    code: string,
    message: string,
    details: ApiErrorDetail[] = [],
  ) {
    super(message);
    this.name = "VesselApiError";
    this.status = status;
    this.code = code;
    this.details = details;
  }

  get isUnauthorized(): boolean {
    return this.status === 401 || this.code === "UNAUTHORIZED";
  }

  get isForbidden(): boolean {
    return this.status === 403;
  }

  get isNotFound(): boolean {
    return this.status === 404;
  }

  get isVesselInUse(): boolean {
    return this.status === 409 && this.code === "VESSEL_IN_USE";
  }

  getFieldErrors(): Record<string, string> {
    const errors: Record<string, string> = {};
    for (const detail of this.details) {
      if (detail.field && !errors[detail.field]) {
        errors[detail.field] = detail.message;
      }
    }
    return errors;
  }
}

export interface ListPortsParams {
  search?: string;
}

export interface ListVesselsParams {
  homePortId?: number;
  search?: string;
}

export interface VesselPayload {
  vesselName: string;
  homePortId: number;
  engineHp: number;
  boxCapacityKg: number;
  fuelConsumptionLPerKm: number;
  captainName?: string;
}

export interface CreateVesselPayload extends VesselPayload {
  ownerId: number;
}
export interface UpdateVesselPayload extends VesselPayload {
  phoneNumber?: string | null;
  address?: string | null;
  gender?: string | null;
  age?: number | null;
  nik?: string | null;
}

function buildQueryString(params: Record<string, string | number | undefined>): string {
  const searchParams = new URLSearchParams();

  for (const [key, value] of Object.entries(params)) {
    if (value === undefined) continue;
    const normalized = typeof value === "string" ? value.trim() : String(value);
    if (normalized.length > 0) {
      searchParams.set(key, normalized);
    }
  }

  const query = searchParams.toString();
  return query ? `?${query}` : "";
}

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const hasBody = init?.body !== undefined;
  const response = await fetch(url, {
    ...init,
    credentials: "include",
    cache: "no-store",
    headers: {
      ...(hasBody ? { "Content-Type": "application/json" } : {}),
      ...init?.headers,
    },
  });

  let payload: unknown = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok) {
    const errorBody = (payload ?? {}) as ApiErrorBody;
    throw new VesselApiError(
      response.status,
      errorBody.error?.code ?? "REQUEST_FAILED",
      errorBody.error?.message ?? `Permintaan gagal (${response.status})`,
      errorBody.error?.details ?? [],
    );
  }

  return payload as T;
}

export async function listPorts(params?: ListPortsParams): Promise<PortDto[]> {
  const query = buildQueryString({ search: params?.search });
  const result = await requestJson<{ data: PortDto[] }>(`/api/ports${query}`);
  return result.data;
}

export async function listPortOptions(
  search?: string,
): Promise<SelectOptionDto<number>[]> {
  const query = buildQueryString({ search });
  const result = await requestJson<{ data: SelectOptionDto<number>[] }>(
    `/api/options/ports${query}`,
  );
  return result.data;
}

export async function listCaptainOptions(
  search?: string,
): Promise<SelectOptionDto<number>[]> {
  const query = buildQueryString({ search });
  const result = await requestJson<{ data: SelectOptionDto<number>[] }>(
    `/api/options/captains${query}`,
  );
  return result.data;
}

export async function listNelayanCaptains(
  search?: string,
): Promise<CaptainOptionDto[]> {
  const query = buildQueryString({ search });
  const result = await requestJson<{ data: CaptainOptionDto[] }>(
    `/api/vessels/captains${query}`,
  );
  return result.data;
}

export async function listVessels(
  params?: ListVesselsParams,
): Promise<VesselListResponseDto> {
  const query = buildQueryString({
    homePortId: params?.homePortId,
    search: params?.search,
  });
  return requestJson<VesselListResponseDto>(`/api/vessels${query}`);
}

export async function getVesselById(vesselId: number): Promise<VesselProfileDto> {
  const result = await requestJson<{ data: VesselProfileDto }>(
    `/api/vessels/${vesselId}`,
  );
  return result.data;
}

export async function createVessel(
  payload: CreateVesselPayload,
): Promise<VesselProfileDto> {
  const result = await requestJson<{ data: VesselProfileDto }>("/api/vessels", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  return result.data;
}

export async function updateVessel(
  vesselId: number,
  payload: UpdateVesselPayload,
): Promise<VesselProfileDto> {
  const result = await requestJson<{ data: VesselProfileDto }>(
    `/api/vessels/${vesselId}`,
    {
      method: "PUT",
      body: JSON.stringify(payload),
    },
  );
  return result.data;
}

export async function deleteVessel(
  vesselId: number,
): Promise<DeleteVesselResultDto> {
  const result = await requestJson<{ data: DeleteVesselResultDto }>(
    `/api/vessels/${vesselId}`,
    {
      method: "DELETE",
    },
  );
  return result.data;
}

export async function switchSessionRole(
  roleCode: RoleCode,
): Promise<SessionRoleDto> {
  const result = await requestJson<{ data: SessionRoleDto }>(
    "/api/session/role",
    {
      method: "PATCH",
      body: JSON.stringify({ roleCode }),
    },
  );
  return result.data;
}
