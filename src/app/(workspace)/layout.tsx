import type { ReactNode } from "react";
import { ChecklistProvider } from "@/client/checklist-provider";
import { WorkspaceTimeProvider } from "@/client/workspace-time-provider";
import Sidebar, { MobileBottomNav } from "@/components/sidebar";

export default function WorkspaceLayout({ children }: { children: ReactNode }) {
  return (
    <div className="font-dashboard flex min-h-screen w-full bg-page text-ink">
      <WorkspaceTimeProvider>
        <ChecklistProvider>
          <Sidebar />
          <div className="flex min-w-0 flex-1 flex-col">
            <div className="flex-1 pb-[calc(6rem+env(safe-area-inset-bottom))] lg:pb-0">{children}</div>
            <MobileBottomNav />
          </div>
        </ChecklistProvider>
      </WorkspaceTimeProvider>
    </div>
  );
}
