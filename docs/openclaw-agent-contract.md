# Contrat d'équipe IA SprintLead / OpenClaw

## Rôles

OpenClaw est l'orchestrateur. Il distribue les missions aux agents spécialisés et récupère leurs résultats. SprintLead est le poste de pilotage et le registre de référence : il conserve les rapports reçus, les sources, les statuts et l'historique.

Les spécialistes prévus sont :

| Identifiant | Mission |
| --- | --- |
| `prospecting` | Trouver des entreprises correspondant au brief |
| `qualification` | Évaluer leur adéquation avec la cible et l'offre |
| `enrichment` | Compléter les fiches avec des informations vérifiables |
| `commercial` | Préparer des approches personnalisées, sans les envoyer |
| `radar` | Repérer les changements et opportunités |
| `quality-control` | Vérifier les sources, doublons et incohérences |

## Réception actuelle

Le point d'entrée existant est `POST /api/agency/intake`. Il exige :

- l'en-tête `Authorization: Bearer <AGENCY_INTAKE_SECRET>` ;
- un corps JSON inférieur ou égal à 20 000 caractères ;
- un identifiant d'agent, un type, un titre, un résumé ;
- un statut `verified` ou `hypothesis` ;
- au moins une source HTTP(S) publique avec sa date de vérification ;
- au plus huit sources.

Exemple de rapport accepté :

```json
{
  "id": "report_20261206_001",
  "agentId": "prospecting",
  "kind": "prospect",
  "title": "Entreprises correspondant à la mission",
  "summary": "Résumé factuel des résultats et de la méthode.",
  "status": "verified",
  "sources": [
    {
      "url": "https://annuaire-entreprises.data.gouv.fr/",
      "checkedAt": "2026-12-06T10:00:00.000Z",
      "note": "Source consultée pour vérifier l'identité de l'entreprise."
    }
  ],
  "company": {
    "name": "Nom de l'entreprise",
    "city": "Ville",
    "siren": "123456789",
    "website": "https://example.fr/"
  }
}
```

Le champ `company` est facultatif. Pour un rapport multi-entreprises, le résumé et les sources doivent clairement indiquer le périmètre ; le schéma actuel stocke une seule fiche entreprise par rapport.

## Règles impératives pour les agents

1. Ne jamais inventer une entreprise, une coordonnée, un chiffre, un avis ou une source.
2. Séparer explicitement les faits vérifiés des hypothèses.
3. Chaque affirmation déterminante doit être rattachée à une source consultable et datée.
4. Signaler les données introuvables comme « inconnues », jamais comme « absentes ».
5. Ne pas envoyer de message, email, WhatsApp, appel ou formulaire. Préparer uniquement des brouillons.
6. Ne pas contourner les protections des sites ni collecter des données privées ou sensibles.
7. Utiliser un identifiant stable parmi ceux du registre des spécialistes.
8. En cas d'échec, transmettre un rapport d'erreur exploitable plutôt que fabriquer un résultat.

## Déclenchement depuis SprintLead

La page **Apports** permet de choisir une mission existante et de cliquer sur **Lancer les six spécialistes**.

Le serveur SprintLead :
1. relit la configuration OpenClaw active déjà enregistrée dans `sprint_models` ;
2. appelle `GET /v1/models` et extrait les identifiants `openclaw/<agentId>` réellement exposés, sans compter `openclaw/default` ;
3. appelle la passerelle privée `/v1/chat/completions` avec le modèle-agent OpenClaw enregistré ;
4. demande à l'orchestrateur d'appeler `agents_list`, découvre les agents existants autorisés, associe chaque spécialité à un identifiant réel distinct, puis lance ces agents via `sessions_spawn` avec `agentId` ; aucun agent n'est créé ;
5. expose à l'orchestrateur l'outil client `submit_agency_reports` ; celui-ci doit remettre un lot de six rapports distincts avec `sourceAgentId`, l'identifiant réel du bot OpenClaw ;
6. valide les six identifiants, les six `sourceAgentId` distincts (qui doivent appartenir à la liste découverte), les sources et les dates, puis enregistre les rapports dans `sprint_agency_reports` ;
7. affiche une erreur si le lot est absent, incomplet ou invalide. Aucun rapport fictif n'est créé par SprintLead.

Le jeton OpenClaw reste côté serveur et n'est pas inclus dans le prompt. L'appel utilise la session `sprintlead:mission:<missionId>`. L'API OpenClaw Chat Completions doit être activée et le profil de l'agent orchestrateur doit autoriser `agents_list` (via `group:agents` ou une autorisation explicite), `sessions_spawn` et l'attente des sous-agents (`sessions_yield` ou `agents_wait`), ainsi que les outils de recherche nécessaires. Les identifiants réels sont enregistrés avec les rapports et affichés dans SprintLead. Si six correspondances fiables ne sont pas possibles, l'orchestrateur doit s'arrêter sans créer de bot ni fabriquer de rapport.

## Limites techniques à ne pas masquer

- Le premier test réel dépend de la configuration et des permissions effectives de la passerelle OpenClaw ; SprintLead ne peut pas activer à distance un outil désactivé dans OpenClaw.
- Le radar de l'application ne devient pas un ordonnanceur permanent : le lancement de l'équipe se fait manuellement depuis Apports.
- Aucun email, WhatsApp, appel ou formulaire commercial n'est envoyé. Le spécialiste commercial ne produit que des brouillons.
- Une réponse textuelle de l'orchestrateur sans lot de six rapports n'est jamais affichée comme une exécution réussie.
