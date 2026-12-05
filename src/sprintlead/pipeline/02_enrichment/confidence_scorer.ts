import type { Signal, SourceId } from "../../types";

/** Fiabilité de la source, distincte du score d'opportunité. */
const SOURCE_FACTOR: Record<SourceId, number> = {
  sirene: 0.98,
  adresse: 0.95,
  openstreetmap: 0.84,
  official_site: 0.9,
};

export function applyConfidence(signals: Signal[]): Signal[] {
  return signals.map((signal) => ({
    ...signal,
    confidence: Math.round(Math.min(0.99, signal.confidence * SOURCE_FACTOR[signal.source]) * 100) / 100,
  }));
}
