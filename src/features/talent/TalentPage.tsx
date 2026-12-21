import { useApp } from "@/store/store";
import { RoleGate } from "../business/shared";
import { SeekerTalent } from "./SeekerTalent";
import { EmployerTalent } from "./employer/EmployerTalent";

/** One address, two workspaces: the employee looks for work, the manager hires for Guestra Hospitality. */
export function TalentPage() {
  const role = useApp((s) => s.role);
  if (role === "learner") return <SeekerTalent />;
  return (
    <RoleGate allow={["manager"]} title="Подбор">
      <EmployerTalent />
    </RoleGate>
  );
}
