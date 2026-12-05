import type { Draft, DraftContext } from "../../types";

export function draftWhatsapp(ctx: DraftContext): Draft {
  const { company, mission, signals } = ctx;
  const top = signals[0];
  const hook = top ? top.label.toLowerCase() : "votre activité locale";
  const body = [
    `Bonjour, je me permets un message court pour ${company.name}.`,
    `On aide les entreprises de ${company.trade} à ${company.city} sur un point précis : ${mission.offer}`,
    top
      ? `Le signal qui m'a fait écrire : ${hook}. ${top.detail}`
      : `Je ne voulais pas vous déranger plus longtemps que ça.`,
    "Je peux vous envoyer deux exemples, ou on en reste là. Comme vous préférez.",
  ].join("\n\n");

  return {
    channel: "whatsapp",
    body,
    basedOn: signals.slice(0, 2).map((signal) => signal.label),
  };
}
