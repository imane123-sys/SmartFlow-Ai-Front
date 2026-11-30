# API REST

Cette documentation décrit les endpoints réellement exposés par le backend SmartFlow AI. Les URLs sont données avec le préfixe complet `/api`. Le frontend utilise par défaut `http://localhost:8080/api` comme base URL.

## Accès et convention

- Swagger UI : `http://localhost:8080/swagger-ui.html`
- Document OpenAPI JSON : `http://localhost:8080/api-docs`
- Schéma de sécurité global : `bearerAuth` (HTTP Bearer JWT).
- En-tête requis pour les endpoints protégés : `Authorization: Bearer <token>`.
- Les corps JSON sont validés avec Jakarta Validation.

Rôles utilisés dans les tableaux :

| Notation | Signification |
|---|---|
| `PUBLIC` | Aucun token requis. |
| `AUTH` | Tout utilisateur authentifié. |
| `EMPLOYEE`, `AGENT`, `MANAGER`, `ADMIN` | Rôle exact requis. |
| `A\|B` | L’un des rôles indiqués est accepté. |

Les codes d’erreur sont résumés dans la colonne `Codes` sous la forme `succès · erreurs`. Les erreurs courantes sont :

| Code | Signification |
|---|---|
| `400` | Données invalides, règle métier refusée, identifiant inconnu selon le service, erreur Gemini. |
| `401` | Token absent, invalide ou expiré ; identifiants incorrects. |
| `403` | Rôle ou périmètre insuffisant. |
| `404` | Ressource introuvable. |
| `500` | Erreur interne non prévue. |

Le corps d’erreur est un `ErrorResponseDTO` : `timestamp`, `status`, `error`, `message`, `path`, `details`. Certains contrôles métier lèvent `BusinessException` et sont donc retournés en `400`, tandis que les contrôles utilisant `AccessDeniedException` sont retournés en `403`.

## Principaux corps de requête

`*` = obligatoire, `?` = optionnel.

| DTO | Champs |
|---|---|
| `LoginRequestDTO` | `email*`, `password*` |
| `RegisterRequestDTO` | `firstName*`, `lastName*`, `email*`, `password*`, `serviceId?` ; `role` est ignoré |
| `IncidentCreateRequestDTO` / `IncidentUpdateRequestDTO` | `title*`, `description*`, `location?`, `priority?`, `categoryId*`, `serviceId*` |
| `IncidentStatusUpdateDTO` | `status*`, `comment?` |
| `IncidentAssignDTO` | `agentId*`, `comment?` |
| `CharterCreateRequestDTO` / `CharterUpdateRequestDTO` | `title*`, `objective*`, `safetyPrecautions?`, `requiredResources?`, `steps*` (`stepOrder*`, `title*`, `description*`, `estimatedDurationMinutes?`) |
| `CharterRejectRequestDTO` | `rejectionReason*` |
| `InterventionCreateRequestDTO` | `charterId*`, `assignedAgentId?`, `scheduledStartDate?` |
| `InterventionAssignRequestDTO` | `agentId*` |
| `InterventionStepUpdateRequestDTO` | `status*`, `blockReason?`, `agentNotes?`, `actualDurationMinutes?` |
| `InterventionCompleteRequestDTO` | `report*` (10 à 3000 caractères) |
| `InterventionCancelRequestDTO` | `cancellationReason*` (5 à 1000 caractères) |
| `UserRequestDTO` | `firstName*`, `lastName*`, `email*`, `password?`, `role*`, `serviceId?`, `active?` |
| `CategoryRequestDTO` / `ServiceRequestDTO` | `name*`, `description?`, `active?` |
| `NotificationCreateRequestDTO` | `recipientId*`, `title*`, `message*`, `type*`, `incidentId?`, `interventionId?`, `charterId?` |

Les réponses `AuthResponseDTO` contiennent `token`, `type`, `id`, `firstName`, `lastName`, `email`, `role`, `serviceId`, `serviceName`.

## Authentification

