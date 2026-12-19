/**
 * Icon system: Phosphor (MIT). One library, one weight (regular), fill for active states.
 * Exposes the names the app used with lucide-react, so screens did not need rewriting.
 * See docs/redesign/DESIGN-SYSTEM.md §6.
 */
import type { ComponentType, SVGProps } from "react";
import {
  Archive as PArchive,
  ForkKnife as PForkKnife,
  Coffee as PCoffee,
  Bed as PBed,
  Confetti as PConfetti,
  Mountains as PMountains,
  ChartLineUp as PChartLineUp,
  Key as PKey,
  PersonSimpleWalk as PPersonSimpleWalk,
  Path as PPath,
  Pause as PPause,
  HandWaving as PHandWaving,
  ArrowCounterClockwise as PArrowCounterClockwise,
  ArrowDown as PArrowDown,
  ArrowLeft as PArrowLeft,
  ArrowRight as PArrowRight,
  ArrowSquareOut as PArrowSquareOut,
  ArrowUUpLeft as PArrowUUpLeft,
  ArrowUp as PArrowUp,
  ArrowUpRight as PArrowUpRight,
  Barbell as PBarbell,
  BookBookmark as PBookBookmark,
  BookOpen as PBookOpen,
  BookmarkSimple as PBookmarkSimple,
  Briefcase as PBriefcase,
  Buildings as PBuildings,
  Calendar as PCalendar,
  CalendarBlank as PCalendarBlank,
  CalendarCheck as PCalendarCheck,
  Cards as PCards,
  CaretDown as PCaretDown,
  CaretRight as PCaretRight,
  ChartBar as PChartBar,
  ChatCircle as PChatCircle,
  ChatsCircle as PChatsCircle,
  Check as PCheck,
  CheckCircle as PCheckCircle,
  Circle as PCircle,
  CircleDashed as PCircleDashed,
  Clipboard as PClipboard,
  ClipboardText as PClipboardText,
  Clock as PClock,
  DotsSixVertical as PDotsSixVertical,
  DotsThree as PDotsThree,
  Envelope as PEnvelope,
  Eye as PEye,
  EyeSlash as PEyeSlash,
  FileArrowUp as PFileArrowUp,
  FilePlus as PFilePlus,
  FileText as PFileText,
  Flag as PFlag,
  GameController as PGameController,
  GearSix as PGearSix,
  GraduationCap as PGraduationCap,
  Heart as PHeart,
  Hourglass as PHourglass,
  House as PHouse,
  IdentificationCard as PIdentificationCard,
  Info as PInfo,
  Layout as PLayout,
  Lightbulb as PLightbulb,
  Bell as PBell,
  Snowflake as PSnowflake,
  Scales as PScales,
  Link as PLink,
  ListBullets as PListBullets,
  LockSimple as PLockSimple,
  MagnifyingGlass as PMagnifyingGlass,
  MapPin as PMapPin,
  Medal as PMedal,
  Minus as PMinus,
  Notebook as PNotebook,
  PaperPlaneRight as PPaperPlaneRight,
  PaperPlaneTilt as PPaperPlaneTilt,
  PencilLine as PPencilLine,
  PencilSimpleLine as PPencilSimpleLine,
  Phone as PPhone,
  Play as PPlay,
  PlayCircle as PPlayCircle,
  Plus as PPlus,
  Printer as PPrinter,
  Question as PQuestion,
  Quotes as PQuotes,
  RadioButton as PRadioButton,
  SealCheck as PSealCheck,
  ShareNetwork as PShareNetwork,
  ShieldCheck as PShieldCheck,
  SidebarSimple as PSidebarSimple,
  SignOut as PSignOut,
  SlidersHorizontal as PSlidersHorizontal,
  Sparkle as PSparkle,
  Table as PTable,
  Translate as PTranslate,
  Trash as PTrash,
  Tray as PTray,
  UploadSimple as PUploadSimple,
  User as PUser,
  UserCircle as PUserCircle,
  UserGear as PUserGear,
  UserPlus as PUserPlus,
  Fire as PFire,
  HandsClapping as PHandsClapping,
  Copy as PCopy,
  Trophy as PTrophy,
  UsersThree as PUsersThree,
  Warning as PWarning,
  WarningCircle as PWarningCircle,
  WarningOctagon as PWarningOctagon,
  Wrench as PWrench,
  X as PX,
  XCircle as PXCircle,
  Handshake as PHandshake,
  SquaresFour as PSquaresFour,
  Moon as PMoon,
  Sun as PSun,
  Monitor as PMonitor,
  ShootingStar as PShootingStar,
  Compass as PCompass,
  Wind as PWind,
  Microphone as PMicrophone,
  ClockCounterClockwise as PClockCounterClockwise,
  DownloadSimple as PDownloadSimple,
  TrendUp as PTrendUp,
  Images as PImages,
  type Icon as PhosphorIcon,
  type IconWeight,
} from "@phosphor-icons/react";

