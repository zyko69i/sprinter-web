import { sourceLabel } from "../../format.ts";
import type { Draft, DraftContext } from "../../types";

export function draftEmail(ctx: DraftContext): Draft {
  const { company, mission, signals } = ctx;
  const top = signals[0];
  const subject = top
    ? `${company.name} — ${top.label.toLowerCase()}`
    : `${company.name} — ${mission.city}`;
  const proof = top
    ? `En croisant vos données publiques, un point ressort : ${top.detail} Source : ${sourceLabel(top.source)}.`
    : `Votre activité à ${company.city} entre dans le périmètre que nous travaillons.`;

  const body = [
    "Bonjour,",
    "",
    `Je vous contacte au sujet de votre entreprise, ${company.name}, située à ${company.city}.`,
    "",
    mission.offer,
    "",
    proof,
    "",
    "Si le sujet est d'actualité, je peux vous présenter en dix minutes une piste concrète adaptée à votre entreprise.",
    "",
    "Bien à vous,",
  ].join("\n");

  return {
    channel: "email",
    subject,
    body,
    basedOn: signals.slice(0, 3).map((signal) => signal.label),
  };
}
