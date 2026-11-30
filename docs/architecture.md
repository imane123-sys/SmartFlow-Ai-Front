# Architecture technique

Ce document décrit l’architecture réellement présente dans SmartFlow AI : un frontend React consommant une API REST Spring Boot, avec persistance MySQL et intégration optionnelle à Google Gemini.

## Vue d’ensemble

```mermaid
flowchart LR
    U[Utilisateur] --> FE[Frontend React / Vite<br/>http://localhost:5173]
    FE -->|HTTP JSON + Bearer JWT| API[Backend Spring Boot<br/>http://localhost:8080/api]
    API --> DB[(MySQL<br/>smartflow_db)]
    API --> FS[(Système de fichiers<br/>uploads/attachments)]
    API --> G[Google Gemini API<br/>gemini-1.5-flash]
    API --> DOC[Springdoc<br/>/swagger-ui.html + /api-docs]
```

Le frontend et le backend sont deux dépôts Git distincts :

- Frontend : `C:\Users\Home\Desktop\SmartFlow-Ai-Front`
- Backend : `C:\Users\Home\IdeaProjects\SmartFlow-Ai-Back`

## Couches du frontend

| Couche | Fichiers / dossiers | Rôle |
|---|---|---|
| Entrée | `src/main.jsx`, `src/App.jsx` | Monte React, `BrowserRouter` et `AuthProvider`. |
| Routage | `src/routes/AppRoutes.jsx` | Routes publiques, routes protégées et contrôle `allowedRoles`. |
| Session | `src/context/AuthContext.jsx` | Lit/écrit `token` et `user` dans `localStorage`, appelle `/auth/me`, expose `hasRole`/`hasAnyRole`. |
| HTTP | `src/services/api.js` | Instance Axios, base URL, header `Authorization: Bearer`, intercepteur 401. |
| Services API | `src/services/*.js` | Un fichier par domaine : auth, incidents, analyses IA, chartes, interventions, utilisateurs, etc. |
| Pages | `src/pages/**` | Écrans fonctionnels et écrans placeholder. |
| Composants | `src/components/layout/**`, `src/components/common/**`, `src/pages/**/components/**` | Layout, sidebar, topbar, modales et composants réutilisables. |
| Styles | `src/styles/*.css` | Feuilles de style locales, sans framework CSS externe. |

Routes principales : `/login`, `/dashboard`, `/incidents`, `/incidents/create`, `/incidents/:id`, `/ai-analysis`, `/charters`, `/charters/:id`, `/interventions`, `/interventions/:id`, `/profile`, `/unauthorized`.

Routes avec restriction frontend :

- `/ai-analysis` : `MANAGER` ou `ADMIN`.
- `/users` : `ADMIN`.
- `/notifications` et `/settings` existent mais affichent un écran d’initialisation.

## Services API du frontend

Tous les chemins sont relatifs à `VITE_API_URL`, dont la valeur par défaut est `http://localhost:8080/api`.

