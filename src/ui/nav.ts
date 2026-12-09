import {
  BarChart3,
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

/** Role-specific navigation (PRD §3.2, §33.1). The six domain modules keep their English names. */
export const NAV: Record<DemoRole, { primary: NavItem[]; secondary: NavItem[] }> = {
  learner: {
    primary: [
      { to: "/", label: "Главная", icon: Home, end: true, mobile: true },
      { to: "/learning", label: "Learning", caption: "Программы и уроки", icon: PlayCircle, mobile: true },
      { to: "/simulation", label: "Simulation", caption: "Практика", icon: Gamepad2, mobile: true },
      { to: "/assessment", label: "Assessment", caption: "Экзамены", icon: ClipboardCheck },
      { to: "/skills", label: "Skills Passport", caption: "Мои компетенции", icon: IdCard, mobile: true },
    ],
    secondary: [
      { to: "/intelligence", label: "Intelligence", caption: "Моя аналитика", icon: BarChart3 },
      { to: "/business", label: "Business", caption: "Для руководителей", icon: Building2 },
      { to: "/settings", label: "Настройки демо", icon: Settings },
    ],
  },
  manager: {
    primary: [
      { to: "/", label: "Обзор", icon: Home, end: true, mobile: true },
      { to: "/business", label: "Business", caption: "Сотрудники и назначения", icon: Building2, mobile: true },
      { to: "/business/review", label: "Проверки", caption: "Очередь наставника", icon: Inbox, mobile: true },
      { to: "/intelligence", label: "Intelligence", caption: "Аналитика", icon: BarChart3, mobile: true },
      { to: "/learning", label: "Learning", caption: "Каталог", icon: PlayCircle },
    ],
    secondary: [
      { to: "/simulation", label: "Simulation", caption: "Библиотека тренажёров", icon: Gamepad2 },
      { to: "/assessment", label: "Assessment", caption: "Экзамены", icon: ClipboardCheck },
      { to: "/business/content", label: "Content Studio", icon: PenSquare },
      { to: "/settings", label: "Настройки демо", icon: Settings },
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
      { to: "/skills", label: "Skills Passport", caption: "Модель компетенций", icon: IdCard },
      { to: "/settings", label: "Настройки демо", icon: Settings },
    ],
  },
};

export const ROLE_LABEL: Record<DemoRole, { short: string; long: string; hint: string }> = {
  learner: { short: "Сотрудник", long: "Сотрудник", hint: "Обучение, практика, экзамены и паспорт" },
  manager: { short: "Руководитель", long: "Руководитель / HR", hint: "Сотрудники, назначения, проверки, аналитика" },
  creator: { short: "Методист", long: "Методист", hint: "Content Studio и каталог" },
};

export const ROLE_HOME: Record<DemoRole, string> = { learner: "/", manager: "/", creator: "/business/content" };

export const LayoutListIcon = LayoutList;
