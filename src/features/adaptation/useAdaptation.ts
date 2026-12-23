import { useApp } from "@/store/store";
import { LEARNER_ID } from "@/data/org";
import { adaptSummary } from "@/engine/adaptation";
import { useDay } from "../day/dayStore";

/** Одно состояние адаптации для плана, главной, Coach и кабинета руководителя. */
export function useAdaptation(personId: string = LEARNER_ID) {
  const s = useApp();
  const dayDone = useDay((d) => !!d.doneAt) && personId === LEARNER_ID;
  return adaptSummary(s, personId, dayDone);
}