| Service | Endpoints appelés |
|---|---|
| `authService.js` | `POST /auth/login`, `POST /auth/register`, `GET /auth/me` |
| `dashboardService.js` | `GET /dashboard/summary`, `/dashboard/incidents-by-status`, `/dashboard/incidents-by-priority`, `/dashboard/incidents-by-category`, `/dashboard/incidents-by-service`, `/dashboard/interventions` |
| `incidentService.js` | `POST /incidents`, `GET /incidents`, `GET /incidents/{id}`, `GET /incidents/reference/{reference}`, `PUT /incidents/{id}`, `PATCH /incidents/{id}/status`, `PATCH /incidents/{id}/assign`, `GET /incidents/{id}/history` |
| `aiAnalysisService.js` | `POST /incidents/{id}/analyze`, `GET /incidents/{id}/analyses`, `GET /analyses/{id}` |
| `charterService.js` | `POST /incidents/{id}/charter-draft`, `POST /incidents/{id}/charters`, `GET /charters/{id}`, `GET /incidents/{id}/charters`, `PUT /charters/{id}`, `POST /charters/{id}/submit`, `POST /charters/{id}/validate`, `POST /charters/{id}/reject` |
| `interventionService.js` | `POST /interventions`, `GET /interventions`, `GET /interventions/{id}`, `GET /incidents/{id}/interventions`, `POST /interventions/{id}/assign`, `POST /interventions/{id}/start`, `PATCH /interventions/{id}/steps/{stepId}`, `POST /interventions/{id}/complete`, `POST /interventions/{id}/cancel` |
| `attachmentService.js` | `POST /incidents/{id}/attachments`, `GET /incidents/{id}/attachments`, `GET /attachments/{id}/download`, `DELETE /attachments/{id}` |
| `userService.js` | `GET /users`, `GET /users/agents`, `GET /users/{id}`, `POST /users`, `PUT /users/{id}`, `PATCH /users/{id}/status`, `DELETE /users/{id}` |
| `serviceService.js` | `GET /services`, `GET /services/{id}` |
| `categoryService.js` | `GET /categories`, `GET /categories/{id}` |
| `notificationService.js` | `GET /notifications`, `GET /notifications/unread-count`, `GET /notifications/summary`, `PATCH /notifications/{id}/read`, `PATCH /notifications/read-all`, `DELETE /notifications/{id}`, `POST /notifications` |

Certaines fonctions de ces services existent sans être utilisées par une page fonctionnelle, notamment l’inscription, la recherche par référence, la plupart des méthodes `userService` et la gestion complète des notifications.

## Couches du backend

| Couche | Localisation | Rôle |
|---|---|---|
| Configuration | `src/main/java/com/smartflow/config/` | Sécurité, CORS, OpenAPI, `RestTemplate`, initialisation des données. |
| Contrôleurs | `src/main/java/com/smartflow/controller/` | Endpoints REST, validation `@Valid`, annotations `@PreAuthorize`. |
| Services | `src/main/java/com/smartflow/service/` | Règles métier, transitions de statut, droits fins, appels Gemini. |
| Repositories | `src/main/java/com/smartflow/repository/` | Accès JPA à MySQL. |
| Entités | `src/main/java/com/smartflow/entity/` | Modèle persistant et relations JPA. |
| DTO | `src/main/java/com/smartflow/dto/` | Objets d’entrée/sortie et validation Bean Validation. |
| Sécurité | `src/main/java/com/smartflow/security/` | Génération/validation JWT, filtre, `UserDetailsService`, gestion 401/403. |
| Erreurs | `src/main/java/com/smartflow/exception/` | `GlobalExceptionHandler` et `ErrorResponseDTO`. |

Le backend utilise Spring Boot 3.3.2, Java 21, Spring Data JPA avec Hibernate en `ddl-auto: update`, Spring Security et Springdoc 2.6.0. Il n’utilise ni Flyway ni Liquibase.

## Entités et relations

| Entité | Relations principales |
|---|---|
| `User` | Plusieurs incidents déclarés, incidents affectés, analyses demandées, chartes créées/validées, interventions créées/affectées, notifications, pièces jointes. Rattaché à un `Service`. |
| `Service` | Plusieurs utilisateurs, incidents, statistiques. |
| `Category` | Plusieurs incidents. |
| `Incident` | Référence unique ; rattaché à `Category`, `Service`, utilisateur déclarant et utilisateur affecté ; possède `Attachment`, `IncidentHistory`, `AiAnalysis`, `Charter` et `Intervention`. |
| `IncidentHistory` | Rattaché à un incident et à l’utilisateur opérateur. |
| `AiAnalysis` | Rattachée à un incident et à l’utilisateur demandeur. Stocke les listes sous forme JSON. |
| `Charter` | Rattachée à un incident, à un créateur et à un validateur ; possède des `CharterStep` ordonnés. |
| `Intervention` | Rattachée à un incident, une charte, un agent affecté et un créateur ; possède des `InterventionStep`. |
| `InterventionStep` | Rattachée à une intervention et à une étape de charte. |
| `Attachment` | Rattachée à un incident et à l’utilisateur ayant effectué l’upload. |
| `Notification` | Rattachée à un destinataire et optionnellement à un incident, une intervention ou une charte. |

