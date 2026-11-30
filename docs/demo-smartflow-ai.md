# Démonstration SmartFlow AI

- **Date de préparation :** 30 novembre 2026
- **Durée cible :** 8 à 10 minutes
- **Objectif :** présenter le parcours métier complet, les rôles, l’apport de l’IA et les limites réelles du projet.

## Message à faire passer

SmartFlow AI relie dans une même application la déclaration d’un incident technique, son analyse assistée par IA, la préparation d’une charte d’intervention, la validation humaine et le suivi de l’exécution sur le terrain.

Le message principal n’est pas « l’IA décide à la place des équipes ». Le message est : **l’IA accélère le diagnostic et la préparation, mais la décision et la validation restent humaines**.

## Ce qui est réellement démontrable

| Domaine | Ce qui fonctionne |
|---|---|
| Authentification | Connexion JWT, restauration de session, déconnexion, routes protégées, rôles. |
| Incidents | Déclaration, liste filtrable, détail, historique, affectation, commentaires et pièces jointes. |
| Analyse IA | Analyse d’un incident, résultat persisté, historique des analyses, priorité suggérée. |
| Chartes | Génération d’un brouillon depuis la dernière analyse, création manuelle, soumission, validation ou refus. |
| Interventions | Création depuis une charte validée, affectation à un agent, démarrage, étapes, blocage éventuel, rapport final. |
| Tableaux de bord | Indicateurs adaptés aux profils `ADMIN`/`MANAGER`, `AGENT` et `EMPLOYEE`. |

Les pages **Utilisateurs**, **Notifications** et **Paramètres** sont des écrans d’initialisation côté frontend. Elles ne doivent pas être présentées comme des fonctionnalités complètes.

## Prérequis

- MySQL accessible sur `localhost:3306`, base `smartflow_db`.
- Java 21.
- Node.js et npm.
- Backend lancé sur `http://localhost:8080`.
- Frontend lancé sur `http://localhost:5173`.
- Fichier `.env` du frontend avec `VITE_API_URL=http://localhost:8080/api`.

### Démarrage

Backend, depuis `C:\Users\Home\IdeaProjects\SmartFlow-Ai-Back` :

```powershell
.\mvnw.cmd spring-boot:run
```

Frontend, depuis `C:\Users\Home\Desktop\SmartFlow-Ai-Front` :

```powershell
npm install
npm run dev
```

Vérifications rapides :

```powershell
Invoke-WebRequest -UseBasicParsing http://localhost:8080/api/health
Invoke-WebRequest -UseBasicParsing http://localhost:5173/login
```

Le port `8080` peut déjà être occupé par une ancienne instance du backend. Dans ce cas, vérifier que l’instance utilise bien le code et la base courants, ou lancer une instance propre sur un autre port et adapter `VITE_API_URL`.

## Comptes de démonstration

Les comptes sont créés par `DataInitializer`. Les mots de passe ne sont volontairement pas recopiés dans ce document ; utiliser ceux du backend local ou du gestionnaire de secrets de l’équipe.

| Rôle | Adresse e-mail | Usage pendant la démonstration |
|---|---|---|
| `EMPLOYEE` | `employee@smartflow.com` | Déclaration et consultation d’un incident. |
| `MANAGER` | `manager@smartflow.com` | Analyse IA, chartes, planification d’intervention. |
| `AGENT` | `agent@smartflow.com` | Exécution de l’intervention affectée. |
| `ADMIN` | `admin@smartflow.com` | Solution de secours et vision globale. |
| `AGENT` | `agent2@smartflow.com` | Second agent disponible, non utilisé dans le scénario principal. |

## Jeu de données préparé

Un jeu de données synthétique a été créé dans la base locale via l’API, avec les comptes de démonstration, sans SQL direct et sans modification du backend. Il couvre tout le parcours.

| Élément | Référence / identifiant | État |
|---|---|---|
| Incident | `INC-202611-0002` | `RESOLU`, priorité `HAUTE`, service Support Informatique & Réseaux. |
| Analyse IA | identifiant `6` | Priorité suggérée `HAUTE`. |
| Charte | identifiant `3` | `VALIDEE` par Marc Lambert, 4 étapes, 110 minutes estimées. |
| Intervention | `INT-202611-0001` | `TERMINEE`, agent Thomas Bernard, 4 étapes terminées. |
| Historique | identifiant incident `2` | 10 actions : création, analyse, charte, validation, intervention, clôture. |

L’incident plus ancien `INC-202611-0001` existe aussi dans la base, mais il n’est pas utilisé dans le scénario principal.

## Scénario recommandé — 8 à 10 minutes

### 1. Introduction — 45 secondes

- Présenter le problème : des incidents techniques suivis dans des outils dispersés.
- Présenter la réponse : un parcours unique incident → analyse → charte → intervention.
- Annoncer que la démonstration suit les quatre rôles.

### 2. Employé : déclaration et consultation — 1 minute 30

1. Se connecter avec le compte `EMPLOYEE`.
2. Montrer le tableau de bord employé.
3. Ouvrir **Incidents** et rechercher `Wi-Fi` ou `INC-202611-0002`.
4. Ouvrir le détail de l’incident.
5. Montrer le statut, la priorité, la catégorie, le service et l’historique.

