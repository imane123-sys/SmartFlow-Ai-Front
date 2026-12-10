# Audit de sécurité et de qualité

**Date :** 30 novembre 2026  
**Périmètre :** frontend React/Vite et backend Spring Boot de SmartFlow AI.  
**Mode :** audit statique, tests existants, build et vérifications HTTP read-only.  
**Limites :** aucun test destructif, aucun test de charge, aucune correction backend sans autorisation explicite, aucun test d’intrusion dynamique approfondi.

## Synthèse

L’application est fonctionnelle et correctement testée côté backend, mais elle ne doit pas être exposée en production dans son état actuel.

| Gravité | Nombre | Statut |
|---|---:|---|
| Critique | 2 | Non corrigé |
| Élevé | 3 | Non corrigé |
| Moyen | 7 | Partiellement corrigé côté frontend, restes backend |
| Faible | 4 | À planifier |

Corrections frontend appliquées pendant cet audit :

- validation partagée des pièces jointes (extension et taille) ;
- attribut `accept` sur les champs fichier ;
- timeout HTTP global et réduction des messages d’erreur exposés ;
- protection contre les réponses asynchrones obsolètes sur la page d’analyse IA ;
- chargement des agents affectables pour les managers dans le détail d’un incident.

Décision : **aucun commit de clôture n’a été créé**, car des risques critiques et élevés restent ouverts côté backend et que les corrections backend nécessitent une autorisation explicite.

## Constats critiques

### C-01 — Secrets et configuration sensibles versionnés

**Fichier :** `SmartFlow-Ai-Back/src/main/resources/application.yml`

Le secret de signature JWT et les identifiants de connexion à la base de données sont présents dans un fichier suivi par Git. Le secret JWT est utilisé pour signer tous les jetons ; sa compromission permettrait de forger des jetons valides. Les identifiants MySQL exposent également la base si le dépôt ou une archive est diffusé.

**Recommandations :**

- retirer ces valeurs du dépôt et les fournir par variables d’environnement ou coffre-fort de secrets ;
- faire tourner immédiatement le secret JWT et le mot de passe MySQL ;
- ajouter un fichier d’exemple sans valeur réelle et vérifier l’historique Git ;
- documenter une procédure de rotation.

### C-02 — Comptes de démonstration créés avec des identifiants fixes

**Fichier :** `SmartFlow-Ai-Back/src/main/java/com/smartflow/config/DataInitializer.java`

`DataInitializer` s’exécute à chaque démarrage et crée des comptes `ADMIN`, `MANAGER`, `AGENT` et `EMPLOYEE` avec des mots de passe fixes lorsqu’ils n’existent pas. Ces comptes sont donc présents sur toute base neuve, y compris un environnement exposé.

**Recommandations :**

- réserver l’initialisation aux profils `dev` et `test` ;
- supprimer ou désactiver les comptes de démonstration en production ;
- imposer un changement de mot de passe à la première connexion ;
- documenter la suppression des comptes existants sur les bases déjà initialisées.

## Constats élevés

### H-01 — Jeton JWT encore valide après désactivation d’un utilisateur

**Fichiers :**

- `SmartFlow-Ai-Back/src/main/java/com/smartflow/security/JwtAuthenticationFilter.java`
- `SmartFlow-Ai-Back/src/main/java/com/smartflow/security/UserDetailsServiceImpl.java`

Le filtre valide la signature et l’expiration du JWT, recharge l’utilisateur, puis crée directement l’authentification Spring Security. L’état `active` de l’utilisateur n’est pas vérifié et aucun mécanisme de révocation ou de version de jeton n’existe. Un utilisateur désactivé peut donc continuer à utiliser un jeton déjà émis jusqu’à son expiration.

La durée configurée est de 24 heures. La déconnexion frontend ne supprime que le stockage local et ne révoque pas le jeton côté serveur.

**Recommandations :**

- refuser l’authentification si `active` est faux ;
- ajouter une révocation serveur (liste noire, `tokenVersion` ou sessions persistées) ;
- réduire la durée de vie et prévoir un renouvellement contrôlé ;
- invalider les jetons lors d’un changement de mot de passe ou de rôle.

### H-02 — Périmètre `MANAGER` non appliqué sur les incidents

**Fichiers :**

- `SmartFlow-Ai-Back/src/main/java/com/smartflow/service/IncidentService.java`
- `SmartFlow-Ai-Back/src/main/java/com/smartflow/service/AttachmentService.java`

`verifyViewAccess` autorise tous les managers à consulter n’importe quel incident. La recherche ne filtre pas les managers par service. L’assignation et la modification ne vérifient pas non plus que l’incident ou l’agent appartient au service du manager. Un manager sans service peut même accéder à tous les incidents dans `AttachmentService`.