| Méthode | URL | Objectif | Paramètres / corps | Réponse | Rôles | Codes |
|---|---|---|---|---|---|---|
| `POST` | `/api/auth/login` | Se connecter et obtenir un JWT | `LoginRequestDTO` | `AuthResponseDTO` | `PUBLIC` | `200 · 400/401/500` |
| `POST` | `/api/auth/register` | Créer un compte ; le rôle est forcé à `EMPLOYEE` | `RegisterRequestDTO` | `AuthResponseDTO` | `PUBLIC` | `201 · 400/500` |
| `GET` | `/api/auth/me` | Récupérer l’utilisateur courant | — | `UserResponseDTO` | `AUTH` | `200 · 401/404/500` |

## Incidents

| Méthode | URL | Objectif | Paramètres / corps | Réponse | Rôles | Codes |
|---|---|---|---|---|---|---|
| `POST` | `/api/incidents` | Créer un incident | `IncidentCreateRequestDTO`, `Authentication` | `IncidentResponseDTO` | `AUTH` | `201 · 400/401/403/500` |
| `GET` | `/api/incidents` | Liste paginée et filtrée | `status?`, `priority?`, `serviceId?`, `categoryId?`, `search?`, `page?`, `size?`, `sort?` ; tri par défaut `createdAt DESC` | `Page<IncidentResponseDTO>` | `AUTH` | `200 · 400/401/403/500` |
| `GET` | `/api/incidents/{id}` | Détail d’un incident | `id` | `IncidentResponseDTO` | `AUTH` | `200 · 401/403/404/500` |
| `GET` | `/api/incidents/reference/{reference}` | Détail par référence | `reference` | `IncidentResponseDTO` | `AUTH` | `200 · 401/403/404/500` |
| `PUT` | `/api/incidents/{id}` | Modifier un incident | `id`, `IncidentUpdateRequestDTO` | `IncidentResponseDTO` | `EMPLOYEE\|MANAGER\|ADMIN` | `200 · 400/401/403/404/500` |
| `PATCH` | `/api/incidents/{id}/status` | Changer le statut avec commentaire | `id`, `IncidentStatusUpdateDTO` | `IncidentResponseDTO` | `AGENT\|MANAGER\|ADMIN` | `200 · 400/401/403/404/500` |
| `PATCH` | `/api/incidents/{id}/assign` | Affecter un agent | `id`, `IncidentAssignDTO` | `IncidentResponseDTO` | `ADMIN\|MANAGER` | `200 · 400/401/403/404/500` |
| `GET` | `/api/incidents/{id}/history` | Historique des actions | `id` | `List<IncidentHistoryResponseDTO>` | `AUTH` | `200 · 401/403/404/500` |

L’accès effectif aux incidents est filtré dans le service : un `AGENT` est limité aux incidents qui lui sont affectés ; les managers sont limités à leur service pour certaines opérations.

## Analyses IA

| Méthode | URL | Objectif | Paramètres / corps | Réponse | Rôles | Codes |
|---|---|---|---|---|---|---|
| `POST` | `/api/incidents/{id}/analyze` | Lancer une analyse Gemini sur un incident | `id`, `Authentication` ; aucun corps | `AiAnalysisResponseDTO` | `MANAGER\|ADMIN` | `200 · 400/401/403/404/500` |
| `GET` | `/api/incidents/{id}/analyses` | Historique des analyses d’un incident | `id` | `List<AiAnalysisResponseDTO>` | `AUTH` | `200 · 401/403/404/500` |
| `GET` | `/api/analyses/{id}` | Détail d’une analyse | `id` | `AiAnalysisResponseDTO` | `AUTH` | `200 · 401/403/404/500` |

Une `AiAnalysisResponseDTO` contient `id`, `incidentId`, `incidentReference`, `requestedById`, `requestedByName`, `summary`, `possibleCauses`, `suggestedPriority`, `priorityReason`, `recommendations`, `missingInfo`, `createdAt`.

## Chartes d’intervention

