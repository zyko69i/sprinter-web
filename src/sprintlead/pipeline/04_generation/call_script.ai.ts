import type { Draft, DraftContext } from "../../types";

export function draftCall(ctx: DraftContext): Draft {
  const { company, mission, signals } = ctx;
  const top = signals[0];
  const lines = [
    `Accroche — « Bonjour, ${company.name} ? Je ne vous prends qu'une minute. »`,
    `Contexte — Mission : « ${mission.name} ». Offre à présenter : ${mission.offer}`,
    top
      ? `Preuve — « Je ne vous appelle pas au hasard. ${top.detail} »`
      : `Preuve — « Votre entreprise est dans le secteur et la zone recherchés pour cette mission. »`,
    "Question — « Aujourd'hui, les demandes passent surtout par le téléphone, ou vous avez déjà un autre canal ? »",
    "Suite — Si oui : proposer un créneau de dix minutes. Si non : remercier et noter le refus. Ne pas insister.",
  ];

  return {
    channel: "call",
    body: lines.join("\n\n"),
    basedOn: signals.slice(0, 2).map((signal) => signal.label),
  };
}