**Recommandations :**

- centraliser une règle unique de périmètre par service ;
- refuser explicitement les managers sans service ou définir un rôle global distinct ;
- appliquer le contrôle à la lecture, la modification, l’assignation, les pièces jointes, les chartes et l’IA ;
- ajouter des tests d’accès croisé entre deux services.

### H-03 — Durcissement des pièces jointes insuffisant

**Fichier :** `SmartFlow-Ai-Back/src/main/java/com/smartflow/service/AttachmentService.java`

Le backend contrôle la taille, l’extension et le chemin de stockage, mais fait confiance au nom et au type MIME déclarés par le client. Aucun contrôle du contenu réel, aucune analyse antivirus et aucun quota par utilisateur ou par incident ne sont présents. Le chemin physique de stockage est aussi renvoyé dans les DTO.

**Recommandations :**

- vérifier la signature réelle du fichier et normaliser le type MIME ;
- analyser les fichiers avec un antivirus ou un service de scan ;
- ne pas exposer `storagePath` dans les réponses API ;
- servir les téléchargements avec `Content-Disposition: attachment` et des en-têtes de sécurité adaptés ;
- ajouter des quotas et une limitation de débit sur l’upload.

## Constats moyens

### M-01 — Endpoints d’authentification sans limitation d’abus

`/api/auth/register` est public et crée automatiquement un compte `EMPLOYEE`. Aucun rate limiting, captcha, vérification d’email ou limitation de tentatives de connexion n’est visible. Cela permet le spam de comptes et les attaques par force brute sur les mots de passe.

**Recommandation :** limiter le débit, journaliser les échecs, verrouiller temporairement les comptes et désactiver l’inscription publique si elle n’est pas nécessaire.

### M-02 — Clé Gemini dans l’URL et prompt non isolé

**Fichier :** `SmartFlow-Ai-Back/src/main/java/com/smartflow/service/GeminiService.java`

La clé API est ajoutée dans la query string de l’URL Gemini. Elle peut apparaître dans des journaux, proxys ou traces réseau. Les descriptions d’incidents sont injectées dans le prompt sans séparation stricte des instructions, ce qui expose à la prompt injection.

**Recommandations :** utiliser l’en-tête d’authentification prévu par l’API, limiter la journalisation, encadrer les données utilisateur et valider strictement la structure de la réponse IA.

### M-03 — Incohérence des transitions de statut frontend/backend

Le frontend propose `RESOLU → EN_COURS` et `REJETE → NOUVEAU`, alors que la table `ALLOWED_TRANSITIONS` du backend les refuse. L’utilisateur peut donc déclencher une action visible dans l’interface qui échouera côté serveur.

**Recommandation :** aligner l’interface sur les règles backend ou faire évoluer explicitement le workflow avec des tests dédiés.

### M-04 — Diagnostic des erreurs backend insuffisant

`GlobalExceptionHandler` renvoie un message générique pour les erreurs 500 mais ne journalise pas l’exception d’origine. Les incidents techniques sont difficiles à diagnostiquer sans logs applicatifs.

**Recommandation :** journaliser l’exception avec un identifiant de corrélation, sans exposer la pile ni les détails sensibles au client.

### M-05 — Migration de schéma automatique en runtime

`spring.jpa.hibernate.ddl-auto=update` est actif. Le schéma peut être modifié automatiquement au démarrage, sans migration versionnée ni contrôle de rollback.

**Recommandation :** utiliser `validate` en production et des migrations explicites (Flyway ou Liquibase).

### M-06 — Jeton stocké dans `localStorage`

**Fichier :** `SmartFlow-Ai-Front/src/context/AuthContext.jsx`

Le jeton est conservé dans `localStorage`. Aucun sink XSS direct n’a été détecté dans le code frontend, mais une faille XSS ou une dépendance compromise permettrait de lire le jeton. La déconnexion est uniquement locale.

**Recommandation :** étudier un cookie `HttpOnly`/`Secure`/`SameSite` avec protection CSRF, ou au minimum réduire la durée de vie et ajouter une révocation serveur.

### M-07 — Dépendances frontend avec avis modérés

`npm audit --omit=dev` signale 2 vulnérabilités modérées dans `react-router` et `react-router-dom` installés en `6.30.6`. Le correctif proposé impose une montée majeure vers `7.18.7`, donc une rupture de compatibilité.

**Recommandation :** planifier la migration React Router avec tests de navigation, plutôt que d’appliquer `npm audit fix --force` sans vérification.

## Constats faibles

