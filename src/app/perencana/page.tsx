import type { Metadata } from "next";
import { PlannerWorkspace } from "@/components/workspace/planner-workspace";
import { WorkspaceHeader } from "@/components/workspace/workspace-header";

export const metadata: Metadata = {
  title: "Perencana Melaut — JalaNusa",
  description:
    "Input modal melaut, peta cuaca Open-Meteo, Live Agent Trace, dan gerbang persetujuan HITL.",
};

export default function PerencanaPage() {
  return (
    <>
      <WorkspaceHeader />
      <main className="flex-1 pb-10">
        <PlannerWorkspace />
      </main>
    </>
  );
}
