# sprinter-web

Noyau de **Sprintlead** : une mission, un contexte, puis toute la chaîne — extraction, signaux, score, Twin, brouillons, radar, CRM. Rien n'est envoyé sans validation humaine.

Le dépôt s'appelle `sprinter-web`. Le produit s'appelle Sprintlead.

## Chaîne

1. **Mission** — cible, ville, offre, playbook (30), fréquence radar. Ce contexte est passé partout.
2. **Extraction** — `http.server` interroge le service public de recherche des entreprises (données SIRENE) et la Base Adresse Nationale. Après sélection, OpenStreetMap/Nominatim sert au rapprochement du lieu et du site publié. Le HTML du site officiel est ensuite lu. Aucun connecteur Google Places n'est actuellement branché.
3. **Signaux** — `signal_extractor` date et source chaque besoin. `confidence_scorer` ajuste la confiance selon la source. Ce n'est pas le score /100.
4. **Priorisation & Twin** — le playbook sectoriel note l'opportunité. Twin compare la fiche à un profil de client idéal. Le match secteur seul est affiché à côté, pour montrer qu'un bon code NAF ne suffit pas.
5. **Approches** — email, WhatsApp et trame d'appel sont des modèles déterministes construits à partir des faits disponibles. Grok peut les réécrire sur demande. `approval.gate` bloque l'export tant qu'un humain n'a pas validé. `sent` reste `false`.
6. **Radar** — la relecture est déclenchée manuellement depuis l'écran. `nextRunAt` calcule et affiche une échéance, mais aucun déclencheur planifié automatique n'est encore branché. Toujours aucun envoi.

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
| `npm run test:app` | Tests applicatifs |
| `npm run lint` | Analyse statique ESLint |

Le paquet npm s'appelle `sprinter-web`. Le produit s'appelle Sprintlead.

## Persistance et déploiement

Pour conserver les données entre les redémarrages d'un serveur déployé, configurez `DATABASE_URL` vers une base PostgreSQL persistante. Sans cette variable, l'application utilise PGlite en mémoire : les données disparaissent au redémarrage du processus. Ne déployez pas une instance de production sans base persistante configurée.

Le parcours Mission utilise le service public `recherche-entreprises.api.gouv.fr` (données SIRENE) et la Base Adresse Nationale. Son premier passage ne vérifie pas encore les sites : le rapprochement OpenStreetMap/Nominatim et la lecture du site interviennent après sélection. Le parcours historique « Chantier » effectue son propre rapprochement OpenStreetMap. Google Places n'est pas branché : les notes, volumes d'avis, variations d'avis et taux de réponse ne sont donc pas mesurés par cette version. Une présence inconnue ne doit jamais être interprétée comme une absence.


## Ce que ça ne fait pas

- Pas d'envoi d'email, de WhatsApp ou d'appel.
- Pas d'écriture directe dans HubSpot ou Salesforce : l'export est un JSON, et seulement après validation.
- L'équipe de six spécialistes est lancée à la demande depuis Apports via l'orchestrateur OpenClaw déjà configuré. Elle dépend des outils natifs et des permissions réellement activés sur cette passerelle.
- Pas de relecture radar automatique : le bouton lance chaque passage manuellement.
- Pas de Google Places ni de mesure des avis clients dans cette version.
- Les 30 playbooks partagent une grille de signaux. La thèse et le profil Twin changent selon le métier.


## Équipe d'agents et OpenClaw

Le modèle cible est une équipe de spécialistes pilotée par OpenClaw :

- **OpenClaw** coordonne les missions et les délégations.
- **Prospection** recherche les entreprises cibles.
- **Qualification** évalue leur adéquation avec la mission.
- **Enrichissement** complète les fiches à partir de preuves publiques.
- **Approche commerciale** prépare des brouillons sans les envoyer.
- **Radar** repère les changements et opportunités.
- **Contrôle qualité** vérifie les sources, doublons et incohérences.

SprintLead centralise les rapports, les sources et l'historique dans la page **Apports**. Les spécialistes sont définis dans `src/sprintlead/agency-agents.ts`. Un agent n'est jamais affiché comme opérationnel sur la seule base de son nom : un rapport reçu confirme uniquement qu'il a contribué.

Le contrat d'échange et les limites techniques sont documentés dans [docs/openclaw-agent-contract.md](docs/openclaw-agent-contract.md). Depuis **Apports**, sélectionnez une mission et lancez les six spécialistes. SprintLead appelle la passerelle OpenClaw déjà enregistrée, demande six sous-agents natifs et n'enregistre le passage comme réussi qu'après réception d'un lot de six rapports sourcés. Le premier lancement réel doit confirmer que les outils `sessions_spawn`, `sessions_yield` et la recherche web sont autorisés dans la configuration effective d'OpenClaw.

La CI est volontairement en lecture seule : elle installe, construit et teste le projet, sans pousser de commit ni modifier la branche.
