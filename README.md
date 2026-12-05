# sprinter-web

Noyau de **Sprintlead** : une mission, un contexte, puis toute la chaîne — extraction, signaux, score, Twin, brouillons, radar, CRM. Rien n'est envoyé sans validation humaine.

Le dépôt s'appelle `sprinter-web`. Le produit s'appelle Sprintlead.

## Chaîne

1. **Mission** — cible, ville, offre, playbook (30), fréquence radar. Ce contexte est passé partout.
2. **Extraction** — `agent.engine` interroge Google Places, SIRENE et les sites officiels. `collector` fusionne une fiche par SIREN.
3. **Signaux** — `signal_extractor` date et source chaque besoin. `confidence_scorer` ajuste la confiance selon la source. Ce n'est pas le score /100.
4. **Priorisation & Twin** — le playbook sectoriel note l'opportunité. Twin compare la fiche à un profil de client idéal. Le match secteur seul est affiché à côté, pour montrer qu'un bon code NAF ne suffit pas.
5. **Approches** — email, WhatsApp, trame d'appel. `approval.gate` bloque l'export tant qu'un humain n'a pas validé. `sent` reste `false`.
6. **Radar** — `radar.scheduler` relit les fiches suivies et peut renforcer un pic d'avis. Toujours aucun envoi.

## Arborescence

```
src/sprintlead/
├── interfaces/
│   ├── web_app/          # missions, fiches, approches, radar
│   ├── agent_console/    # pilotage de la chaîne
│   └── twin_view/        # secteur seul vs profil idéal
├── engines/
│   ├── agent.engine.ts
│   ├── companies.engine.ts
│   ├── twin.engine.ts
│   └── opportunity.ts
├── pipeline/
│   ├── 01_extraction/
│   ├── 02_enrichment/
│   ├── 03_scoring/
│   └── 04_generation/
├── monitoring/radar.scheduler.ts
└── integrations/
    ├── approval.gate.ts
    └── crm_export.ts
```

## Lancer

Node 22 ou plus.

```bash
npm install
npm run dev
```

L'application écoute sur [http://localhost:5173](http://localhost:5173).

| Script | Rôle |
| --- | --- |
| `npm run dev` | Serveur de développement |
| `npm run build` | Build de production |
| `npm run preview` | Sert le build |
| `npm run typecheck` | Vérifie TypeScript |

Le paquet npm s'appelle `sprinter-web`. Le produit s'appelle Sprintlead.

Les sources Places, SIRENE et sites lisent un registre local d'entreprises fictives. Les fonctions ont déjà la forme des connecteurs.


## Ce que ça ne fait pas

- Pas d'envoi d'email, de WhatsApp ou d'appel.
- Pas d'écriture dans HubSpot ou Salesforce : l'export est un JSON, et seulement après validation.
- Les 30 playbooks partagent une grille de signaux. La thèse et le profil Twin changent selon le métier.
