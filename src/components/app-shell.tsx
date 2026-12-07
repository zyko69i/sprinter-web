import { Link, useRouterState } from "@tanstack/react-router";
import { Building2, House, Mail, MessageCircle, RefreshCw, Brain } from "lucide-react";
import { cn } from "./cn";
import { useWorkspace } from "@/sprintlead/sprint-context";

const NAV = [
  { to: "/", label: "Accueil", icon: House },
  { to: "/discussion", label: "Discussion", icon: MessageCircle },
  { to: "/companies", label: "Entreprises", icon: Building2 },
  { to: "/approaches", label: "Messages", icon: Mail },
  { to: "/radar", label: "Suivi", icon: RefreshCw },
  { to: "/nucleus", label: "Noyau", icon: Brain },
] as const;

function isCurrent(path: string, to: string) {
  if (to === "/") return path === "/";
  return path === to || path.startsWith(`${to}/`);
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const path = useRouterState({ select: (state) => state.location.pathname });
  const workspace = useWorkspace();
  const missionName =
    workspace.missions.find((mission) => mission.id === workspace.activeMissionId)?.name ?? "";

  return (
    <div className="min-h-screen bg-paper md:grid md:grid-cols-[232px_minmax(0,1fr)]">
      <aside className="border-b border-line bg-surface md:sticky md:top-0 md:h-screen md:border-r md:border-b-0">
        <div claMÍ”ô‰™±•à¥Ñ•µÌµ‰…Í•±¥¹”©ÕÍÑ¥™äµ‰•ÑÝ••¸Áà´ÐÁä´ÐµéÁà´Ôˆø(€€€€€€€€€€ñ1¥¹¬Ñ¼ôˆ¼ˆ±…ÍÍ9…µ”ô‰™½¹Ðµ‘¥ÍÁ±…äÑ•áÐ´Íá°ÑÉ…­¥¹œµÑ¥¡ÐÑ•áÐµ¥¹¬ˆø(€€€€€€€€€€€MÁÉ¥¹ÐñÍÁ…¸±…ÍÍ9…µ”ô‰Ñ•áÐµ½ÁÁ•Èˆù±•…ð½ÍÁ…¸ø(€€€€€€€€€€ð½1¥¹¬ø(€€€€€€€€ð½‘¥Øø(€€€€€€€€ñ¹…Ø(€€€€€€€€€…É¥„µ±…‰•°ô‰M•Ñ¥½¹Ìˆ(€€€€€€€€€±…ÍÍ9…µ”ô‰™±•à™±•àµÝÉ…À…À´ÄÁà´ÌÁˆ´Ìµé™±•àµ½°µéáÀ´ÌµéÁˆ´Ðˆ(€€€€€€€€ø(€€€€€€€€€í9X¹µ…À ¡¥Ñ•´¤€ôøì(€€€€€€€€€€€½¹ÍÐ%½¸€ô¥Ñ•´¹¥½¸ì(€€€€€€€€€€€½¹ÍÐÕÉÉ•¹Ð€ô¥ÍÕÉÉ•¹Ð¡Á…Ñ °¥Ñ•´¹Ñ¼¤ì(€€€€€€€€€€€É•ÑÕÉ¸€ (€€€€€€€€€€€€€€ñ1¥¹¬(€€€€€€€€€€€€€€€­•äõí¥Ñ•´¹Ñ½ô(€€€€€€€€€€€€€€€Ñ¼õí¥Ñ•´¹Ñ½ô(€€€€€€€€€€€€€€€…É¥„µÕÉÉ•¹ÐõíÕÉÉ•¹Ð€ü€‰Á…”ˆ€èÕ¹‘•™¥¹•‘ô(€€€€€€€€€€€€€€€±…ÍÍ9…µ”õí¸ (€€€€€€€€€€€€€€€€€€‰¥¹±¥¹”µ™±•àµ¥¸µ ´ÄÄÍ¡É¥¹¬´À¥Ñ•µÌµ•¹Ñ•È…À´ÈÉ½Õ¹‘•µ™Õ±°Áà´ÌÑ•áÐµÍ´µéÜµ™Õ±°µéÉ½Õ¹‘•µá°ˆ°(€€€€€€€€€€€€€€€€€ÕÉÉ•¹Ð€ü€‰‰œµ¥¹¬Ñ•áÐµÁ…Á•Èˆ€è€‰Ñ•áÐµ¥¹¬¡½Ù•Èé‰œµ½ÁÁ•ÈµÍ½™Ðˆ°(€€€€€€€€€€€€€€€€¥ô(€€€€€€€€€€€€€€ø(€€€€€€€€€€€€€€€€ñ%½¸±…ÍÍ9…µ”ô‰Í¥é”´Ðˆ…É¥„µ¡¥‘‘•¸ô‰ÑÉÕ”ˆ€¼ø(€€€€€€€€€€€€€€€í¥Ñ•´¹±…‰•±ô(€€€€€€€€€€€€€ð½1¥¹¬ø(€€€€€€€€€€€€€¤ì(€€€€€€€€€ô¥ô(€€€€€€€€ð½¹…Øø(€€€€€€€íµ¥ÍÍ¥½¹9…µ”€ü€ (€€€€€€€€€€ñ‘¥Ø±…ÍÍ9…µ”ô‰¡¥‘‘•¸‰½É‘•ÈµÐ‰½É‘•Èµ±¥¹”Áà´ÔÁä´Ôµé‰±½¬ˆø(€€€€€€€€€€€€ñÀ±…ÍÍ9…µ”ô‰Ñ•áÐµáÌÑÉ…­¥¹œµÝ¥‘•ÍÐÑ•áÐµµÕÑ•ÕÁÁ•É…Í”ˆù5¥ÍÍ¥½¸•¸½ÕÉÌð½Àø(€€€€€€€€€€€€ñÀ±…ÍÍ9…µ”ô‰µÐ´ÈÑ•áÐµÍ´±•…‘¥¹œµÍ¹ÕœÑ•áÐµ¥¹¬ˆùíµ¥ÍÍ¥½¹9…µ•ôð½Àø(€€€€€€€€€€ð½‘¥Øø(€€€€€€€€¤€è¹Õ±±ô(€€€€€ð½…Í¥‘”ø(€€€€€€ñ‘¥Ø±…ÍÍ9…µ”ô‰µ¥¸µÜ´Àˆùí¡¥±‘É•¹ôð½‘¥Øø(€€€€ð½‘¥Øø(€¤ì)