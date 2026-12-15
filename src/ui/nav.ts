import {
  BarChart3,
  BookMarked,
  Building2,
  Cards,
  ChatsCircle,
  ClipboardCheck,
  Gamepad2,
  GraduationCap,
  Handshake,
  Home,
  IdCard,
  Inbox,
  LayoutList,
  PenSquare,
  PlayCircle,
  Search,
  Settings,
  ShieldCheck,
  User,
  Compass,
  MapPin,
  type AppIcon,
} from "@/ui/icons";
import type { DemoRole } from "@/domain/types";

export interface NavItem {
  to: string;
  label: string;
  icon: AppIcon;
  /** Exact match only (otherwise prefix match). */
  end?: boolean;
  /** Extra path prefixes that also mark the item active. */
  match?: string[];
  /** Paths (prefixes) that must NOT mark this item active even if they match. */
  except?: string[];
  /** Shown in the mobile tab capsule (max 4; «Поиск» is the separate round button). */
  mobile?: boolean;
  /** The round search button next to the mobile tab capsule. */
  search?: boolean;
  /** Item shows the talent unread badge. */
  badge?: boolean;
  /** Drawn as the user's mini orb instead of an icon («Я»). */
  orb?: boolean;
  /** Drawn as the Navigator's water orb. On the phone it is the round button next to the capsule. */
  water?: boolean;
}

/**
 * Navigation — docs/redesign/PLAN.md §3. Desktop: left sidebar. Phone: glass tab capsule + round search.
 * Nothing is removed: secondary items live under «Ещё» in the sidebar and in the menu sheet on the phone.
 */
export const NAV: Record<DemoRole, { primary: NavItem[]; secondary: NavItem[] }> = {
  learner: {
    primary: [
      { to: "/", label: "Для тебя", icon: Cards, end: true, mobile: true },
      { to: "/guide", label: "Coach", icon: Compass, water: true },
      { to: "/talent", label: "Поиск", icon: Search, match: ["/talent/vacancy", "/talent/company"], except: ["/talent/chat"], search: true },
      { to: "/learning", label: "Учёба", icon: GraduationCap, mobile: true },
      { to: "/talent/chat", label: "Чаты", icon: ChatsCircle, mobile: true, badge: true },
      { to: "/skills", label: "Я", icon: User, mobile: true, orb: true },
    ],
    secondary: [
      { to: "/brands", label: "Бренды", icon: MapPin },
      { to: "/onboarding", label: "Онбординг · Rixos", icon: Building2 },
      { to: "/simulation", label: "Практика", icon: Gamepad2 },
      { to: "/assessment", label: "Экзамены", icon: ClipboardCheck },
      { to: "/standards", label: "Стандарты", icon: BookMarked },
      { to: "/settings", label: "Настройки", icon: Settings },
    ],
  },
  manager: {
    primary: [
      { to: "/", label: "Обзор", icon: Home, end: true, mobile: true },
      { to: "/business", label: "Команда", icon: Building2, end: true, match: ["/business/people"], mobile: true },
      { to: "/business/review", label: "Проверки", icon: Inbox, mobile: true },
      { to: "/quality", label: "Качество", icon: ShieldCheck },
      { to: "/talent", label: "Подбор", icon: Handshake, mobile: true, badge: true },
      { to: "/business/content", label: "Контент", icon: PenSquare },
      { to: "/intelligence", label: "Аналитика", icon: BarChart3 },
    ],
    secondary: [
      { to: "/brands", label: "Бренды", icon: MapPin },
      { to: "/onboarding", label: "Онбординг · Rixos", icon: Building2 },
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

export function isNavActive(item: NavItem, pathname: string): boolean {
  if (item.except?.some((p) => pathname.startsWith(p))) return false;
  if (item.match?.some((p) => pathname.startsWith(p))) return true;
  if (item.end) return pathname === item.to;
  return pathname === item.to || pathname.startsWith(item.to + "/");
}

export const ROLE_LABEL: Record<DemoRole, { short: string; long: string; hint: string }> = {
  learner: { short: "Сотрудник", long: "Сотрудник", hint: "Работа, учёба и профиль" },
  manager: { short: "Руководитель", long: "Руководитель / HR", hint: "Команда, проверки, качество и подбор" },
  creator: { short: "Методист", long: "Методист", hint: "Стандарты, курсы и экзамены" },
};

export const ROLE_HOME: Record<DemoRole, string> = { learner: "/", manager: "/", creator: "/business/content" };

export const LayoutListIcon = LayoutList;
