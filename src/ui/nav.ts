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
  icon: LucideIcon;
  end?: boolean;
  mobile?: boolean;
}

/** Concise top-bar navigation (Airbnb / Coursera / Linear pattern — account & profile live in top-right Account menu). */
export const NAV: Record<DemoRole, { primary: NavItem[]; secondary: NavItem[] }> = {
  learner: {
    primary: [
      { to: "/", label: "Главная", icon: Home, end: true, mobile: true },
      { to: "/learning", label: "Обучение", icon: PlayCircle, mobile: true },
      { to: "/simulation", label: "Тренажёры", icon: Gamepad2, mobile: true },
      { to: "/assessment", label: "Экзамены", icon: ClipboardCheck },
      { to: "/talent", label: "Таланты", icon: Briefcase, mobile: true },
    ],
    secondary: [
      { to: "/skills", label: "Профиль и CV", icon: IdCard },
      { to: "/intelligence", label: "Моя динамика", icon: BarChart3 },
      { to: "/settings", label: "Настройки", icon: Settings },
    ],
  },
  manager: {
    primary: [
      { to: "/", label: "Обзор", icon: Home, end: true, mobile: true },
      { to: "/business", label: "Команда", icon: Building2, mobile: true },
      { to: "/talent", label: "Таланты", icon: Briefcase, mobile: true },
      { to: "/business/review", label: "Проверки", icon: Inbox },
      { to: "/intelligence", label: "Аналитика", icon: BarChart3, mobile: true },
      { to: "/business/content", label: "Студия", icon: PenSquare },
    ],
    secondary: [
      { to: "/learning", label: "Каталог курсов", icon: PlayCircle },
      { to: "/simulation", label: "Тренажёры", icon: Gamepad2 },
      { to: "/assessment", label: "Экзамены", icon: ClipboardCheck },
      { to: "/settings", label: "Настройки", icon: Settings },
    ],
  },
  creator: {
    primary: [
      { to: "/business/content", label: "Студия", icon: PenSquare, mobile: true },
      { to: "/learning", label: "Обучение", icon: PlayCircle, mobile: true },
      { to: "/simulation", label: "Тренажёры", icon: Gamepad2, mobile: true },
      { to: "/assessment", label: "Экзамены", icon: ClipboardCheck, mobile: true },
    ],
    secondary: [
      { to: "/skills", label: "Профиль и CV", icon: IdCard },
      { to: "/talent", label: "Таланты", icon: Briefcase },
      { to: "/settings", label: "Настройки", icon: Settings },
    ],
  },
};

export const ROLE_LABEL: Record<DemoRole, { short: string; long: string; hint: string }> = {
  learner: { short: "Сотрудник", long: "Сотрудник / Студент", hint: "Обучение, рейтинг, гексагон и CV" },
  manager: { short: "Руководитель", long: "Руководитель / HR", hint: "Команда, найм, проверки и аналитика" },
  creator: { short: "Методист", long: "Методист", hint: "Content Studio и каталог" },
};

export const ROLE_HOME: Record<DemoRole, string> = { learner: "/", manager: "/", creator: "/business/content" };

export const LayoutListIcon = LayoutList;
