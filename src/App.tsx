import { lazy, Suspense, type ReactNode } from "react";
import { createBrowserRouter, Navigate, Outlet, RouterProvider, useRouteError, Link } from "react-router";
import { AppShell } from "@/ui/AppShell";
import { useApp } from "@/store/store";
import { ButtonLink, EmptyState } from "@/ui/primitives";
import { ForYouPage } from "@/features/foryou/ForYouPage";
import { CatalogPage } from "@/features/learning/CatalogPage";
import { LessonPage } from "@/features/learning/LessonPage";
import { ProgramPage } from "@/features/learning/ProgramPage";
import { RhythmRunner } from "@/features/rhythm/RhythmRunner";
import { Celebrate } from "@/features/progress/Celebrate";
import { usePath } from "@/features/path/pathStore";
import { FIRST_OPEN_KEY } from "@/features/start/firstOpen";

const ManagerHome = lazy(() => import("@/features/business/ManagerHome").then((m) => ({ default: m.ManagerHome })));

/** Route-level code splitting: each module loads on first visit (react-router `lazy`). */
const page = <K extends string>(load: () => Promise<Record<K, React.ComponentType>>, name: K) => async () => ({ Component: (await load())[name] });

function PageFallback() {
  return (
    <div className="flex flex-col gap-4" aria-busy="true" aria-label="Загрузка раздела">
      <div className="h-8 w-64 animate-pulse rounded-md bg-surface-muted" />
      <div className="h-40 animate-pulse rounded-xl bg-surface-muted" />
    </div>
  );
}

function Layout() {
  return (
    <AppShell>
      <RhythmRunner />
      <Celebrate />
      <Outlet />
    </AppShell>
  );
}

function Home() {
  const role = useApp((s) => s.role);
  const hasAccount = usePath((s) => !!s.account);
  // The very first open on a device starts with the entry; after that «/» is home, account or not.
  if (role === "learner" && !hasAccount && !localStorage.getItem(FIRST_OPEN_KEY)) return <Navigate to="/start" replace />;
  if (role === "creator") return <Navigate to="/business/content" replace />;
  if (role === "manager")
    return (
      <Suspense fallback={<PageFallback />}>
        <ManagerHome />
      </Suspense>
    );
  return <ForYouPage />;
}

function RouteError() {
  const err = useRouteError() as { status?: number } | undefined;
  return (
    <div className="p-6">
      <EmptyState
        title={err?.status === 404 ? "Страница не найдена" : "Что-то пошло не так"}
        text={err?.status === 404 ? "Проверьте адрес или вернитесь на главную." : "Попробуйте обновить страницу. Введённые данные сохранены."}
        action={
          <div className="flex gap-2">
            <ButtonLink to="/">На главную</ButtonLink>
            <button onClick={() => window.location.reload()} className="h-10 rounded-[9px] border border-line-strong px-4 text-sm font-semibold">
              Повторить
            </button>
          </div>
        }
      />
    </div>
  );
}

