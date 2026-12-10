# SmartFlow AI

SmartFlow AI est une application de gestion des incidents techniques qui centralise le cycle de traitement d’un incident : déclaration, analyse intelligente, préparation d’une charte d’intervention et suivi de l’intervention sur le terrain.

Le projet est composé de deux dépôts distincts :

| Composant | Dépôt / dossier | Technologie |
|---|---|---|
| Frontend | `C:\Users\Home\Desktop\SmartFlow-Ai-Front` (ce dépôt) | React 18 / Vite 6 |
| Backend | `C:\Users\Home\IdeaProjects\SmartFlow-Ai-Back` | Java 21 / Spring Boot 3.3.2 / MySQL |

Les instructions de cette documentation couvrent les deux dépôts. Les commandes backend doivent être exécutées depuis le dossier du backend.

## Problème résolu

Dans une organisation, les incidents techniques sont souvent suivis dans des outils dispersés : signalement, analyse, décision, préparation matérielle et exécution ne sont pas reliés. SmartFlow AI relie ces étapes autour d’un même incident et conserve l’historique des actions.

L’application apporte :

- un point d’entrée unique pour déclarer et suivre les incidents ;
- une analyse IA des causes possibles, des recommandations et d’une priorité suggérée ;
- une charte d’intervention générée ou rédigée, puis validée ;
- un suivi structuré des interventions et de leurs étapes.

## Fonctionnalités implémentées

| Domaine | Fonctionnalités réellement disponibles |
|---|---|
| Authentification | Connexion JWT, restauration de session via `/auth/me`, déconnexion, routes protégées, gestion des rôles dans l’interface. |
| Tableau de bord | Indicateurs par statut, priorité, catégorie et service, métriques des interventions, vues adaptées à `ADMIN`/`MANAGER`, `AGENT` et `EMPLOYEE`. |
| Incidents | Création, liste filtrée et paginée, recherche, détail, modification, affectation à un agent, changements de statut commentés, historique, pièces jointes. |
| Analyses IA | Lancement d’une analyse sur un incident, historique des analyses, affichage du résumé, des causes possibles, de la priorité suggérée, des recommandations et des informations manquantes. |
| Chartes d’intervention | Génération d’un brouillon à partir de la dernière analyse, création manuelle, modification, soumission, validation, rejet et liste filtrée. |
| Interventions | Création d’une intervention planifiée, affectation d’un agent, démarrage, suivi des étapes, blocage/déblocage, notes et durée réelle, finalisation avec rapport, annulation avec motif. |
| API & documentation | API REST documentée par Springdoc, authentification Bearer, contrôle des permissions côté serveur. |

## Fonctionnalités incomplètes ou limitées

- Les pages `/users`, `/notifications` et `/settings` affichent actuellement un message d’initialisation. Elles ne constituent pas une gestion fonctionnelle.
- La fonction d’inscription existe dans l’API (`POST /api/auth/register`) mais aucune page d’inscription n’est exposée dans le frontend.
- Certaines fonctions de service frontend ne sont pas encore câblées dans l’interface : recherche par référence d’incident, certaines statistiques, CRUD utilisateur complet, gestion complète des notifications.
- Le modèle et les prompts Gemini ne sont pas personnalisés par un fichier de configuration dédié : ils sont définis dans le code du backend.
- Sans variable `GEMINI_API_KEY` renseignée, le backend utilise son mode de génération déterministe local (`mock-key`) : les analyses et brouillons de charte sont alors simulés par le code, sans appel HTTP à Google.

## Technologies utilisées

### Frontend

| Technologie | Version déclarée |
|---|---|
| React | `^18.3.1` |
| React DOM | `^18.3.1` |
| React Router DOM | `^6.28.0` |
| Axios | `^1.7.9` |
| lucide-react | `^0.469.0` |
| Vite | `^6.0.3` |
| @vitejs/plugin-react | `^4.3.4` |

Aucun framework CSS, TypeScript, ESLint, formatter ou outil de test frontend n’est configuré dans le dépôt.

### Backend

