import { create } from "zustand";
import { persist } from "zustand/middleware";
import { profById } from "@/data/discovery";
import { cvToProfile, type Cv } from "@/engine/cv";
import { useApp } from "@/store/store";
import { useDiscovery } from "@/features/discover/discoveryStore";

export const firstName = (s: string) => s.trim().split(/\s+/)[0]?.toLowerCase() ?? "";

interface CvState {
  /** Сохранённое резюме: человек сам его проверил. */
  cv?: Cv;
  at?: string;
  save: (cv: Cv) => void;
}
export const useCv = create<CvState>()(
  persist(
    (set) => ({
      save: (cv) => {
        set({ cv, at: new Date().toISOString() });
        const directions = useDiscovery.getState().directions.map((id) => profById[id].title);
        // Профиль — одна правда о человеке: раздел «Я» и отклики берут данные отсюда.
        const app = useApp.getState();
        const same = firstName(app.profile.fullName) === firstName(cv.fullName);
        // Подтверждения и условия прошлого владельца профиля к новому человеку не переходят.
        app.updateProfile({ ...cvToProfile(cv, directions), ...(same ? {} : { endorsements: [], telegram: "", talent: { ...app.profile.talent, cities: cv.city ? [cv.city] : [], salaryMin: 0, mustHave: [], excludedEmployerIds: [], wishlistEmployerIds: [], tools: [] } }) });
        if (cv.city && !useDiscovery.getState().reality.city) useDiscovery.getState().patch({ reality: { ...useDiscovery.getState().reality, city: cv.city } });
      },
    }),
    { name: "guestra-cv", version: 1, partialize: (s) => ({ cv: s.cv, at: s.at }) as CvState },
  ),
);