const router = createBrowserRouter([
  /** Entry and «Знакомство» are full-screen, outside the app shell. */
  { path: "/today", lazy: page(() => import("@/features/rhythm/TodayPage"), "TodayPage") },
  { path: "/recap/:key", lazy: page(() => import("@/features/recap/RecapPage"), "RecapPage") },
  { path: "/start", lazy: page(() => import("@/features/start/StartPage"), "StartPage") },
  { path: "/discover/:level", lazy: page(() => import("@/features/discover/LevelPage"), "LevelPage") },
  { path: "/next", lazy: page(() => import("@/features/path/NextPage"), "NextPage") },
  { path: "/day/:role", lazy: page(() => import("@/features/day/DayPage"), "DayPage") },
  {
    element: <Layout />,
    hydrateFallbackElement: (
      <AppShell>
        <PageFallback />
      </AppShell>
    ),
    errorElement: (
      <AppShell>
        <RouteError />
      </AppShell>
    ),
    children: [
      { path: "/", element: <Home /> },
      { path: "/learning", element: <CatalogPage /> },
      { path: "/learning/program/:id", element: <ProgramPage /> },
      { path: "/learning/lesson/:id", element: <LessonPage /> },
      { path: "/documents", lazy: page(() => import("@/features/documents/DocumentsPage"), "DocumentsPage") },
      { path: "/simulation", lazy: page(() => import("@/features/simulation/SimulationCatalog"), "SimulationCatalog") },
      { path: "/simulation/:id", lazy: page(() => import("@/features/simulation/SimulationPage"), "SimulationPage") },
      { path: "/assessment", lazy: page(() => import("@/features/assessment/AssessmentList"), "AssessmentList") },
      { path: "/assessment/:id", lazy: page(() => import("@/features/assessment/AssessmentPage"), "AssessmentPage") },
      { path: "/adaptation", lazy: page(() => import("@/features/adaptation/AdaptationPage"), "AdaptationPage") },
      { path: "/adaptation/:drill", lazy: page(() => import("@/features/adaptation/DrillPage"), "DrillPage") },
      { path: "/onboarding", lazy: page(() => import("@/features/onboarding/OnboardingPage"), "OnboardingPage") },
      { path: "/brands", lazy: page(() => import("@/features/brands/BrandsPage"), "BrandsPage") },
      { path: "/brands/:id", lazy: page(() => import("@/features/onboarding/OnboardingPage"), "HotelPage") },
      { path: "/rhythm", lazy: page(() => import("@/features/rhythm/RhythmPage"), "RhythmPage") },
      { path: "/progress", lazy: page(() => import("@/features/progress/ProgressPage"), "ProgressPage") },
      { path: "/friends", lazy: page(() => import("@/features/friends/FriendsPage"), "FriendsPage") },
      { path: "/cv", lazy: page(() => import("@/features/cv/CvPage"), "CvPage") },
      { path: "/discover", lazy: page(() => import("@/features/discover/DiscoverPage"), "DiscoverPage") },
      { path: "/path", lazy: page(() => import("@/features/path/RoutePage"), "RoutePage") },
      { path: "/path/role", lazy: page(() => import("@/features/path/PathPage"), "PathPage") },
      { path: "/path/tree", lazy: page(() => import("@/features/path/TreePage"), "TreePage") },
      { path: "/wellbeing", lazy: page(() => import("@/features/wellbeing/WellbeingPage"), "WellbeingPage") },
      { path: "/guide", lazy: page(() => import("@/features/guide/GuidePage"), "GuidePage") },
      { path: "/guide/:id", lazy: page(() => import("@/features/guide/GuidePage"), "GuidePage") },
      { path: "/skills", lazy: page(() => import("@/features/skills/SkillsPage"), "SkillsPage") },
      { path: "/skills/credential/:id", lazy: page(() => import("@/features/skills/CredentialPages"), "CredentialPage") },
      { path: "/skills/public", lazy: page(() => import("@/features/skills/CredentialPages"), "PublicProfilePreview") },
      { path: "/skills/:section", lazy: page(() => import("@/features/skills/SkillsPage"), "SkillsPage") },
      { path: "/talent", lazy: page(() => import("@/features/talent/TalentPage"), "TalentPage") },
      { path: "/talent/candidate/:id", lazy: page(() => import("@/features/talent/TalentProfilePage"), "TalentProfilePage") },
      { path: "/talent/vacancy/:id", lazy: page(() => import("@/features/talent/TalentPages"), "VacancyPage") },
      { path: "/talent/company/:id", lazy: page(() => import("@/features/talent/TalentPages"), "CompanyPage") },
      { path: "/talent/chat", lazy: page(() => import("@/features/talent/ChatPage"), "ChatPage") },
      { path: "/talent/chat/:appId", lazy: page(() => import("@/features/talent/ChatPage"), "ChatPage") },
      { path: "/talent/rehearse", lazy: page(() => import("@/features/talent/RehearsePage"), "RehearsePage") },
      { path: "/talent/:id", lazy: page(() => import("@/features/talent/TalentProfilePage"), "TalentProfilePage") },
      { path: "/standards", lazy: page(() => import("@/features/standards/StandardsPage"), "StandardsPage") },
      { path: "/standards/:id", lazy: page(() => import("@/features/standards/StandardsPage"), "StandardPage") },
      { path: "/careers", lazy: page(() => import("@/features/careers/CareersPage"), "CareersPage") },
      { path: "/search", lazy: page(() => import("@/features/search/SearchPage"), "SearchPage") },
      { path: "/quality", lazy: page(() => import("@/features/quality/QualityPage"), "QualityPage") },
      { path: "/business", lazy: page(() => import("@/features/business/BusinessPage"), "BusinessPage") },
      { path: "/business/review", lazy: page(() => import("@/features/business/ReviewQueue"), "ReviewQueue") },
      { path: "/business/people/:id", lazy: page(() => import("@/features/business/PersonPage"), "PersonPage") },
      { path: "/business/content", lazy: page(() => import("@/features/studio/ContentStudio"), "ContentStudio") },
      { path: "/business/content/:id", lazy: page(() => import("@/features/studio/ContentStudio"), "StudioEditor") },
      { path: "/intelligence", lazy: page(() => import("@/features/intelligence/IntelligencePage"), "IntelligencePage") },
      { path: "/settings", lazy: page(() => import("@/features/settings/SettingsPage"), "SettingsPage") },
      {
        path: "*",
        element: (
          <EmptyState
            title="Страница не найдена"
            text="Проверьте адрес или вернитесь на главную."
            action={<Link to="/" className="font-semibold text-brand-700">На главную</Link>}
          />
        ),
      },
    ],
  },
]);

export function App(): ReactNode {
  return (
    <Suspense>
      <RouterProvider router={router} />
    </Suspense>
  );
}

