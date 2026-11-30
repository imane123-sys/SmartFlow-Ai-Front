# Questions de soutenance

Ce document regroupe des questions probables du jury et des réponses courtes, cohérentes avec l’état réel du projet. Les réponses ne doivent pas surpromettre : SmartFlow AI est fonctionnel pour la démonstration, mais son audit identifie encore des risques à corriger avant une exposition en production.

## Règle de réponse

1. Répondre en une phrase claire, puis ajouter un exemple ou un fichier si nécessaire.
2. Distinguer ce qui est **implémenté**, ce qui est **simulé** et ce qui reste **à faire**.
3. Ne jamais présenter le frontend comme le mécanisme de sécurité principal.
4. Ne jamais affirmer que l’IA prend une décision métier seule.
5. Reconnaître les limites sans les minimiser.

## Conception et architecture

### 1. Quel problème résout SmartFlow AI ?

SmartFlow AI centralise le cycle de vie d’un incident technique : déclaration, analyse, préparation d’une charte, validation et suivi de l’intervention. L’objectif est d’éviter la dispersion entre un outil de tickets, des échanges informels et un suivi terrain séparé.

### 2. Pourquoi une architecture frontend/backend séparée ?

Le frontend React gère l’interface et l’expérience utilisateur ; le backend Spring Boot porte les règles métier, les permissions, la persistance et les appels à l’IA. Cette séparation permet de faire évoluer l’interface et l’API indépendamment, et surtout de ne pas placer les contrôles de sécurité dans le navigateur.

### 3. Quelles technologies sont utilisées ?

Frontend : React 18, Vite 6, React Router, Axios et lucide-react. Backend : Java 21, Spring Boot 3.3.2, Spring Security, Spring Data JPA, MySQL, JJWT et Springdoc. Il n’y a ni TypeScript, ni framework CSS, ni outil de test frontend installé.

### 4. Quel est le rôle de chaque couche backend ?

Les contrôleurs exposent l’API REST, les services portent les règles métier et les contrôles d’accès complémentaires, les repositories accèdent aux données, et les entités JPA représentent le modèle. Les réponses sont converties en DTO pour ne pas exposer directement les entités.

### 5. Comment fonctionne l’authentification ?

`POST /api/auth/login` vérifie l’e-mail et le mot de passe avec Spring Security. Les mots de passe sont hachés avec BCrypt. Le backend retourne un JWT signé contenant notamment l’identifiant, le rôle, le nom et le service. Le frontend l’envoie ensuite dans l’en-tête `Authorization: Bearer <token>`. La session est restaurée via `/api/auth/me`.

### 6. Le JWT est-il suffisant pour sécuriser l’application ?

Non. Le JWT identifie l’utilisateur, mais il faut aussi contrôler les rôles, le périmètre service, la propriété des ressources et l’état du compte. Le projet applique des contrôles dans `SecurityConfig`, les contrôleurs et les services. L’audit recommande toutefois de refuser les jetons d’un utilisateur désactivé et d’ajouter une révocation serveur.

## Fonctionnel et métier

### 7. Quelles sont les entités principales ?

`User`, `Service`, `Category`, `Incident`, `AiAnalysis`, `Charter`, `CharterStep`, `Intervention`, `InterventionStep`, `IncidentHistory` et `Notification`. Un incident peut avoir plusieurs analyses, chartes, interventions, pièces jointes et entrées d’historique.

### 8. Quels sont les rôles et leurs permissions ?

- `EMPLOYEE` : déclare et consulte ses incidents.
- `AGENT` : traite les incidents et interventions affectés.
- `MANAGER` : analyse, chartes, interventions et indicateurs de son service.
- `ADMIN` : accès global.

Le frontend masque certaines actions, mais le backend reste l’autorité. Le périmètre `MANAGER` est partiellement appliqué et doit être renforcé, comme le signale l’audit.

### 9. Quelles sont les transitions de statut d’un incident ?

Les transitions sont définies dans `IncidentService`. Par exemple, un incident `NOUVEAU` peut passer en analyse, être assigné, mis en attente ou rejeté. Un incident `RESOLU` ne peut ensuite être que `CLOTURE`. `CLOTURE` et `REJETE` sont des états terminaux.

Certaines actions proposées par le frontend ne sont pas acceptées par le backend, notamment `RESOLU → EN_COURS` et `REJETE → NOUVEAU`. C’est une limite connue à corriger.

### 10. Comment fonctionne l’analyse IA ?

Le manager ou l’administrateur lance `POST /api/incidents/{id}/analyze`. Le backend construit un prompt à partir des informations de l’incident, appelle Gemini si une clé est configurée, puis persiste le résultat : résumé, causes possibles, priorité suggérée, justification, recommandations et informations manquantes. Une entrée d’historique est ajoutée.

