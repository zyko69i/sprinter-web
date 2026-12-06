import { related } from "./match.ts";
import type { IcpProfile, Playbook, SignalKind } from "./types.ts";

const TRADE_WEIGHTS: Partial<Record<SignalKind, number>> = {
  thin_web_presence: 18,
  no_booking: 16,
  no_contact_form: 14,
  review_spike: 12,
  slow_site: 10,
  rating_gap: 10,
  weak_mobile: 8,
  low_response: 8,
  stale_hours: 6,
  recent_creation: 5,
};

export const ICPS: IcpProfile[] = [
  {
    id: "artisan-digital-gap",
    name: "Artisan établi, trou digital",
    minYears: 8,
    minReviews: 40,
    wantsFormGap: true,
    wantsBookingGap: true,
    summary: "Activité locale installée, demande non mesurée ici, présence web qui ne convertit pas.",
  },
  {
    id: "hospitality-direct",
    name: "Salle qui rate les réservations",
    minYears: 5,
    minReviews: 80,
    wantsFormGap: true,
    wantsBookingGap: true,
    summary: "Le métier est local. La réservation en ligne se vérifie sur le site, pas sur un avis inventé.",
  },
  {
    id: "professional-quiet",
    name: "Cabinet discret, demande entrante",
    minYears: 10,
    minReviews: 15,
    wantsFormGap: true,
    wantsBookingGap: false,
    summary: "La confiance se joue sur le premier contact. Le formulaire se lit sur le site réel.",
  },
];

const ICP_NAME = Object.fromEntries(ICPS.map((icp) => [icp.id, icp.name]));

function playbook(
  id: string,
  name: string,
  trades: string[],
  aliases: string[],
  thesis: string,
  icpId = "artisan-digital-gap",
): Playbook {
  return { id, name, trades, aliases, icpId, thesis, weights: TRADE_WEIGHTS };
}