| Méthode | URL | Objectif | Paramètres / corps | Réponse | Rôles | Codes |
|---|---|---|---|---|---|---|
| `POST` | `/api/incidents/{incidentId}/charter-draft` | Générer un brouillon à partir de la dernière analyse | `incidentId` ; aucun corps | `CharterResponseDTO` | `MANAGER\|ADMIN` | `201 · 400/401/403/404/500` |
| `POST` | `/api/incidents/{incidentId}/charters` | Créer une charte manuellement | `incidentId`, `CharterCreateRequestDTO` | `CharterResponseDTO` | `MANAGER\|ADMIN` | `201 · 400/401/403/404/500` |
| `GET` | `/api/charters/{id}` | Détail d’une charte | `id` | `CharterResponseDTO` | `AUTH` | `200 · 401/403/404/500` |
| `GET` | `/api/incidents/{incidentId}/charters` | Chartes d’un incident | `incidentId` | `List<CharterResponseDTO>` | `AUTH` | `200 · 401/403/404/500` |
| `PUT` | `/api/charters/{id}` | Modifier une charte `BROUILLON` ou `REFUSEE` | `id`, `CharterUpdateRequestDTO` | `CharterResponseDTO` | `MANAGER\|ADMIN` | `200 · 400/401/403/404/500` |
| `POST` | `/api/charters/{id}/submit` | Soumettre une charte pour validation | `id` ; aucun corps | `CharterResponseDTO` | `MANAGER\|ADMIN` | `200 · 400/401/403/404/500` |
| `POST` | `/api/charters/{id}/validate` | Valider une charte soumise | `id` ; aucun corps | `CharterResponseDTO` | `MANAGER\|ADMIN` | `200 · 400/401/403/404/500` |
| `POST` | `/api/charters/{id}/reject` | Rejeter une charte soumise | `id`, `CharterRejectRequestDTO` | `CharterResponseDTO` | `MANAGER\|ADMIN` | `200 · 400/401/403/404/500` |

`CharterResponseDTO` contient notamment `id`, `incidentId`, `incidentReference`, `title`, `objective`, `safetyPrecautions`, `requiredResources`, `versionNumber`, `status`, `rejectionReason`, `createdById`, `createdByName`, `validatedById`, `validatedByName`, `validatedAt`, `createdAt`, `updatedAt`, `steps`.

## Interventions

| Méthode | URL | Objectif | Paramètres / corps | Réponse | Rôles | Codes |
|---|---|---|---|---|---|---|
| `POST` | `/api/interventions` | Créer une intervention planifiée | `InterventionCreateRequestDTO` | `InterventionResponseDTO` | `MANAGER\|ADMIN` | `201 · 400/401/403/404/500` |
| `GET` | `/api/interventions/{id}` | Détail d’une intervention | `id` | `InterventionResponseDTO` | `AUTH` | `200 · 401/403/404/500` |
| `GET` | `/api/incidents/{incidentId}/interventions` | Interventions d’un incident | `incidentId` | `List<InterventionResponseDTO>` | `AUTH` | `200 · 401/403/404/500` |
| `GET` | `/api/interventions` | Liste paginée et filtrée | `status?`, `assignedAgentId?`, `incidentId?`, `search?`, `page?`, `size?`, `sort?` ; tri par défaut `createdAt DESC` | `Page<InterventionResponseDTO>` | `AUTH` | `200 · 400/401/403/500` |
| `POST` | `/api/interventions/{id}/assign` | Affecter un agent | `id`, `InterventionAssignRequestDTO` | `InterventionResponseDTO` | `MANAGER\|ADMIN` | `200 · 400/401/403/404/500` |
| `POST` | `/api/interventions/{id}/start` | Démarrer une intervention affectée | `id` ; aucun corps | `InterventionResponseDTO` | `AGENT\|MANAGER\|ADMIN` | `200 · 400/401/403/404/500` |
| `PATCH` | `/api/interventions/{id}/steps/{stepId}` | Mettre à jour une étape | `id`, `stepId`, `InterventionStepUpdateRequestDTO` | `InterventionResponseDTO` | `AGENT\|MANAGER\|ADMIN` | `200 · 400/401/403/404/500` |
| `POST` | `/api/interventions/{id}/complete` | Terminer avec un rapport | `id`, `InterventionCompleteRequestDTO` | `InterventionResponseDTO` | `AGENT\|MANAGER\|ADMIN` | `200 · 400/401/403/404/500` |
| `POST` | `/api/interventions/{id}/cancel` | Annuler avec un motif | `id`, `InterventionCancelRequestDTO` | `InterventionResponseDTO` | `MANAGER\|ADMIN` | `200 · 400/401/403/404/500` |

## Pièces jointes