Sans clé, `mock-key` active un mode local déterministe. Le parcours et la persistance sont réels, mais il ne s’agit pas d’un appel à Google.

### 11. L’IA peut-elle déclencher une intervention toute seule ?

Non. L’IA produit une proposition. La charte doit être soumise puis validée par un manager ou un administrateur. L’intervention n’est créée qu’à partir d’une charte au statut `VALIDEE`. Le principe est : **l’IA propose, l’humain valide**.

### 12. Comment fonctionne une charte d’intervention ?

Une charte peut être générée depuis la dernière analyse ou créée manuellement. Elle commence en `BROUILLON`, peut être soumise en `EN_ATTENTE_VALIDATION`, puis validée ou refusée. Seuls les statuts `BROUILLON` et `REFUSEE` sont modifiables ou soumettables. Une charte validée sert de base à une intervention.

### 13. Comment fonctionne une intervention ?

Une intervention est créée depuis une charte validée, avec éventuellement un agent affecté. Elle passe par `PLANIFIEE`, `AFFECTEE`, `EN_COURS`, éventuellement `EN_ATTENTE`, puis `TERMINEE` ou `ANNULEE`. Les étapes peuvent être `A_FAIRE`, `EN_COURS`, `TERMINEE` ou `BLOQUEE`. Toutes les étapes doivent être terminées avant la clôture, et la clôture passe l’incident en `RESOLU`.

### 14. Comment la cohérence entre incident, charte et intervention est-elle maintenue ?

Les services métier utilisent des transactions Spring (`@Transactional`) et des contrôles de statut. Les actions importantes sont enregistrées dans `IncidentHistory` avec l’opérateur, l’ancienne valeur, la nouvelle valeur et un commentaire. Le parcours démontré produit ainsi un historique traçable de dix actions.

## IA et sécurité

### 15. Quels sont les risques liés à l’IA ?

Les risques principaux sont l’hallucination, le prompt injection, l’envoi de données sensibles au fournisseur, la dépendance à un service externe et la tentation de faire confiance automatiquement au résultat. Les contre-mesures présentes sont la validation humaine, la persistance du résultat et la séparation entre analyse et décision. Il reste à minimiser les données envoyées, durcir les prompts et protéger la clé API.

### 16. Que se passe-t-il si Gemini est indisponible ?

Sans clé configurée, le backend utilise le mode local déterministe. Avec une vraie clé, une indisponibilité de Gemini produit une erreur contrôlée ; l’utilisateur peut réessayer et, pour la charte, utiliser la création manuelle. Aucun résultat réel n’est inventé en cas d’échec de l’appel distant.

### 17. Quelles sont les principales limites de sécurité ?

L’audit relève notamment : des secrets encore versionnés, des comptes de démonstration fixes, l’absence de révocation immédiate des JWT, un périmètre manager insuffisant, des uploads à durcir, l’absence de limitation de débit et l’usage de `ddl-auto=update`. Ces points empêchent une validation en production dans l’état actuel.

### 18. Pourquoi ces risques n’ont-ils pas été corrigés ?

Les corrections backend n’ont pas été appliquées sans autorisation explicite. L’audit a d’abord documenté les risques et corrigé uniquement des points frontend ciblés : validation des pièces jointes, timeout HTTP, messages d’erreur et protection contre les réponses asynchrones obsolètes. Les risques critiques et élevés restent ouverts.

## Qualité, limites et suite

### 19. Quels tests existent ?

Le backend dispose de 241 tests automatisés, avec 0 échec lors de la dernière exécution. Le frontend est vérifié par `npm run build` et par un rendu headless de la page de connexion. Il n’y a ni test unitaire frontend, ni test E2E, ni pipeline CI.

### 20. Les tests prouvent-ils que toute l’application fonctionne ?

Non. Les tests backend couvrent principalement les services avec Mockito. Ils ne remplacent pas un test complet navigateur → API → base de données. Le parcours de démonstration a été vérifié par API, mais le clic-through complet dans le navigateur doit encore être répété manuellement.

### 21. L’application est-elle prête pour la production ?

Non. Elle est fonctionnelle pour une démonstration locale, mais l’audit identifie des risques critiques et élevés. Il faut au minimum externaliser les secrets, désactiver les comptes de démonstration en production, corriger la révocation JWT, renforcer le périmètre manager et durcir les uploads.

### 22. Que feriez-vous en priorité avec plus de temps ?

1. Corriger les risques P0 de l’audit : secrets, comptes de démonstration, révocation JWT et périmètre par service.
2. Ajouter des tests frontend et une CI.
3. Remplacer `ddl-auto=update` par des migrations versionnées.
4. Durcir l’intégration Gemini et les uploads.
5. Préparer un déploiement avec HTTPS, reverse proxy, sauvegardes et supervision.

## Questions pièges

### « Avez-vous entraîné votre propre modèle d’IA ? »

