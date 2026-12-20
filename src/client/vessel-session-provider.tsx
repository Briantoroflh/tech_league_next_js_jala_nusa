"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  listPortOptions,
  listPorts,
  listVessels,
  switchSessionRole,
  VesselApiError,
  type ListVesselsParams,
  type PortDto,
  type RoleCode,
  type SelectOptionDto,
  type VesselProfileDto,
} from "@/client/lib/vessel-api";
import {
  setActiveRole as setStoreActiveRole,
  updateVesselProfile,
} from "@/client/lib/jalanusa-store";

interface VesselSessionContextValue {
  vessels: VesselProfileDto[];
  ports: PortDto[];
  portOptions: SelectOptionDto<number>[];
  activeVessel: VesselProfileDto | null;
  activeVesselId: number | null;
  activeRole: RoleCode;
  currentUserFullName: string | null;
  isLoading: boolean;
  isRefreshing: boolean;
  isSwitchingRole: boolean;
  error: VesselApiError | null;
  refreshVessels: (params?: ListVesselsParams) => Promise<void>;
  refreshPorts: (search?: string) => Promise<void>;
  selectActiveVessel: (vesselId: number) => void;
  switchRole: (roleCode: RoleCode) => Promise<void>;
  applyVesselSaved: (vessel: VesselProfileDto) => void;
  applyVesselDeleted: (vesselId: number) => void;
}

const VesselSessionContext = createContext<VesselSessionContextValue | null>(
  null,
);

function mapRoleToStore(roleCode: RoleCode): "nakhoda" | "petugas" {
  return roleCode === "PETUGAS_DERMAGA" ? "petugas" : "nakhoda";
}

function syncVesselToStore(vessel: VesselProfileDto | null) {
  if (!vessel) return;
  updateVesselProfile({
    vesselName: vessel.vesselName,
    captainName: vessel.captainName,
    homePort: vessel.homePort.portName,
    engineHp: vessel.engineHp,
    fuelConsumptionLPerKm: vessel.fuelConsumptionLPerKm,
    boxCapacityKg: vessel.boxCapacityKg,
  });
}

function toVesselApiError(error: unknown): VesselApiError {
  if (error instanceof VesselApiError) return error;
  return new VesselApiError(
    500,
    "NETWORK_ERROR",
    "Tidak dapat terhubung ke server.",
  );
}

