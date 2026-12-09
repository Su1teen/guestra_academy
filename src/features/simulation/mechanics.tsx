import type { ComponentType } from "react";
import type { Mechanic, SimulationRun } from "@/domain/types";

export interface MechanicProps {
  run: SimulationRun;
  onFinished: () => void;
}

/** Non-chat mechanics (readiness, inspection, sequence, shift, cinema). Filled in phase 2. */
export const mechanicComponents: Partial<Record<Mechanic, ComponentType<MechanicProps>>> = {};