Enchaînement métier réel :

1. Un utilisateur crée un incident.
2. Un `MANAGER` ou `ADMIN` lance une analyse IA ; l’incident passe en `EN_ANALYSE` et une `AiAnalysis` est persistée.
3. Un `MANAGER` ou `ADMIN` génère un brouillon de charte à partir de la dernière analyse ou crée une charte manuellement.
4. La charte est soumise puis validée ou rejetée.
5. Une intervention est créée à partir d’une charte, affectée à un agent, démarrée puis terminée ou annulée.

Les statuts disponibles sont définis par les enums : `IncidentStatus`, `Priority`, `CharterStatus`, `InterventionStatus`, `StepStatus`, `NotificationType` et `Role`.

## Authentification

1. `POST /api/auth/login` reçoit `email` et `password`, authentifie via `AuthenticationManager` et retourne un JWT.
2. Le JWT contient le subject `email` et les claims `id`, `role`, `firstName`, `lastName`, `serviceId`, `serviceName`.
3. Le frontend stocke `token` et `user` dans `localStorage` et ajoute `Authorization: Bearer <token>` à chaque requête via `src/services/api.js`.
4. `JwtAuthenticationFilter` valide le token, charge l’utilisateur via `UserDetailsServiceImpl` et remplit le `SecurityContextHolder`.
5. `GET /api/auth/me` retourne l’utilisateur courant ; le frontend l’utilise pour restaurer la session.
6. Les sessions sont stateless. Le token est configuré pour 86 400 000 ms, soit 24 heures.

L’inscription API force le rôle `EMPLOYEE` : le champ `role` d’un `RegisterRequestDTO` est ignoré même s’il est fourni. Aucune page d’inscription n’est présente dans le frontend.

## Intégration IA

- Classe principale : `src/main/java/com/smartflow/service/GeminiService.java`.
- Appel : `POST https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={apiKey}`.
- Modèle configuré : `gemini-1.5-flash`.
- Configuration : `app.gemini.api-key` (issu de `GEMINI_API_KEY`) et `app.gemini.model`.
- Timeout : connexion 10 s, lecture 30 s, via `RestTemplateConfig`.
- Les prompts sont définis dans le code Java, pas dans un fichier externe.
- Les résultats sont analysés pour produire résumé, causes possibles, priorité suggérée, recommandations et informations manquantes.
- Les résultats sont persistés dans `AiAnalysis` ; une entrée `IncidentHistory` est ajoutée avec l’action `AI_ANALYSIS`.
- La génération de brouillon de charte utilise la dernière analyse disponible et crée une charte `BROUILLON`.

Mode local : si `GEMINI_API_KEY` est absente ou égale à la valeur sentinelle `mock-key`, `GeminiService` retourne des résultats déterministes générés dans le code. Aucune clé API réelle n’est fournie par cette documentation.

## Mécanismes de sécurité réellement présents

- Mot de passe haché avec BCrypt.
- API stateless avec JWT signé HMAC.
- `SecurityConfig` :
  - publics : `/api/auth/login`, `/api/auth/register`, `/api/health`, `/swagger-ui/**`, `/swagger-ui.html`, `/v3/api-docs/**`, `/api-docs/**`, `GET /api/services/**`, `GET /api/categories/**` ;
  - toutes les autres requêtes nécessitent une authentification.
