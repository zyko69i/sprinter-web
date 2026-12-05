import { norm } from "./match";

/** Paris, Lyon et Marseille n'utilisent pas le code commune BAN pour les établissements. */
export function postalRange(city: string, postcode: string): string[] {
  const name = norm(city);
  if (name === "lyon") return Array.from({ length: 9 }, (_, index) => `6900${index + 1}`);
  if (name === "paris") {
    return Array.from({ length: 20 }, (_, index) => `750${String(index + 1).padStart(2, "0")}`);
  }
  if (name === "marseille") {
    return Array.from({ length: 16 }, (_, index) => `130${String(index + 1).padStart(2, "0")}`);
  }
  return postcode ? [postcode] : [];
}

export function sameCity(companyCity: string, wanted: string): boolean {
  const city = norm(companyCity);
  const mission = norm(wanted);
  if (!city || !mission) return false;
  if (city === mission) return true;
  if (city.startsWith(`${mission} `) || mission.startsWith(`${city} `)) return true;
  return false;
}
