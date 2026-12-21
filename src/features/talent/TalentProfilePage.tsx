import { Link, useParams, useSearchParams } from "react-router";
import { visibleToEmployer } from "@/engine/talent";
import { useApp } from "@/store/store";
import { ArrowLeft, EyeOff } from "@/ui/icons";
import { ButtonLink, EmptyState } from "@/ui/primitives";
import { RoleGate } from "../business/shared";
import { Dossier } from "./employer/Dossier";
import { useCandidates } from "./ui";

export function TalentProfilePage() {
  return (
    <RoleGate allow={["manager"]} title="Кандидат">
      <Candidate />
    </RoleGate>
  );
}

/** Кандидат на отдельной странице: телефон, ссылки из чата и обзора. */
function Candidate() {
  const { id = "" } = useParams();
  const [params] = useSearchParams();
  const s = useApp();
  const candidate = useCandidates().find((c) => c.id === id);
  const own = s.vacancies.filter((v) => v.employerId === "emp-gh");
  const vac = own.find((v) => v.id === params.get("vacancy")) ?? own.find((v) => s.applications.some((a) => a.vacancyId === v.id && a.candidateId === id)) ?? own[0];
  const app = s.applications.find((a) => a.candidateId === id && a.vacancyId === vac.id);
  if (!candidate || (!app && !visibleToEmployer(candidate, vac.employerId)))
    return <EmptyState icon={EyeOff} title="Профиль недоступен" text="Кандидат скрыл профиль или не участвует в подборе." action={<ButtonLink to="/talent">К подбору</ButtonLink>} />;
  return (
    <div className="animate-in mx-auto max-w-[860px]">
      <Link to={`/talent?vacancy=${vac.id}`} className="mb-4 inline-flex min-h-11 items-center gap-1.5 text-[14.5px] font-semibold text-ink-muted hover:text-ink">
        <ArrowLeft className="size-4" aria-hidden />
        {vac.title}
      </Link>
      <div className="rounded-[28px] bg-surface p-5 shadow-card md:p-8">
        <Dossier key={`${id}-${vac.id}`} vac={vac} candidate={candidate} />
      </div>
    </div>
  );
}