| Méthode | URL | Objectif | Paramètres / corps | Réponse | Rôles | Codes |
|---|---|---|---|---|---|---|
| `POST` | `/api/incidents/{incidentId}/attachments` | Uploader un fichier | `incidentId`, `file` (multipart/form-data) | `AttachmentResponseDTO` | `AUTH` | `201 · 400/401/403/404/500` |
| `GET` | `/api/incidents/{incidentId}/attachments` | Liste des pièces jointes d’un incident | `incidentId` | `List<AttachmentResponseDTO>` | `AUTH` | `200 · 401/403/404/500` |
| `GET` | `/api/attachments/{id}` | Métadonnées d’une pièce jointe | `id` | `AttachmentResponseDTO` | `AUTH` | `200 · 401/403/404/500` |
| `GET` | `/api/attachments/{id}/download` | Télécharger le fichier | `id` | `Resource` avec `Content-Disposition: attachment` | `AUTH` | `200 · 401/403/404/500` |
| `DELETE` | `/api/attachments/{id}` | Supprimer une pièce jointe | `id` | `void` | `AUTH` | `204 · 401/403/404/500` |

La taille maximale d’un fichier est `10MB` et celle d’une requête multipart est `20MB`. Le service applique des contrôles complémentaires de propriétaire, déclarant, manager ou admin.

## Utilisateurs

| Méthode | URL | Objectif | Paramètres / corps | Réponse | Rôles | Codes |
|---|---|---|---|---|---|---|
| `GET` | `/api/users/agents` | Agents affectables, filtrés par service pour un manager | `Authentication` | `List<UserResponseDTO>` | `MANAGER\|ADMIN` | `200 · 401/403/500` |
| `GET` | `/api/users` | Liste des utilisateurs | `role?`, `serviceId?`, `active?` | `List<UserResponseDTO>` | `ADMIN` | `200 · 401/403/500` |
| `GET` | `/api/users/{id}` | Détail d’un utilisateur | `id` | `UserResponseDTO` | `ADMIN` | `200 · 401/403/404/500` |
| `POST` | `/api/users` | Créer un utilisateur | `UserRequestDTO` | `UserResponseDTO` | `ADMIN` | `201 · 400/401/403/500` |
| `PUT` | `/api/users/{id}` | Modifier un utilisateur | `id`, `UserRequestDTO` | `UserResponseDTO` | `ADMIN` | `200 · 400/401/403/404/500` |
| `PATCH` | `/api/users/{id}/status` | Activer/désactiver un utilisateur | `id` | `UserResponseDTO` | `ADMIN` | `200 · 401/403/404/500` |
| `DELETE` | `/api/users/{id}` | Supprimer un utilisateur | `id` | `void` | `ADMIN` | `204 · 401/403/404/500` |

## Services et catégories

| Méthode | URL | Objectif | Paramètres / corps | Réponse | Rôles | Codes |
|---|---|---|---|---|---|---|
| `GET` | `/api/services` | Liste des services | `activeOnly?` | `List<ServiceResponseDTO>` | `PUBLIC` | `200 · 500` |
| `GET` | `/api/services/{id}` | Détail d’un service | `id` | `ServiceResponseDTO` | `PUBLIC` | `200 · 404/500` |
| `POST` | `/api/services` | Créer un service | `ServiceRequestDTO` | `ServiceResponseDTO` | `ADMIN` | `201 · 400/401/403/500` |
| `PUT` | `/api/services/{id}` | Modifier un service | `id`, `ServiceRequestDTO` | `ServiceResponseDTO` | `ADMIN` | `200 · 400/401/403/404/500` |
| `PATCH` | `/api/services/{id}/status` | Activer/désactiver un service | `id` | `ServiceResponseDTO` | `ADMIN` | `200 · 401/403/404/500` |
| `GET` | `/api/categories` | Liste des catégories | `activeOnly?` | `List<CategoryResponseDTO>` | `PUBLIC` | `200 · 500` |
| `GET` | `/api/categories/{id}` | Détail d’une catégorie | `id` | `CategoryResponseDTO` | `PUBLIC` | `200 · 404/500` |
| `POST` | `/api/categories` | Créer une catégorie | `CategoryRequestDTO` | `CategoryResponseDTO` | `ADMIN` | `201 · 400/401/403/500` |
| `PUT` | `/api/categories/{id}` | Modifier une catégorie | `id`, `CategoryRequestDTO` | `CategoryResponseDTO` | `ADMIN` | `200 · 400/401/403/404/500` |
| `PATCH` | `/api/categories/{id}/status` | Activer/désactiver une catégorie | `id` | `CategoryResponseDTO` | `ADMIN` | `200 · 401/403/404/500` |