- `@EnableMethodSecurity` et `@PreAuthorize` sur les contrôleurs pour les rôles.
- Contrôles complémentaires dans les services : périmètre service pour `MANAGER`, accès agent aux incidents affectés, propriétaire/déclarant pour les pièces jointes, validité des transitions.
- Réponses 401 et 403 au format JSON via `JwtAuthenticationEntryPoint` et `JwtAccessDeniedHandler`.
- Validation des corps de requête avec Jakarta Validation et retour d’erreurs structuré par `GlobalExceptionHandler`.
- CORS configuré pour `http://localhost:3000` et `http://localhost:5173`, avec `credentials: true`.

La documentation OpenAPI est disponible sur `http://localhost:8080/swagger-ui.html` et le document JSON sur `http://localhost:8080/api-docs`. Le schéma de sécurité global est `bearerAuth`.

## Configuration et variables d'environnement

### Frontend

| Variable | Fichier | Valeur par défaut / usage |
|---|---|---|
| `VITE_API_URL` | `.env`, `.env.example` | `http://localhost:8080/api` ; base URL Axios. |

`.env` est ignoré par Git. Le frontend écoute sur le port `5173` selon `vite.config.js`.

### Backend

Fichier : `src/main/resources/application.yml`.

| Propriété | Valeur ou source | Remarque |
|---|---|---|
| `server.port` | `8080` | Port HTTP local. |
| `spring.datasource.url` | `jdbc:mysql://localhost:3306/smartflow_db?useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=UTC&createDatabaseIfNotExist=true` | La base est créée si elle n’existe pas. |
| `spring.datasource.username` | `root` | Utilisateur MySQL local. |
| `spring.datasource.password` | Variable `DB_PASSWORD` avec valeur de repli locale | La valeur n’est pas reproduite dans cette documentation. |
| `spring.jpa.hibernate.ddl-auto` | `update` | Schéma mis à jour automatiquement. |
| `app.jwt.secret` | Valeur locale définie dans `application.yml` | Valeur sensible non reproduite ; à remplacer localement sans la committer pour tout nouvel environnement. |
| `app.jwt.expiration-ms` | `86400000` | Durée de validité du token. |
| `app.gemini.api-key` | Variable `GEMINI_API_KEY`, repli `mock-key` | Renseigner une clé locale pour activer les appels réels. |
| `app.gemini.model` | `gemini-1.5-flash` | Modèle utilisé. |
| `app.storage.upload-dir` | Variable `UPLOAD_DIR`, repli `uploads/attachments` | Dossier des pièces jointes. |
| `springdoc.api-docs.path` | `/api-docs` | Document OpenAPI JSON. |
| `springdoc.swagger-ui.path` | `/swagger-ui.html` | Interface Swagger. |
| `spring.servlet.multipart.max-file-size` | `10MB` | Taille maximale d’un fichier. |
| `spring.servlet.multipart.max-request-size` | `20MB` | Taille maximale d’une requête multipart. |

Aucune valeur secrète ne doit être ajoutée aux fichiers versionnés. Pour un nouvel environnement, renseigner les valeurs localement via les variables d’environnement prévues ou une configuration locale non commitée.

## Initialisation des données

`DataInitializer` est un `CommandLineRunner` idempotent exécuté à chaque démarrage. Il crée uniquement, si elles n’existent pas :

- 2 services : `Support Informatique & Réseaux`, `Maintenance & Moyens Généraux` ;
- 3 catégories : `Matériel & Équipements`, `Réseau & Connexion`, `Logiciels & Applications` ;
- 5 utilisateurs de démonstration : un `ADMIN`, un `MANAGER`, deux `AGENT` et un `EMPLOYEE`.

Aucun incident, charte ni intervention n’est créé automatiquement. Les scripts SQL présents dans `src/main/resources/db/` ne sont pas exécutés automatiquement par la configuration actuelle.

## Limites architecturales connues

- Les pages utilisateurs, notifications et paramètres sont des placeholders côté frontend.
- Le mode IA local est le comportement par défaut sans clé Gemini.
- Le JWT secret est une valeur locale sensible actuellement portée par `application.yml` ; aucune valeur réelle n’est documentée ici.
- Aucun pipeline CI n’est présent dans les deux dépôts.
