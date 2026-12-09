import {
  BarChart3,
  Briefcase,
  Building2,
  ClipboardCheck,
  Gamepad2,
  Home,
  IdCard,
  Inbox,
  LayoutList,
  PenSquare,
  PlayCircle,
  Settings,
  type LucideIcon,
} from "lucide-react";
import type { DemoRole } from "@/domain/types";

export interface NavItem {
  to: string;
  label: string;
  caption?: string;
  icon: LucideIcon;
  end?: boolean;
  mobile?: boolean; // shown in the bottom bar (max 4 + «Ещё»)
}

/** Role-specific navigation. Clean, modern, Coursera × Apple structure. */
export const NAV: Record<DemoRole, { primary: NavItem[]; secondary: NavItem[] }> = {
  learner: {
    primary: [
      { to: "/", label: "Главная", icon: Home, end: true, mobile: true },
      { to: "/learning", label: "Learning", caption: "Курсы и программы", icon: PlayCircle, mobile: true },
      { to: "/simulation", label: "Simulation", caption: "Тренажёры", icon: Gamepad2, mobile: true },
      { to: "/assessment", label: "Assessment", caption: "Экзамены", icon: ClipboardCheck },
      { to: "/skills", label: "Профиль и CV", caption: "Навыки, рейтинг, резюме", icon: IdCard, mobile: true },
    ],
    secondary: [
      { to: "/talent", label: "Таланты", caption: "Каталог кандидатов", icon: Briefcase },
      { to: "/intelligence", label: "Моя динамика", caption: "Детальная статистика", icon: BarChart3 },
      { to: "/settings", label: "Настройки", icon: Settings },
    ],
  },
  manager: {
    primary: [
      { to: "/", label: "Обзор", icon: Home, end: true, mobile: true },
      { to: "/business", label: "Business", caption: "Команда и назначения", icon: Building2, mobile: true },
      { to: "/talent", label: "Таланты", caption: "Найм и CV", icon: Briefcase, mobile: true },
      { to: "/business/review", label: "Проверки", caption: "Очередь наставника", icon: Inbox },
      { to: "/intelligence", label: "Intelligence", caption: "Аналитика", icon: BarChart3, mobile: true },
    ],
    secondary: [
      { to: "/learning", label: "Learning", caption: "Каталог курсов", icon: PlayCircle },
      { to: "/simulation", label: "Simulation", caption: "Тренажёры", icon: Gamepad2 },
      { to: "/assessment", label: "Assessment", caption: "Экзамены", icon: ClipboardCheck },
      { to: "/business/content", label: "Content Studio", icon: PenSquare },
      { to: "/settings", label: "Настройки", icon: Settings },
    ],
  },
  creator: {
    primary: [
      { to: "/business/content", label: "Content Studio", caption: "Черновики и публикации", icon: PenSquare, mobile: true },
      { to: "/learning", label: "Learning", caption: "Каталог", icon: PlayCircle, mobile: true },
      { to: "/simulation", label: "Simulation", caption: "Сценарии", icon: Gamepad2, mobile: true },
      { to: "/assessment", label: "Assessment", caption: "Экзамены", icon: ClipboardCheck, mobile: true },
    ],
    secondary: [
      { to: "/skills", label: "Профиль и CV", caption: "Модель компетенций", icon: IdCard },
      { to: "/talent", label: "Таланты", caption: "Каталог найма", icon: Briefcase },
      { to: "/settings", label: "Настройки", icon: Settings },
    ],
  },
};

export const ROLE_LABEL: Record<DemoRole, { short: string; long: string; hint: string }> = {
  learner: { short: "Сотрудник", long: "Сотрудник / Студент", hint: "Курсы, практика, рейтинг, CV и сертификаты" },
  manager: { short: "Руководитель", long: "Руководитель / HR", hint: "Команда, найм талантов, проверки, аналитика" },
  creator: { short: "Методист", long: "Методист", hint: "Content Studio и каталог" },
};

export const ROLE_HOME: Record<DemoRole, string> = { learner: "/", manager: "/", creator: "/business/content" };

export const LayoutListIcon = LayoutList;