**Ce qu’il faut dire :**
> L’employé déclare un incident sans connaître la solution technique. Il garde la visibilité sur son avancement et sur les actions réalisées.

**Variante courte si le temps le permet :** créer un incident de démonstration, montrer le statut `NOUVEAU`, puis revenir à l’incident préparé pour la suite du parcours. Ne pas poursuivre ce nouvel incident pendant une démonstration de 8 minutes.

### 3. Manager : analyse IA — 1 minute 30

1. Se déconnecter, puis se connecter avec le compte `MANAGER`.
2. Ouvrir **Analyses IA**.
3. Sélectionner l’incident `INC-202611-0002`.
4. Montrer l’analyse existante :
   - résumé ;
   - causes possibles ;
   - priorité suggérée et justification ;
   - recommandations ;
   - informations manquantes.

**Ce qu’il faut dire :**
> L’IA produit une aide au diagnostic, pas une décision automatique. Le manager peut appliquer ou ignorer la priorité suggérée. Le résultat est conservé avec l’incident et reste consultable dans l’historique.

Ne pas relancer une analyse sur l’incident déjà résolu pendant la démonstration principale. Si une analyse en direct est nécessaire, utiliser un incident de test séparé et prévoir quelques secondes de traitement.

### 4. Manager : charte et validation — 1 minute 30

1. Ouvrir **Chartes**.
2. Ouvrir la charte liée à l’incident.
3. Montrer le statut `VALIDEE`, le validateur et les quatre étapes.
4. Expliquer le cycle : brouillon → soumission → validation ou refus.
5. Rappeler que la charte peut être générée depuis la dernière analyse ou rédigée manuellement.

**Ce qu’il faut dire :**
> La charte transforme l’analyse en procédure d’intervention. Elle contient l’objectif, les précautions, les ressources et les étapes. La validation reste une action humaine.

### 5. Manager : intervention — 1 minute

1. Ouvrir **Interventions**.
2. Ouvrir `INT-202611-0001`.
3. Montrer l’agent affecté, les dates, les étapes et le rapport final.
4. Expliquer qu’une intervention ne peut être créée qu’à partir d’une charte validée.

**Ce qu’il faut dire :**
> La création de l’intervention réutilise les étapes de la charte. Elle est affectée à un agent, puis son exécution fait évoluer l’incident jusqu’à la résolution.

### 6. Agent : exécution — 1 minute 30

1. Se déconnecter, puis se connecter avec le compte `AGENT`.
2. Ouvrir **Interventions**.
3. Ouvrir l’intervention affectée.
4. Montrer les étapes terminées, les notes et les durées réelles.
5. Montrer le rapport final et le statut `TERMINEE`.

**Ce qu’il faut dire :**
> L’agent exécute les étapes, peut signaler un blocage avec un motif, saisit ses notes et son rapport. La clôture de l’intervention passe l’incident en `RESOLU`.

### 7. Retour Manager : tableau de bord et conclusion — 1 minute

1. Se reconnecter avec le compte `MANAGER`.
2. Ouvrir **Tableau de bord**.
3. Montrer les indicateurs par statut, priorité, catégorie et service.
4. Terminer sur les limites et la feuille de route.

## Script oral naturel

> Bonjour. SmartFlow AI est une application de gestion des incidents techniques. Dans beaucoup d’organisations, la déclaration, le diagnostic, la préparation matérielle et l’exécution sont suivis séparément. Notre objectif est de relier ces étapes autour d’un même incident.
>
> L’application est composée d’un frontend React/Vite et d’un backend Spring Boot avec une base MySQL. L’authentification utilise un JWT et les permissions sont vérifiées côté backend. Le frontend masque certaines actions, mais la sécurité réelle est appliquée par l’API.
>
> Je commence avec le rôle employé. Sophie déclare un incident Wi-Fi dans la salle de réunion. Elle peut suivre son statut, consulter son historique et ajouter des pièces jointes. L’intérêt est qu’un utilisateur non technique dispose d’un point d’entrée simple.
>
> Je passe maintenant au manager. Marc lance une analyse IA sur l’incident. Le résultat contient un résumé, des causes possibles, une priorité suggérée, des recommandations et les informations manquantes. Ce résultat est enregistré. L’IA ne décide pas seule : c’est une aide au diagnostic.
>
> À partir de cette analyse, une charte d’intervention est générée. Elle contient les étapes, les précautions et les ressources. La charte doit être soumise puis validée par un manager ou un administrateur. C’est un point de contrôle important : on ne planifie pas une intervention sur une simple suggestion automatique.
>
> Une fois la charte validée, le manager crée l’intervention et l’affecte à Thomas. L’intervention reprend les étapes de la charte. L’agent peut démarrer l’intervention, exécuter les étapes, signaler un blocage, saisir ses notes et son rapport. À la fin, l’intervention passe en terminée et l’incident en résolu.
>
> Sur le tableau de bord, le manager retrouve les indicateurs par statut, priorité, catégorie et service. L’historique permet de retracer les décisions et les actions.
>
> Pour être transparent, le projet n’est pas prêt pour une production réelle. L’audit a identifié des secrets encore présents dans la configuration, une absence de révocation immédiate des JWT, un périmètre manager à renforcer et des uploads à durcir. Le frontend n’a pas encore de tests automatisés ni de CI. Sans clé Gemini, l’IA fonctionne en mode local déterministe, ce qui suffit pour la démonstration mais ne remplace pas une validation avec un vrai modèle.
>
> La suite serait donc de corriger les risques de sécurité prioritaires, d’ajouter des tests frontend et une CI, de versionner le schéma de base et de préparer un déploiement avec secrets externalisés. Merci.