Non. Le projet utilise l’API Gemini si une clé est fournie, sinon un mode local déterministe pour la démonstration. Aucun modèle n’est entraîné par l’application.

### « Le frontend cache les boutons, donc l’application est sécurisée ? »

Non. Le masquage améliore l’expérience utilisateur, mais les contrôles réels sont dans le backend : `SecurityConfig`, annotations de rôle et vérifications métier. Un appel API direct doit être refusé même si le bouton est invisible.

### « Pourquoi l’incident est-il `RESOLU` et pas `CLOTURE` ? »

La clôture de l’intervention passe l’incident en `RESOLU`. La clôture administrative de l’incident est une étape ultérieure, distincte, et n’est pas nécessaire pour démontrer le parcours principal.

### « Les données de démonstration sont-elles de vraies données ? »

Non. Elles sont synthétiques et ont été créées dans la base locale via l’API avec les comptes de démonstration. Aucune donnée de production n’est utilisée.

### « Pourquoi les rôles ne suffisent-ils pas à protéger les données ? »

Un rôle indique une capacité générale, mais il faut aussi vérifier le périmètre : un manager doit être limité à son service, un agent à ses affectations, un employé à ses incidents. L’audit montre que ce périmètre doit encore être consolidé.

### « Pourquoi stocker le JWT dans `localStorage` ? »

C’est simple pour une démonstration, mais exposé en cas de XSS. Une évolution plus robuste serait un cookie `HttpOnly`, `Secure` et `SameSite`, avec une protection CSRF adaptée.

### « Le projet est-il terminé ? »

Le parcours principal est fonctionnel et démontrable. Le projet n’est pas terminé au sens production : les pages Utilisateurs, Notifications et Paramètres sont partielles, les tests frontend et la CI manquent, et les risques de sécurité de l’audit restent à traiter.

## Chiffres à retenir

| Indicateur | Valeur |
|---|---:|
| Rôles métier | 4 |
| Comptes de démonstration | 5 |
| Services initialisés | 2 |
| Catégories initialisées | 3 |
| Tests backend | 241 |
| Échecs backend | 0 |
| Modules frontend transformés | 1695 |
| Build frontend de référence | 5,62 s |
| Étapes de la charte de démonstration | 4 |
| Actions d’historique de l’incident de démonstration | 10 |
| Durée du JWT | 24 h |
| Taille maximale d’une pièce jointe | 10 Mo |
| Vulnérabilités npm modérées signalées | 2 |

## Fichiers à citer si le jury demande du concret

- `SmartFlow-Ai-Back/src/main/java/com/smartflow/config/DataInitializer.java` : comptes, services et catégories de démonstration.
- `SmartFlow-Ai-Back/src/main/java/com/smartflow/config/SecurityConfig.java` : routes publiques, authentification et règles de rôle.
- `SmartFlow-Ai-Back/src/main/java/com/smartflow/security/JwtAuthenticationFilter.java` : lecture et validation du JWT.
- `SmartFlow-Ai-Back/src/main/java/com/smartflow/service/AuthService.java` : connexion, inscription et utilisateur courant.
- `SmartFlow-Ai-Back/src/main/java/com/smartflow/service/IncidentService.java` : création, affectation et transitions d’incident.
- `SmartFlow-Ai-Back/src/main/java/com/smartflow/service/CharterService.java` : cycle de vie des chartes.
- `SmartFlow-Ai-Back/src/main/java/com/smartflow/service/InterventionService.java` : étapes, affectation, clôture et annulation.
- `SmartFlow-Ai-Back/src/main/java/com/smartflow/service/GeminiService.java` : appel Gemini, parsing et mode local.
- `SmartFlow-Ai-Front/src/services/api.js` : base URL, JWT, timeout et gestion des erreurs.
- `SmartFlow-Ai-Front/src/context/AuthContext.jsx` : session, rôles et déconnexion.
- `SmartFlow-Ai-Front/src/routes/AppRoutes.jsx` : routes protégées et restrictions d’accès.
- `docs/audit-securite-qualite.md` : constats, preuves et recommandations de sécurité.

## Formules courtes à retenir

- « L’IA propose, l’humain valide. »
- « Le frontend masque, le backend contrôle. »
- « Fonctionnel pour la démonstration, pas prêt pour la production. »
- « Les tests backend couvrent les services, pas le parcours navigateur complet. »
- « Le mode local est déterministe : ce n’est pas un appel réel à Gemini. »

## Réponses à éviter

- « L’application est totalement sécurisée. »
- « L’IA décide automatiquement de l’intervention. »
- « Les tests prouvent que tout fonctionne. »
- « Le frontend empêche les attaques. »
- « Le projet est prêt pour la production. »
- « Gemini est toujours utilisé pendant la démonstration. »
- « Les données préparées sont des données réelles. »
- « Le manager est parfaitement limité à son service. »