export const PLAYBOOKS: Playbook[] = [
  playbook("plomberie", "Plomberie & dépannage", ["plomberie", "chauffage"], ["plombier", "plomberie", "chauffagiste"], "L'urgence cache souvent un site qui ne prend pas rendez-vous."),
  playbook("electricite", "Électricité", ["electricite"], ["electricien", "electricite"], "Mise aux normes et dépannage : un site lent se mesure, il ne s'invente pas."),
  playbook("chauffage", "Chauffage", ["chauffage"], ["chauffagiste", "chauffage", "chaudiere"], "Saisonnalité forte : le formulaire se vérifie sur la page, pas dans un catalogue."),
  playbook("couverture", "Couverture & toiture", ["couverture"], ["couvreur", "toiture", "couverture"], "Chantier à fort ticket : le prospect compare les sites qui existent vraiment."),
  playbook("menuiserie", "Menuiserie", ["menuiserie"], ["menuisier", "menuiserie"], "Devis long : sans formulaire lu sur le site, l'atelier répond trop tard."),
  playbook("peinture", "Peinture", ["peinture"], ["peintre", "peinture"], "Demande locale. La page réelle dit si le devis peut partir en ligne."),
  playbook("maconnerie", "Maçonnerie", ["maconnerie"], ["macon", "maconnerie"], "Bouche-à-oreille fort. La vitrine se juge sur ce que le site renvoie."),
  playbook("climatisation", "Climatisation", ["climatisation"], ["climaticien", "climatisation"], "Pics d'été : la prise de rendez-vous doit être dans le HTML, pas supposée."),
  playbook("serrurerie", "Serrurerie", ["serrurerie"], ["serrurier", "serrurerie"], "Intention immédiate. Le temps de réponse est celui du serveur, pas une estimation."),
  playbook("nettoyage", "Nettoyage", ["nettoyage"], ["nettoyage", "proprete"], "Contrats récurrents : le besoin est un devis simple, visible ou non sur le site."),
  playbook("paysagiste", "Paysage", ["paysage"], ["paysagiste", "jardinier", "paysage"], "Saison courte. Le site dit s'il convertit, les avis ne sont pas simulés."),
  playbook("demenagement", "Déménagement", ["demenagement"], ["demenageur", "demenagement"], "Comparaison en ligne. L'absence de formulaire se constate sur la page."),
  playbook("garage-auto", "Garage automobile", ["garage"], ["garage", "mecanicien", "mecanique"], "Entretien récurrent. Le rendez-vous en ligne se cherche dans le HTML."),
  playbook("carrosserie", "Carrosserie", ["carrosserie"], ["carrossier", "carrosserie"], "Sinistre et assurance : la prise en charge se lit sur le site réel."),
  playbook("restaurant", "Restaurant", ["restaurant"], ["restaurant", "restauration", "bistrot"], "La réservation doit être sur la page. Aucun volume d'avis n'est fabriqué.", "hospitality-direct"),
  playbook("boulangerie", "Boulangerie", ["boulangerie"], ["boulanger", "boulangerie"], "Trafic de quartier. Le click and collect se cherche, il ne se suppose pas."),
  playbook("coiffure", "Coiffure", ["coiffure"], ["coiffeur", "coiffure", "salon"], "L'agenda est le produit. Sans module de réservation vu, le trou est réel."),
  playbook("esthetique", "Esthétique", ["esthetique"], ["estheticienne", "institut", "esthetique"], "Prestations à créneau. Le trou, c'est l'agenda trouvé ou non sur le site."),
  playbook("dentiste", "Cabinet dentaire", ["dentaire"], ["dentiste", "dentaire"], "Confiance et délai. Un formulaire de premier contact se vérifie.", "professional-quiet"),
  playbook("veterinaire", "Vétérinaire", ["veterinaire"], ["veterinaire", "clinique"], "Urgence et suivi. Les horaires OSM trop anciens sont le signal, pas une note inventée."),
  playbook("immobilier", "Immobilier", ["immobilier"], ["immobilier", "agence immobiliere"], "Le mandat se joue sur la réactivité du premier échange."),
  playbook("expert-comptable", "Expertise comptable", ["comptable"], ["comptable", "expert comptable"], "Le dirigeant cherche un interlocuteur. Le formulaire se lit.", "professional-quiet"),
  playbook("avocat", "Cabinet d'avocat", ["avocat"], ["avocat", "cabinet"], "La prise de contact doit filtrer sans refroidir.", "professional-quiet"),
  playbook("agence-web", "Agence web", ["agence web"], ["agence web", "studio"], "Beaucoup vendent le web. La lenteur se mesure au chronomètre du fetch."),
  playbook("formation", "Formation", ["formation"], ["formateur", "formation", "organisme"], "Sessions datées. Sans inscription vue, le trafic n'a pas de chemin."),
  playbook("transport", "Transport", ["transport"], ["transporteur", "transport", "livraison"], "Demande B2B. Le devis doit être sur le site, pas seulement au standard."),
  playbook("securite", "Sécurité", ["securite"], ["securite", "telesurveillance", "gardiennage"], "Devis technique. L'absence de brief en ligne allonge le cycle."),
  playbook("imprimerie", "Imprimerie", ["imprimerie"], ["imprimeur", "imprimerie"], "Fichiers et délais. Un formulaire de brief se constate dans le HTML."),
  playbook("opticien", "Optique", ["optique"], ["opticien", "optique"], "Renouvellement et examen. La prise de rendez-vous est le levier visible."),
  playbook("pharmacie", "Pharmacie", ["pharmacie"], ["pharmacie", "pharmacien"], "Garde et services. Un horaire OSM ancien est un signal net."),
];

export const NAF_BY_PLAYBOOK: Record<string, string[]> = {
  plomberie: ["43.22A", "43.22B"],
  electricite: ["43.21A", "43.21B"],
  chauffage: ["43.22B"],
  couverture: ["43.91A", "43.91B"],
  menuiserie: ["43.32A", "43.32B"],
  peinture: ["43.34Z"],
  maconnerie: ["43.99C", "41.20A"],
  climatisation: ["43.22B"],
  serrurerie: ["43.32B", "80.20Z"],
  nettoyage: ["81.21Z", "81.22Z"],
  paysagiste: ["81.30Z"],
  demenagement: ["49.42Z"],
  "garage-auto": ["45.20A", "45.20B"],
  carrosserie: ["45.20A"],
  restaurant: ["56.10A", "56.10C"],
  boulangerie: ["10.71C", "10.71D"],
  coiffure: ["96.02A"],
  esthetique: ["96.02B"],
  dentiste: ["86.23Z"],
  veterinaire: ["75.00Z"],
  immobilier: ["68.31Z"],
  "expert-comptable": ["69.20Z"],
  avocat: ["69.10Z"],
  "agence-web": ["62.01Z", "73.11Z"],
  formation: ["85.59A", "85.59B"],
  transport: ["49.41A", "49.41B"],
  securite: ["80.10Z", "80.20Z"],
  imprimerie: ["18.12Z"],
  opticien: ["47.78A"],
  pharmacie: ["47.73Z"],
};