export type IconProps = Omit<SVGProps<SVGSVGElement>, "ref"> & { size?: number | string; strokeWidth?: number | string; weight?: IconWeight; absoluteStrokeWidth?: boolean };
export type AppIcon = ComponentType<IconProps>;
/** Back-compat alias for the former lucide type. */
export type LucideIcon = AppIcon;

function wrap(P: PhosphorIcon, fixed?: IconWeight): AppIcon {
  const C = ({ size = 24, strokeWidth: _s, absoluteStrokeWidth: _a, weight, ...rest }: IconProps) => <P size={size} weight={fixed ?? weight ?? "regular"} {...(rest as object)} />;
  C.displayName = P.displayName;
  return C;
}

export const AlertOctagon = wrap(PWarningOctagon);
export const AlertTriangle = wrap(PWarning);
export const Archive = wrap(PArchive);
export const ArrowDown = wrap(PArrowDown);
export const ArrowLeft = wrap(PArrowLeft);
export const ArrowRight = wrap(PArrowRight);
export const ArrowUp = wrap(PArrowUp);
export const ArrowUpRight = wrap(PArrowUpRight);
export const Award = wrap(PMedal);
export const BadgeCheck = wrap(PSealCheck);
export const BarChart3 = wrap(PChartBar);
export const BookMarked = wrap(PBookBookmark);
export const BookOpen = wrap(PBookOpen);
export const Bookmark = wrap(PBookmarkSimple);
export const BookmarkCheck = wrap(PBookmarkSimple, "fill");
export const Briefcase = wrap(PBriefcase);
export const Building2 = wrap(PBuildings);
export const Calendar = wrap(PCalendarBlank);
export const CalendarClock = wrap(PCalendarCheck);
export const CalendarRange = wrap(PCalendar);
export const Check = wrap(PCheck);
export const CheckCircle2 = wrap(PCheckCircle);
export const ChevronDown = wrap(PCaretDown);
export const ChevronRight = wrap(PCaretRight);
export const Circle = wrap(PCircle);
export const CircleAlert = wrap(PWarningCircle);
export const CircleDashed = wrap(PCircleDashed);
export const CircleDot = wrap(PRadioButton);
export const ClipboardCheck = wrap(PClipboardText);
export const ClipboardPlus = wrap(PClipboard);
export const Clock = wrap(PClock);
export const Clock3 = wrap(PClock);
export const Dumbbell = wrap(PBarbell);
export const ExternalLink = wrap(PArrowSquareOut);
export const Eye = wrap(PEye);
export const EyeOff = wrap(PEyeSlash);
export const FilePlus2 = wrap(PFilePlus);
export const FileText = wrap(PFileText);
export const FileUp = wrap(PFileArrowUp);
export const Flag = wrap(PFlag);
export const Gamepad2 = wrap(PGameController);
export const GraduationCap = wrap(PGraduationCap);
export const GripVertical = wrap(PDotsSixVertical);
export const Heart = wrap(PHeart);
export const HelpCircle = wrap(PQuestion);
export const Home = wrap(PHouse);
export const Hourglass = wrap(PHourglass);
export const IdCard = wrap(PIdentificationCard);
export const Inbox = wrap(PTray);
export const Info = wrap(PInfo);
export const Languages = wrap(PTranslate);
export const LayoutList = wrap(PListBullets);
export const LayoutTemplate = wrap(PLayout);
export const Lightbulb = wrap(PLightbulb);
export const Bell = wrap(PBell);
export const Snowflake = wrap(PSnowflake);
export const Scales = wrap(PScales);
export const Link2 = wrap(PLink);
export const Lock = wrap(PLockSimple);
export const LogOut = wrap(PSignOut);
export const Mail = wrap(PEnvelope);
export const MapPin = wrap(PMapPin);
export const MessageCircle = wrap(PChatCircle);
export const MessagesSquare = wrap(PChatsCircle);
export const Minus = wrap(PMinus);
export const MoreHorizontal = wrap(PDotsThree);
export const NotebookPen = wrap(PNotebook);
export const PanelRightOpen = wrap(PSidebarSimple);
export const PenLine = wrap(PPencilLine);
export const PenSquare = wrap(PPencilSimpleLine);
export const Phone = wrap(PPhone);
export const Play = wrap(PPlay);
export const PlayCircle = wrap(PPlayCircle);
export const Plus = wrap(PPlus);
export const Printer = wrap(PPrinter);
export const Quote = wrap(PQuotes);
export const RotateCcw = wrap(PArrowCounterClockwise);
export const Search = wrap(PMagnifyingGlass);
export const SearchX = wrap(PMagnifyingGlass);
export const Send = wrap(PPaperPlaneTilt);
export const SendHorizontal = wrap(PPaperPlaneRight);
export const Settings = wrap(PGearSix);
export const Share2 = wrap(PShareNetwork);
export const ShieldCheck = wrap(PShieldCheck);
export const SlidersHorizontal = wrap(PSlidersHorizontal);
export const Sparkles = wrap(PSparkle);
export const Table2 = wrap(PTable);
export const Trash2 = wrap(PTrash);
export const Undo2 = wrap(PArrowUUpLeft);
export const Upload = wrap(PUploadSimple);
export const User = wrap(PUser);
export const UserCog = wrap(PUserGear);
export const UserPlus = wrap(PUserPlus);
export const Flame = wrap(PFire);
export const HandsClapping = wrap(PHandsClapping);
export const Copy = wrap(PCopy);
export const Trophy = wrap(PTrophy);
export const UserRound = wrap(PUserCircle);
export const UserRoundCog = wrap(PUserGear);
export const Users = wrap(PUsersThree);
export const Wrench = wrap(PWrench);
export const X = wrap(PX);
export const XCircle = wrap(PXCircle);
export const Cards = wrap(PCards);
export const ChatsCircle = wrap(PChatsCircle);
export const Handshake = wrap(PHandshake);
export const SquaresFour = wrap(PSquaresFour);
export const Moon = wrap(PMoon);
export const Sun = wrap(PSun);
export const Monitor = wrap(PMonitor);
export const ShootingStar = wrap(PShootingStar);
export const Compass = wrap(PCompass);
export const Wind = wrap(PWind);
export const Microphone = wrap(PMicrophone);
export const History = wrap(PClockCounterClockwise);
export const Download = wrap(PDownloadSimple);
export const TrendUp = wrap(PTrendUp);
export const Images = wrap(PImages);
export const ForkKnife = wrap(PForkKnife);
export const Coffee = wrap(PCoffee);
export const Bed = wrap(PBed);
export const Confetti = wrap(PConfetti);
export const Mountains = wrap(PMountains);
export const ChartLineUp = wrap(PChartLineUp);
export const Key = wrap(PKey);
export const PersonSimpleWalk = wrap(PPersonSimpleWalk);
export const Route = wrap(PPath);
export const Pause = wrap(PPause);
export const SealCheck = wrap(PSealCheck);
export const HandWaving = wrap(PHandWaving);
/** Filled variants for active states. */
export const fill = (I: AppIcon): AppIcon => (p: IconProps) => <I {...p} weight="fill" />;