export function VesselSessionProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();

  const [vessels, setVessels] = useState<VesselProfileDto[]>([]);
  const [ports, setPorts] = useState<PortDto[]>([]);
  const [portOptions, setPortOptions] = useState<SelectOptionDto<number>[]>([]);
  const [activeVesselId, setActiveVesselId] = useState<number | null>(null);
  const [activeRole, setActiveRole] = useState<RoleCode>("NELAYAN");
  const [currentUserFullName, setCurrentUserFullName] = useState<string | null>(
    null,
  );
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isSwitchingRole, setIsSwitchingRole] = useState(false);
  const [error, setError] = useState<VesselApiError | null>(null);

  const handleUnauthorized = useCallback(
    (err: VesselApiError) => {
      if (err.isUnauthorized) {
        const nextParam = encodeURIComponent(pathname || "/dashboard");
        router.replace(`/login?next=${nextParam}`);
        return true;
      }
      return false;
    },
    [pathname, router],
  );

  const refreshVessels = useCallback(
    async (params?: ListVesselsParams) => {
      setIsRefreshing(true);
      setError(null);

      try {
        const response = await listVessels(params);
        setVessels(response.data);
        setActiveRole(response.meta.activeRole);
        setCurrentUserFullName(response.meta.currentUserFullName);
        setStoreActiveRole(mapRoleToStore(response.meta.activeRole));

        setActiveVesselId((currentId) => {
          const matched = response.data.find((v) => v.vesselId === currentId);
          const nextVessel = matched ?? response.data[0] ?? null;
          syncVesselToStore(nextVessel);
          return nextVessel?.vesselId ?? null;
        });
      } catch (err) {
        const apiError = toVesselApiError(err);
        if (!handleUnauthorized(apiError)) {
          setError(apiError);
        }
      } finally {
        setIsRefreshing(false);
      }
    },
    [handleUnauthorized],
  );

  const refreshPorts = useCallback(
    async (search?: string) => {
      try {
        const data = await listPorts(search ? { search } : undefined);
        setPorts(data);
      } catch (err) {
        const apiError = toVesselApiError(err);
        if (!handleUnauthorized(apiError)) {
          setError(apiError);
        }
      }
    },
    [handleUnauthorized],
  );

  useEffect(() => {
    let active = true;

    async function bootstrap() {
      setIsLoading(true);
      setError(null);

      try {
        const [vesselRes, portList, portOptionList] = await Promise.all([
          listVessels(),
          listPorts(),
          listPortOptions(),
        ]);

        if (!active) return;

        setVessels(vesselRes.data);
        setPorts(portList);
        setPortOptions(portOptionList);
        setActiveRole(vesselRes.meta.activeRole);
        setCurrentUserFullName(vesselRes.meta.currentUserFullName);
        setStoreActiveRole(mapRoleToStore(vesselRes.meta.activeRole));

        const primaryVessel = vesselRes.data[0] ?? null;
        setActiveVesselId(primaryVessel?.vesselId ?? null);
        syncVesselToStore(primaryVessel);
      } catch (err) {
        if (!active) return;
        const apiError = toVesselApiError(err);
        if (!handleUnauthorized(apiError)) {
          setError(apiError);
        }
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    }

    void bootstrap();

    return () => {
      active = false;
    };
  }, [handleUnauthorized]);

  const selectActiveVessel = useCallback(
    (vesselId: number) => {
      setActiveVesselId(vesselId);
      const found = vessels.find((v) => v.vesselId === vesselId) ?? null;
      syncVesselToStore(found);
    },
    [vessels],
  );

  const switchRole = useCallback(
    async (roleCode: RoleCode) => {
      setIsSwitchingRole(true);
      setError(null);

      try {
        const updated = await switchSessionRole(roleCode);
        setActiveRole(updated.role.roleCode);
        setStoreActiveRole(mapRoleToStore(updated.role.roleCode));
        await refreshVessels();
      } catch (err) {
        const apiError = toVesselApiError(err);
        if (!handleUnauthorized(apiError)) {
          setError(apiError);
        }
        throw apiError;
      } finally {
        setIsSwitchingRole(false);
      }
    },
    [handleUnauthorized, refreshVessels],
  );

  const applyVesselSaved = useCallback((saved: VesselProfileDto) => {
    setVessels((current) => {
      const exists = current.some((v) => v.vesselId === saved.vesselId);
      if (exists) {
        return current.map((v) => (v.vesselId === saved.vesselId ? saved : v));
      }
      return [saved, ...current];
    });
    setActiveVesselId((currentId) => {
      const nextId = currentId ?? saved.vesselId;
      if (nextId === saved.vesselId) {
        syncVesselToStore(saved);
      }
      return nextId;
    });
  }, []);

  const applyVesselDeleted = useCallback((vesselId: number) => {
    setVessels((current) => {
      const nextList = current.filter((v) => v.vesselId !== vesselId);
      setActiveVesselId((currentId) => {
        if (currentId !== vesselId) return currentId;
        const fallback = nextList[0] ?? null;
        syncVesselToStore(fallback);
        return fallback?.vesselId ?? null;
      });
      return nextList;
    });
  }, []);

  const activeVessel = useMemo(
    () =>
      vessels.find((v) => v.vesselId === activeVesselId) ??
      vessels[0] ??
      null,
    [vessels, activeVesselId],
  );

  const value = useMemo<VesselSessionContextValue>(
    () => ({
      vessels,
      ports,
      portOptions,
      activeVessel,
      activeVesselId: activeVessel?.vesselId ?? null,
      activeRole,
      currentUserFullName,
      isLoading,
      isRefreshing,
      isSwitchingRole,
      error,
      refreshVessels,
      refreshPorts,
      selectActiveVessel,
      switchRole,
      applyVesselSaved,
      applyVesselDeleted,
    }),
    [
      vessels,
      ports,
      portOptions,
      activeVessel,
      activeRole,
      currentUserFullName,
      isLoading,
      isRefreshing,
      isSwitchingRole,
      error,
      refreshVessels,
      refreshPorts,
      selectActiveVessel,
      switchRole,
      applyVesselSaved,
      applyVesselDeleted,
    ],
  );

  return (
    <VesselSessionContext.Provider value={value}>
      {children}
    </VesselSessionContext.Provider>
  );
}

export function useVesselSession(): VesselSessionContextValue {
  const ctx = useContext(VesselSessionContext);
  if (!ctx) {
    throw new Error(
      "useVesselSession harus digunakan di dalam VesselSessionProvider",
    );
  }
  return ctx;
}
