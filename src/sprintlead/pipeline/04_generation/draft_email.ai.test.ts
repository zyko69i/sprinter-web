import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { draftEmail } from "./draft_email.ai.ts";
import type { DraftContext } from "../../types.ts";

describe("draftEmail — contenu vérifiable", () => {
  it("n'invente pas de preuve sociale dans le message commercial", () => {
    const context = {
      company: { name: "Atelier Test", city: "Lyon", trade: "plomberie" },
      mission: { city: "Lyon", offer: "Une page de contact plus claire." },
      signals: [],
    } as unknown as DraftContext;

    const draft = draftEmail(context);
    assert.match(draft.body, /Atelier Test/);
    assert.match(draft.body, /piste concrète adaptée à votre entreprise/);
    assert.doesNotMatch(draft.body, /d'autres entreprises .* ont mis en place/i);
  });
});