| Technologie | Version |
|---|---|
| Java | 21 |
| Spring Boot | 3.3.2 |
| Spring Web / Data JPA / Validation / Security | starters Spring Boot 3.3.2 |
| MySQL Connector/J | starter Spring Boot 3.3.2 |
| JJWT | 0.12.5 |
| Lombok | version gérée par Spring Boot |
| Springdoc OpenAPI UI | 2.6.0 |
| Maven Wrapper | 3.3.4, Maven 3.9.16 |

Le projet n’utilise pas Flyway ni Liquibase. Le schéma est maintenu par Hibernate `ddl-auto: update`.

## Architecture générale

Le frontend est une application monopage React qui appelle l’API REST du backend avec un token JWT stocké dans `localStorage`. Le backend expose les endpoints sous `/api`, persiste les données dans MySQL et appelle l’API Gemini uniquement pour la génération des analyses et des brouillons de charte.

```mermaid
flowchart LR
    U[Utilisateur] --> FE[React / Vite<br/>port 5173]
    FE -->|HTTP + Bearer JWT| API[Spring Boot<br/>port 8080<br/>/api]
    API --> DB[(MySQL<br/>smartflow_db)]
    API --> FS[(uploads/attachments)]
    API --> G[Google Gemini API]
```

Voir [docs/architecture.md](docs/architecture.md) pour le détail des couches et des relations.

## Rôles utilisateurs

| Rôle | Responsabilités principales |
|---|---|
| `ADMIN` | Accès complet : utilisateurs, services, catégories, incidents, analyses IA, chartes, interventions, notifications, tableaux de bord. |
| `MANAGER` | Pilote son service : analyses IA, chartes, interventions, affectation, validation, tableaux de bord. |
| `AGENT` | Traite les incidents qui lui sont affectés et exécute les interventions. |
| `EMPLOYEE` | Déclare des incidents, consulte ses incidents et leurs pièces jointes. |

Les permissions effectives sont appliquées dans le backend via `SecurityConfig` et les annotations `@PreAuthorize`. Le frontend masque ou affiche certaines actions selon le rôle, mais ce masquage n’est pas le mécanisme de sécurité principal.

## Relations entre les entités métier

- Un `Incident` appartient à une catégorie et à un service, est déclaré par un utilisateur, peut être affecté à un agent et possède plusieurs pièces jointes, entrées d’historique, analyses IA, chartes et interventions.
- Une `Analyse IA` est liée à un incident et à l’utilisateur qui l’a demandée.
- Une `Charte` est liée à un incident, à son créateur, à son validateur éventuel et à une liste d’étapes ordonnées.
- Une `Intervention` est liée à un incident, à une charte, à un agent affecté et à son créateur ; elle possède une liste d’étapes d’exécution.
- Une `Notification` peut référencer un incident, une intervention ou une charte.
- Les utilisateurs sont rattachés à un service.

L’enchaînement typique est : **Incident → Analyse IA → Charte validée → Intervention → étapes d’exécution**.

## Démarrage rapide

### Prérequis

- Node.js et npm
- Java 21
- MySQL ou MariaDB accessible sur `localhost:3306`
- Maven non requis localement : le backend fournit un wrapper Maven

### Backend

Depuis `C:\Users\Home\IdeaProjects\SmartFlow-Ai-Back` :

```powershell
.\mvnw.cmd spring-boot:run
```

Le backend écoute alors sur `http://localhost:8080`.

### Frontend

Depuis `C:\Users\Home\Desktop\SmartFlow-Ai-Front` :

```powershell
npm install
npm run dev
```

Le frontend est servi sur `http://localhost:5173`.

Copier `.env.example` vers `.env` et conserver :

```env
VITE_API_URL=http://localhost:8080/api
```

Le fichier `.env` est ignoré par Git. Voir la section configuration de [docs/architecture.md](docs/architecture.md#configuration-et-variables-denvironnement) pour les variables backend.

## Tests

```powershell
npm run build
```

```powershell
.\mvnw.cmd test
```

Les résultats détaillés et les limites de couverture sont décrits dans [docs/tests.md](docs/tests.md).

## Documentation

- [Architecture technique](docs/architecture.md)
- [API REST](docs/api.md)
- [Guide utilisateur](docs/guide-utilisateur.md)
- [Tests et vérifications](docs/tests.md)
- [Audit de sécurité et de qualité](docs/audit-securite-qualite.md)
