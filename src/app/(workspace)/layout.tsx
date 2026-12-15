import type { ReactNode } from "react";
import { ChecklistProvider } from "@/client/component-client/ChecklistProvider";
import { WorkspaceTimeProvider } from "@/client/component-client/WorkspaceTimeProvider";
import Sidebar, { MobileBottomNav } from "@/client/component-ui/Sidebar";

export default function WorkspaceLayout({ children }: { children: ReactNode }) {
  return (
    <div className="font-dashboard flex min-h-screen w-full bg-page text-ink">
      <WorkspaceTimeProvider>
        <ChecklistProvider>
          <Sidebar />
          <div className="flex min-w-0 flex-1 flex-col">
            <div className="flex-1 pb-20 lg:pb-0">{children}</div>
            <MobileBottomNav />
          </div>
        </ChecklistProvider>
      </WorkspaceTimeProvider>
    </div>
  );
}
