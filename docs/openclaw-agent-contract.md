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

## Limites techniques à ne pas masquer

- L'API d'intake reçoit et enregistre les rapports ; elle ne constitue pas à elle seule une file de tâches.
- La connexion OpenClaw actuellement enregistrée sert à vérifier l'accès à sa passerelle. Le dispatch de missions aux spécialistes et le retour asynchrone doivent encore faire l'objet d'un aller-retour réel testé.
- La page Apports affiche le registre des spécialistes et les rapports reçus. Un agent sans rapport est affiché comme non confirmé, pas comme connecté.
- Le radar de l'application historique reste déclenché manuellement tant qu'un ordonnanceur externe n'est pas branché.
- Aucun envoi commercial ne doit être considéré comme effectué depuis SprintLead.