### L-01 — Minuteurs non nettoyés

Le frontend contient 19 appels `setTimeout` pour effacer des messages de succès. Les minuteurs ne sont pas nettoyés au démontage des composants.

**Recommandation :** conserver les identifiants et les annuler dans les fonctions de nettoyage des effets.

### L-02 — Absence de tests frontend et de CI

Le frontend ne dispose pas de script de test ni de pipeline CI. Le build est vérifié, mais les parcours critiques ne sont pas couverts automatiquement.

**Recommandation :** ajouter des tests de composants et des tests de parcours (connexion, création d’incident, upload, analyse IA) dans une CI.

### L-03 — Configuration de développement par défaut

Le serveur Vite de développement est accessible sur le réseau local avec la configuration par défaut, et aucun favicon n’est fourni. Ces points ne sont pas critiques mais doivent être maîtrisés avant une démonstration ou un déploiement.

### L-04 — Hypothèses DTO et mappings dupliqués

Certaines pages frontend supposent des champs DTO non explicitement documentés, et les mappings d’incidents/pièces jointes sont dupliqués entre services backend. Cela augmente le risque d’incohérence lors des évolutions.

**Recommandation :** centraliser les mappings et documenter les contrats réellement utilisés.

## Corrections appliquées

| Fichier | Correction |
|---|---|
| `src/utils/attachmentValidation.js` | Nouvelle validation partagée : extensions autorisées, taille maximale de 10 Mo, liste `accept`. |
| `src/pages/incidents/CreateIncidentPage.jsx` | Utilisation de la validation partagée et ajout de l’attribut `accept`. |
| `src/pages/incidents/IncidentDetailsPage.jsx` | Validation avant upload, réinitialisation du champ en cas d’erreur, ajout de `accept`, chargement des agents affectables pour les managers. |
| `src/services/api.js` | Timeout global de 45 s, extraction limitée des messages d’erreur, message générique pour les erreurs 403 et 5xx. |
| `src/pages/ai-analysis/AIAnalysisPage.jsx` | Ignorance des réponses obsolètes lors d’un changement rapide d’incident et remise à zéro correcte de l’état de chargement. |

Aucun fichier backend n’a été modifié pendant cet audit.

## Vérifications exécutées

| Vérification | Résultat |
|---|---|
| `npm run build` | Succès, 1695 modules transformés, build en 6,33 s |
| `npm audit --omit=dev` | 2 vulnérabilités modérées, correctif majeur disponible |
| `.\mvnw.cmd test` | 241 tests, 0 échec, `BUILD SUCCESS` |
| `.\mvnw.cmd -DskipTests package` | `BUILD SUCCESS` |
| Smoke backend frais sur le port 18080 | `/api/incidents` sans jeton : 401 |
| Smoke backend frais sur le port 18080 | Connexion invalide : 401 |
| Smoke backend frais sur le port 18080 | Connexion employé : 200 |
| Smoke backend frais sur le port 18080 | `GET /api/users` avec jeton employé : 403 |
| Smoke backend frais sur le port 18080 | `GET /api/auth/me` avec jeton employé : 200 |
| `git diff --check` | Aucune erreur d’espace ; avertissements CRLF uniquement |

## Recommandations priorisées

### P0 — Avant toute exposition

1. Faire tourner le secret JWT et les identifiants MySQL, puis les sortir du dépôt.
2. Supprimer ou désactiver les comptes de démonstration en production.
3. Refuser les jetons des utilisateurs désactivés et ajouter une révocation.
4. Appliquer le périmètre par service aux managers et aux agents.

### P1 — Durcissement

1. Renforcer les uploads : type réel, scan antivirus, quotas, téléchargement forcé.
2. Ajouter une limitation de débit sur la connexion et l’inscription.
3. Déplacer la clé Gemini dans un en-tête et durcir les prompts.
4. Remplacer `ddl-auto=update` par des migrations versionnées.
5. Journaliser les erreurs 500 avec un identifiant de corrélation.

### P2 — Qualité et maintenabilité

1. Aligner les transitions de statut frontend/backend.
2. Ajouter des tests frontend et une CI.
3. Nettoyer les minuteurs et réduire les duplications de mapping.
4. Planifier la migration React Router et vérifier les avis de sécurité.

## Conclusion

Le frontend a été légèrement durci sans modification backend. Les vérifications de build, de tests backend et de smoke HTTP passent. En revanche, les secrets versionnés, les comptes de démonstration, l’absence de révocation JWT et le périmètre insuffisant des managers empêchent une validation de sécurité en production. Un commit de clôture devra attendre la correction de ces points ou une décision explicite de les accepter comme risques connus.