## Tableaux de bord

Tous les endpoints de ce module ont une annotation de classe `@PreAuthorize("hasAnyRole('MANAGER','ADMIN')")` et acceptent `startDate?`, `endDate?` au format ISO et `serviceId?`, sauf indication contraire.

| Méthode | URL | Objectif | Réponse | Rôles | Codes |
|---|---|---|---|---|---|
| `GET` | `/api/dashboard/summary` | Indicateurs globaux | `DashboardSummaryDTO` | `MANAGER\|ADMIN` | `200 · 400/401/403/500` |
| `GET` | `/api/dashboard/incidents-by-status` | Répartition par statut | `List<StatusDistributionDTO>` | `MANAGER\|ADMIN` | `200 · 400/401/403/500` |
| `GET` | `/api/dashboard/incidents-by-priority` | Répartition par priorité | `List<PriorityDistributionDTO>` | `MANAGER\|ADMIN` | `200 · 400/401/403/500` |
| `GET` | `/api/dashboard/incidents-by-category` | Répartition par catégorie | `List<CategoryDistributionDTO>` | `MANAGER\|ADMIN` | `200 · 400/401/403/500` |
| `GET` | `/api/dashboard/incidents-by-service` | Répartition par service ; pas de paramètre `serviceId` | `List<ServiceDistributionDTO>` | `MANAGER\|ADMIN` | `200 · 400/401/403/500` |
| `GET` | `/api/dashboard/interventions` | Métriques des interventions | `InterventionMetricsDTO` | `MANAGER\|ADMIN` | `200 · 400/401/403/500` |

## Notifications

| Méthode | URL | Objectif | Paramètres / corps | Réponse | Rôles | Codes |
|---|---|---|---|---|---|---|
| `GET` | `/api/notifications` | Liste paginée | `unreadOnly?`, `page?`, `size?`, `sort?` ; tri par défaut `createdAt DESC` | `Page<NotificationResponseDTO>` | `AUTH` | `200 · 400/401/403/500` |
| `GET` | `/api/notifications/unread-count` | Nombre de notifications non lues | — | `Map<String,Long>` avec clé `unreadCount` | `AUTH` | `200 · 401/403/500` |
| `GET` | `/api/notifications/summary` | Résumé des notifications | — | `NotificationSummaryDTO` | `AUTH` | `200 · 401/403/500` |
| `PATCH` | `/api/notifications/{id}/read` | Marquer comme lue | `id` | `NotificationResponseDTO` | `AUTH` | `200 · 401/403/404/500` |
| `PATCH` | `/api/notifications/read-all` | Tout marquer comme lu | — | `Map<String,Integer>` avec clé `updatedCount` | `AUTH` | `200 · 401/403/500` |
| `DELETE` | `/api/notifications/{id}` | Supprimer une notification | `id` | `void` | `AUTH` | `204 · 401/403/404/500` |
| `POST` | `/api/notifications` | Créer une alerte manuelle | `NotificationCreateRequestDTO` | `NotificationResponseDTO` | `ADMIN` | `201 · 400/401/403/500` |

## Santé du service

| Méthode | URL | Objectif | Réponse | Rôles | Codes |
|---|---|---|---|---|---|
| `GET` | `/api/health` | Vérifier que le backend répond | `Map<String,Object>` avec `status`, `app`, `timestamp` | `PUBLIC` | `200 · 500` |

## Limites de cette documentation

- Le frontend n’utilise pas encore tous les endpoints listés ci-dessus : l’inscription, la plupart des opérations utilisateurs et la gestion complète des notifications n’ont pas d’écran fonctionnel.
- Les paramètres exacts de tri sont ceux déclarés dans les contrôleurs ; `sort` suit la syntaxe Spring Data `propriété,ASC|DESC`.
- Aucun endpoint supplémentaire n’a été ajouté pour cette documentation.