const NAF_LABEL: Record<string, string> = {
  "43.22A": "Travaux d'installation d'eau et de gaz",
  "43.22B": "Installation d'équipements thermiques et de climatisation",
  "43.21A": "Installation électrique dans tous locaux",
  "43.21B": "Installation électrique sur la voie publique",
  "43.91A": "Travaux de charpente",
  "43.91B": "Travaux de couverture",
  "43.32A": "Menuiserie bois et PVC",
  "43.32B": "Menuiserie métallique et serrurerie",
  "43.34Z": "Peinture et vitrerie",
  "43.99C": "Maçonnerie générale",
  "41.20A": "Construction de maisons individuelles",
  "81.21Z": "Nettoyage courant des bâtiments",
  "81.22Z": "Autres activités de nettoyage",
  "81.30Z": "Services d'aménagement paysager",
  "49.42Z": "Services de déménagement",
  "45.20A": "Entretien et réparation de véhicules légers",
  "45.20B": "Entretien et réparation d'autres véhicules",
  "56.10A": "Restauration traditionnelle",
  "56.10C": "Restauration de type rapide",
  "10.71C": "Boulangerie et boulangerie-pâtisserie",
  "10.71D": "Pâtisserie",
  "96.02A": "Coiffure",
  "96.02B": "Soins de beauté",
  "86.23Z": "Pratique dentaire",
  "75.00Z": "Activités vétérinaires",
  "68.31Z": "Agences immobilières",
  "69.20Z": "Activités comptables",
  "69.10Z": "Activités juridiques",
  "62.01Z": "Programmation informatique",
  "73.11Z": "Activités des agences de publicité",
  "85.59A": "Formation continue d'adultes",
  "85.59B": "Autres enseignements",
  "49.41A": "Transports routiers de fret interurbains",
  "49.41B": "Transports routiers de fret de proximité",
  "80.10Z": "Activités de sécurité privée",
  "80.20Z": "Systèmes de sécurité",
  "18.12Z": "Autre imprimerie",
  "47.78A": "Commerce de détail d'optique",
  "47.73Z": "Commerce de détail de produits pharmaceutiques",
};

const LEGAL: Record<string, string> = {
  "1000": "Entrepreneur individuel",
  "5498": "EURL",
  "5499": "SARL",
  "5710": "SAS",
  "5720": "SASU",
  "5599": "SA",
  "6540": "SCI",
  "9220": "Association",
  "9221": "Association",
  "5306": "Société en nom collectif",
  "5485": "Société en commandite",
  "5785": "SELARL",
  "5800": "Société européenne",
};

const EFFECTIF: Record<string, string> = {
  NN: "Non renseigné",
  "00": "0 salarié",
  "01": "1 ou 2 salariés",
  "02": "3 à 5 salariés",
  "03": "6 à 9 salariés",
  "11": "10 à 19 salariés",
  "12": "20 à 49 salariés",
  "21": "50 à 99 salariés",
  "22": "100 à 199 salariés",
  "31": "200 à 249 salariés",
  "32": "250 à 499 salariés",
  "41": "500 à 999 salariés",
  "42": "1 000 à 1 999 salariés",
  "51": "2 000 à 4 999 salariés",
  "52": "5 000 à 9 999 salariés",
  "53": "10 000 salariés ou plus",
};

export function nafCodes(playbookId: string): string[] {
  return NAF_BY_PLAYBOOK[playbookId] ?? NAF_BY_PLAYBOOK.plomberie ?? [];
}

export function nafLabel(code: string): string {
  return NAF_LABEL[code] ?? `Activité ${code}`;
}

export function legalForm(code: string | null | undefined): string {
  if (!code) return "Forme non diffusée";
  return LEGAL[code] ?? `Forme ${code}`;
}

export function effectifLabel(code: string | null | undefined): string {
  if (!code) return "Non renseigné";
  return EFFECTIF[code] ?? `Tranche ${code}`;
}

export function getPlaybook(id: string): Playbook {
  return PLAYBOOKS.find((item) => item.id === id) ?? PLAYBOOKS[0]!;
}

export function getIcp(id: string): IcpProfile {
  return ICPS.find((icp) => icp.id === id) ?? ICPS[0]!;
}

export function icpName(id: string): string {
  return ICP_NAME[id] ?? ICPS[0]!.name;
}

export function suggestPlaybookId(target: string): string {
  const hit = PLAYBOOKS.find((item) =>
    [item.id, ...item.trades, ...item.aliases].some((token) => related(token, target)),
  );
  return hit?.id ?? "plomberie";
}
