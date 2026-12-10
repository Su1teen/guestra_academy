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
  ShieldCheck,
  BookMarked,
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

/** Crisp top-bar navigation (profile & settings live in top-right Account menu). */
export const NAV: Record<DemoRole, { primary: NavItem[]; secondary: NavItem[] }> = {
  learner: {
    primary: [
      { to: "/", label: "Главная", icon: Home, end: true, mobile: true },
      { to: "/learning", label: "Обучение", icon: PlayCircle, mobile: true },
      { to: "/simulation", label: "Практика", icon: Gamepad2, mobile: true },
      { to: "/standards", label: "Стандарты", icon: BookMarked, mobile: true },
      { to: "/careers", label: "Карьера", icon: Briefcase },
    ],
    secondary: [
      { to: "/assessment", label: "Экзамены", icon: ClipboardCheck },
      { to: "/skills", label: "Профиль и навыки", icon: IdCard },
      { to: "/intelligence", label: "Моя динамика", icon: BarChart3 },
      { to: "/settings", label: "Настройки", icon: Settings },
    ],
  },
  manager: {
    primary: [
      { to: "/", label: "Обзор", icon: Home, end: true, mobile: true },
      { to: "/business", label: "Команда", icon: Building2, end: true, mobile: true },
      { to: "/business/review", label: "Проверки", icon: Inbox, mobile: true },
      { to: "/quality", label: "Качество", icon: ShieldCheck },
      { to: "/talent", label: "Найм", icon: Briefcase, mobile: true },
      { to: "/business/content", label: "Контент", icon: PenSquare },
      { to: "/intelligence", label: "Аналитика", icon: BarChart3 },
    ],
    secondary: [
      { to: "/learning", label: "Каталог курсов", icon: PlayCircle },
      { to: "/simulation", label: "Практика", icon: Gamepad2 },
      { to: "/assessment", label: "Экзамены", icon: ClipboardCheck },
      { to: "/standards", label: "Справка по стандартам", icon: BookMarked },
      { to: "/settings", label: "Настройки", icon: Settings },
    ],
  },
  creator: {
    primary: [
      { to: "/business/content", label: "Стандарты и курсы", icon: PenSquare, mobile: true },
      { to: "/learning", label: "Обучение", icon: PlayCircle, mobile: true },
      { to: "/simulation", label: "Практика", icon: Gamepad2, mobile: true },
      { to: "/assessment", label: "Экзамены", icon: ClipboardCheck, mobile: true },
    ],
    secondary: [
      { to: "/standards", label: "Справка по стандартам", icon: BookMarked },
      { to: "/skills", label: "Модель компетенций", icon: IdCard },
      { to: "/settings", label: "Настройки", icon: Settings },
    ],
  },
};

export const ROLE_LABEL: Record<DemoRole, { short: string; long: string; hint: string }> = {
  learner: { short: "Сотрудник", long: "Сотрудник", hint: "План, обучение, стандарты и карьера" },
  manager: { short: "Руководитель", long: "Руководитель / HR", hint: "Команда, проверки, качество и найм" },
  creator: { short: "Методист", long: "Методист", hint: "Стандарты, курсы и экзамены" },
};

export const ROLE_HOME: Record<DemoRole, string> = { learner: "/", manager: "/", creator: "/business/content" };

export const LayoutListIcon = LayoutList;
