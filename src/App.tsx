import { Suspense, type ReactNode } from "react";
import { createBrowserRouter, Navigate, Outlet, RouterProvider, useRouteError, Link } from "react-router";
import { AppShell } from "@/ui/AppShell";
import { useApp } from "@/store/store";
import { ButtonLink, EmptyState } from "@/ui/primitives";
import { LearnerHome } from "@/features/home/LearnerHome";
import { CatalogPage } from "@/features/learning/CatalogPage";
import { LessonPage } from "@/features/learning/LessonPage";
import { ProgramPage } from "@/features/learning/ProgramPage";
import { SimulationCatalog } from "@/features/simulation/SimulationCatalog";
import { SimulationPage } from "@/features/simulation/SimulationPage";
import { AssessmentList } from "@/features/assessment/AssessmentList";
import { AssessmentPage } from "@/features/assessment/AssessmentPage";
import { SkillsPage } from "@/features/skills/SkillsPage";
import { CredentialPage, PublicProfilePreview } from "@/features/skills/CredentialPages";
import { SettingsPage } from "@/features/settings/SettingsPage";
import { Upcoming } from "@/features/Upcoming";

function Layout() {
  return (
    <AppShell>
      <Outlet />
    </AppShell>
  );
}

function Home() {
  const role = useApp((s) => s.role);
  if (role === "creator") return <Navigate to="/business/content" replace />;
  if (role === "manager") return <Upcoming title="Обзор руководителя" />;
  return <LearnerHome />;
}

function RouteError() {
  const err = useRouteError() as { status?: number } | undefined;
  return (
    <div className="p-6">
      <EmptyState
        title={err?.status === 404 ? "Страница не найдена" : "Что-то пошло не так"}
        text={err?.status === 404 ? "Проверьте адрес или вернитесь на главную." : "Попробуйте обновить страницу. Данные демо сохранены в браузере."}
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
  {
    element: <Layout />,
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
      { path: "/simulation", element: <SimulationCatalog /> },
      { path: "/simulation/:id", element: <SimulationPage /> },
      { path: "/assessment", element: <AssessmentList /> },
      { path: "/assessment/:id", element: <AssessmentPage /> },
      { path: "/skills", element: <SkillsPage /> },
      { path: "/skills/credential/:id", element: <CredentialPage /> },
      { path: "/skills/public", element: <PublicProfilePreview /> },
      { path: "/business", element: <Upcoming title="Business" /> },
      { path: "/business/review", element: <Upcoming title="Проверки" /> },
      { path: "/business/people/:id", element: <Upcoming title="Сотрудник" /> },
      { path: "/business/content", element: <Upcoming title="Content Studio" /> },
      { path: "/intelligence", element: <Upcoming title="Intelligence" /> },
      { path: "/settings", element: <SettingsPage /> },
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

