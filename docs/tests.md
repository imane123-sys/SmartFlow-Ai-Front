# Tests et vérifications

Ce document distingue les tests automatisés présents dans le projet, les commandes utilisées pour les exécuter et les vérifications manuelles déjà effectuées.

## Commandes utilisées

| Vérification | Commande | Dossier d’exécution |
|---|---|---|
| Compilation et build frontend | `npm run build` | `C:\Users\Home\Desktop\SmartFlow-Ai-Front` |
| Démarrage frontend | `npm run dev` | `C:\Users\Home\Desktop\SmartFlow-Ai-Front` |
| Aperçu du build frontend | `npm run preview` | `C:\Users\Home\Desktop\SmartFlow-Ai-Front` |
| Tests backend | `.\mvnw.cmd test` | `C:\Users\Home\IdeaProjects\SmartFlow-Ai-Back` |
| Démarrage backend | `.\mvnw.cmd spring-boot:run` | `C:\Users\Home\IdeaProjects\SmartFlow-Ai-Back` |

`mvn` n’étant pas disponible dans le PATH de l’environnement de vérification, le wrapper Maven fourni par le dépôt backend a été utilisé.

## Tests automatisés backend

Le dépôt backend contient 28 fichiers de test sous `src/test/java/com/smartflow/` et 241 méthodes annotées `@Test`. Aucun test n’est marqué `@Disabled`.

### Tests de contexte

| Fichier | Couverture |
|---|---|
| `SmartFlowApplicationTests.java` | Chargement du contexte Spring Boot. |
| `DataInitializerTest.java` | Création idempotente des services, catégories et utilisateurs initiaux. |
| `PasswordHashGeneratorTest.java` | Génération d’un hash de mot de passe. |

### Tests de contrôleurs

Les tests de contrôleurs utilisent `@SpringBootTest`, `@AutoConfigureMockMvc`, des services simulés avec `@MockBean` et `@WithMockUser`.

| Fichier | Domaine couvert |
|---|---|
| `AiAnalysisControllerTest.java` | Analyse IA d’un incident et consultation des analyses. |
| `AttachmentControllerTest.java` | Upload, liste, métadonnées, téléchargement et suppression des pièces jointes. |
| `AuthControllerTest.java` | Connexion, inscription avec rôle forcé à `EMPLOYEE`, récupération de l’utilisateur courant. |
| `CategoryControllerTest.java` | Liste, détail et administration des catégories. |
| `CharterControllerTest.java` | Génération, création, modification, soumission, validation et rejet des chartes. |
| `DashboardControllerTest.java` | Tous les endpoints de tableau de bord. |
| `HealthControllerTest.java` | Endpoint de santé public. |
| `IncidentControllerTest.java` | Création, liste, détail, modification, statut, affectation et historique. |
| `InterventionControllerTest.java` | Création, liste, détail, affectation, démarrage, étapes, finalisation et annulation. |
| `NotificationControllerTest.java` | Liste, compteur, résumé, lecture et suppression des notifications. |
| `ServiceControllerTest.java` | Liste, détail et administration des services. |
| `UserControllerTest.java` | Liste des agents affectables et administration des utilisateurs. |

### Tests de services et de sécurité

| Fichier | Domaine couvert |
|---|---|
| `AiAnalysisServiceTest.java` | Droits d’analyse, persistance et règles d’accès. |
| `AttachmentServiceTest.java` | Stockage, téléchargement, suppression et permissions. |
| `AuthServiceTest.java` | Connexion, inscription, mot de passe et rôle `EMPLOYEE`. |
| `CategoryServiceTest.java` | Règles CRUD des catégories. |
| `CharterServiceTest.java` | Workflow `BROUILLON` → `EN_ATTENTE_VALIDATION` → `VALIDEE`/`REFUSEE`, génération et historique. |
| `DashboardServiceTest.java` | Calcul des indicateurs et filtrage par service. |
| `GeminiServiceTest.java` | Analyse des réponses, repli et mode déterministe local. |
| `IncidentServiceTest.java` | Création, recherche, filtrage agent, transitions de statut et historique. |
| `InterventionServiceTest.java` | Cycle de vie des interventions, étapes et historique. |
| `NotificationServiceTest.java` | Création, lecture et règles d’accès aux notifications. |
| `ServiceServiceTest.java` | Règles CRUD des services. |
| `UserServiceTest.java` | Création, modification, statut et recherche des agents. |
| `JwtUtilsTest.java` | Génération, validation et gestion des tokens JWT invalides ou expirés. |

Les tests de services utilisent principalement Mockito via `@ExtendWith(MockitoExtension.class)`.

## Résultats des derniers tests exécutés

| Commande | Résultat |
|---|---|
| `npm run build` | Succès. Build Vite terminé en `3.71s`, artefact généré dans `dist/`. |
| `.\mvnw.cmd test` | Succès : `Tests run: 241, Failures: 0, Errors: 0, Skipped: 0`, `BUILD SUCCESS`. |

Ces deux commandes ont été relancées après la rédaction des documents. Les rapports Surefire sont présents dans `C:\Users\Home\IdeaProjects\SmartFlow-Ai-Back\target\surefire-reports\`.

## Vérifications manuelles effectuées

Un smoke test HTTP réel a été effectué contre le backend démarré avec MySQL. Le port `8080` étant occupé localement par un service Docker/WSL, le backend a été lancé sur le port `18080` avec :

```powershell
.\mvnw.cmd spring-boot:run "-Dspring-boot.run.arguments=--server.port=18080"
```

Résultats observés :

| Vérification | Résultat |
|---|---|
| `GET /api/health` | `200` |
| `GET /api/auth/me` sans token | `401` |
| `GET /api/services` sans token | `200`, 2 services |
| `POST /api/auth/login` avec un compte d’initialisation | Connexion réussie, rôle `ADMIN` |
| `GET /api/auth/me` avec token | Rôle `ADMIN` |
| `GET /api/incidents?page=0&size=5` | 1 incident présent |
| `GET /api/users/agents` | 2 agents affectables |
| `GET /api/interventions?page=0&size=5` | 0 intervention présente |
| `GET /api/incidents/{id}/analyses` | 5 analyses pour l’incident existant |

Aucune donnée de test supplémentaire n’a été créée pendant ce smoke test. Les identifiants et le token ne sont pas reproduits ici.

## Vérification frontend complémentaire

- `npm run build` compile l’application sans erreur.
- Aucune vérification de console navigateur, de parcours interactif en navigateur ni de test end-to-end n’a été effectuée.
- Aucun test unitaire frontend n’est configuré : le dépôt ne contient ni Jest, ni Vitest, ni Playwright, ni Cypress.

## Limites de la couverture

- Aucun pipeline CI n’existe dans les deux dépôts.
- Les contrôleurs sont testés avec des services simulés : les tests ne couvrent pas l’enchaînement complet HTTP → service → repository sur tous les cas métier.
- Les appels réels à Google Gemini n’ont pas été validés avec une clé API réelle ; le comportement testé est principalement le parsing, les replis et le mode local déterministe.
- Les pages frontend placeholders (`/users`, `/notifications`, `/settings`) ne sont pas couvertes par des tests fonctionnels.
- Aucun test de performance, de charge, d’accessibilité ou de pénétration sécurité n’a été réalisé.
- Le smoke test manuel couvre la lecture et l’authentification, mais pas toutes les mutations (création d’incident, validation de charte, exécution d’intervention).
