import {
  BarChart3,
  BookMarked,
  Briefcase,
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
  Settings,
  ShieldCheck,
  User,
  Compass,
  MapPin,
  Route,
  Heart,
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
  /** Shown in the mobile tab capsule (max 4). «Я» открывается с портрета в шапке. */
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
      { to: "/path", label: "Путь", icon: Route, mobile: true, match: ["/discover", "/cv", "/documents"] },
      { to: "/talent", label: "Вакансии", icon: Briefcase, mobile: true, except: ["/talent/chat"] },
      { to: "/learning", label: "Учёба", icon: GraduationCap, mobile: true, match: ["/simulation", "/assessment"] },
      { to: "/guide", label: "Coach", icon: Compass, water: true },
      { to: "/talent/chat", label: "Чаты", icon: ChatsCircle, badge: true },
      { to: "/skills", label: "Я", icon: User, orb: true },
    ],
    secondary: [
      { to: "/adaptation", label: "Адаптация", icon: ClipboardCheck },
      { to: "/wellbeing", label: "Самочувствие", icon: Heart },
      { to: "/brands", label: "Бренды", icon: MapPin },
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