## Résultats attendus à l’écran

- L’incident `INC-202611-0002` est visible avec le statut `RESOLU` et la priorité `HAUTE`.
- L’analyse affiche une priorité suggérée `HAUTE` et des recommandations.
- La charte est `VALIDEE` et contient quatre étapes.
- L’intervention est `TERMINEE`, affectée à Thomas Bernard, avec quatre étapes terminées.
- L’historique de l’incident contient les actions de création, d’analyse, de charte, de validation, de création d’intervention, de démarrage, d’exécution et de clôture.

## Limites à annoncer clairement

1. **IA dépendante de la configuration** : sans `GEMINI_API_KEY`, le backend utilise un mode local déterministe. Aucun appel réel à Gemini n’est garanti pendant la démonstration.
2. **Validation humaine obligatoire** : l’IA ne déclenche ni ne valide une intervention.
3. **Pages incomplètes** : Utilisateurs, Notifications et Paramètres ne sont pas des modules fonctionnels complets.
4. **Tests** : 241 tests backend passent, mais il n’y a pas de test frontend ni de CI.
5. **Sécurité** : les risques de l’audit restent ouverts côté backend. L’application n’est pas validée pour une exposition en production.
6. **Transitions** : certaines actions proposées par le frontend ne sont pas acceptées par le backend. Ne pas tenter `RESOLU → EN_COURS` ni `REJETE → NOUVEAU` devant le jury.
7. **Mode démonstration** : les données sont synthétiques et locales. Aucun traitement de données de production n’est réalisé.

## Plan B

| Problème | Réaction |
|---|---|
| `401` ou session expirée | Se déconnecter puis se reconnecter. |
| Incident introuvable | Revenir à la liste, vérifier le rôle et le service, rechercher `Wi-Fi`. |
| Page IA vide | Vérifier que le compte est `MANAGER` ou `ADMIN`, puis rouvrir l’incident. |
| Charte ou intervention absente | Vérifier le service du manager et rafraîchir la page. |
| Backend inaccessible | Vérifier `http://localhost:8080/api/health` et MySQL. Ne pas modifier la configuration en direct. |
| Analyse lente | Ne pas attendre indéfiniment : montrer l’analyse déjà persistée. |
| Doute sur une action | Ne pas cliquer sur une transition non prévue ; expliquer la limite. |

## Vérifications déjà effectuées

| Vérification | Résultat |
|---|---|
| Build frontend | Succès, 1695 modules, build Vite en 5,62 s. |
| Page de connexion | Rendu vérifié en navigateur headless : champs e-mail et mot de passe présents. |
| Connexion API | Les quatre rôles principaux se connectent avec succès. |
| Contrôle de rôle | Un `EMPLOYEE` reçoit `403` sur le lancement d’une analyse IA. |
| Parcours API | Incident créé, analyse générée, charte validée, intervention créée, exécutée et terminée. |
| Résultat final | Incident `RESOLU`, intervention `TERMINEE`, quatre étapes terminées, historique de 10 actions. |

Le parcours métier a été vérifié par API. **Le clic-through complet dans le navigateur doit encore être répété manuellement avant la soutenance**, car aucun test E2E frontend n’est installé.

## Checklist avant la soutenance

- [ ] MySQL et backend sont lancés.
- [ ] Le frontend répond sur `http://localhost:5173`.
- [ ] `VITE_API_URL` pointe vers le bon backend.
- [ ] Les quatre comptes de démonstration sont testés.
- [ ] L’incident `INC-202611-0002` est visible avec le statut `RESOLU`.
- [ ] La charte `3` est `VALIDEE`.
- [ ] L’intervention `INT-202611-0001` est `TERMINEE`.
- [ ] Le tableau de bord manager s’affiche correctement.
- [ ] Une solution de secours est prête en cas de panne réseau ou backend.
- [ ] Les mots de passe et secrets ne sont pas affichés à l’écran.
- [ ] Les pages placeholders ne sont pas présentées comme terminées.

## À ne pas faire pendant la démonstration

- Ne pas lancer `mvn test` ou un build en direct : garder le temps pour le parcours métier.
- Ne pas supprimer les données préparées.
- Ne pas créer de compte ou de fichier non prévu.
- Ne pas présenter l’IA comme autonome ou infaillible.
- Ne pas affirmer que l’application est prête pour la production.
- Ne pas montrer de fichier de configuration contenant des secrets.
- Ne pas cliquer sur les transitions de statut non supportées par le backend.
