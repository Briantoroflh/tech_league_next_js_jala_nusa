import type { ReactNode } from "react";
import { ChecklistProvider } from "@/client/checklist-provider";
import { VesselSessionProvider } from "@/client/vessel-session-provider";
import { WorkspaceTimeProvider } from "@/client/workspace-time-provider";
import Sidebar, { MobileBottomNav } from "@/client/components/sidebar";
import { HazardEmergencyBanner } from "@/client/components/dashboard/hazard-emergency-banner";

export default function WorkspaceLayout({ children }: { children: ReactNode }) {
  return (
    <div className="font-dashboard flex min-h-screen w-full bg-page text-ink">
      <WorkspaceTimeProvider>
        <VesselSessionProvider>
          <ChecklistProvider>
            <Sidebar />
            <div className="flex min-w-0 flex-1 flex-col">
              <HazardEmergencyBanner />
              <div className="flex-1 pb-[calc(6rem+env(safe-area-inset-bottom))] lg:pb-0">{children}</div>
              <MobileBottomNav />
            </div>
          </ChecklistProvider>
        </VesselSessionProvider>
      </WorkspaceTimeProvider>
    </div>
  );
}
