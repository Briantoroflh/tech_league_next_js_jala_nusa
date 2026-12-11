import type { ReactNode } from "react";
import { ChecklistProvider } from "@/client/component-client/ChecklistProvider";
import Sidebar from "@/client/component-ui/Sidebar";

export default function WorkspaceLayout({ children }: { children: ReactNode }) {
  return (
    <div className="font-dashboard flex min-h-screen w-full bg-page text-ink">
      <ChecklistProvider>
        <Sidebar />
        {children}
      </ChecklistProvider>
    </div>
  );
}
