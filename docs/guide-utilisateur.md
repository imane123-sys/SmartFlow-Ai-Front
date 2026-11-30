# Guide utilisateur

Ce guide explique les actions réellement disponibles dans l’interface SmartFlow AI. Les écrans sont ouverts à l’adresse `http://localhost:5173` quand le frontend est lancé en local.

## Se connecter

1. Ouvrir `http://localhost:5173`.
2. Saisir l’adresse e-mail et le mot de passe fournis par l’administrateur.
3. Cliquer sur **Connexion**.
4. L’application ouvre le tableau de bord correspondant au rôle.

Il n’existe pas de page d’inscription dans l’interface. Les comptes sont créés par l’administrateur ou par les données d’initialisation du backend. Les mots de passe ne sont pas indiqués dans cette documentation.

Après la connexion, la session reste active grâce au token stocké dans le navigateur. Le bouton de déconnexion permet de terminer la session.

## Que peut faire chaque rôle ?

| Rôle | Actions principales dans l’interface |
|---|---|
| `EMPLOYEE` | Déclarer un incident, consulter ses incidents, ajouter ou consulter des pièces jointes. |
| `AGENT` | Consulter les incidents affectés, changer leur statut, exécuter les interventions affectées. |
| `MANAGER` | Lancer des analyses IA, gérer les chartes, créer et affecter des interventions, consulter les tableaux de bord de son service. |
| `ADMIN` | Mêmes actions que `MANAGER`, plus l’accès à l’ensemble des utilisateurs et des données. |

Si une action n’apparaît pas dans l’interface, cela signifie généralement que le rôle connecté n’a pas la permission correspondante.

## Consulter et gérer les incidents

### Déclarer un incident

1. Ouvrir le menu **Incidents**.
2. Cliquer sur **Créer un incident**.
3. Renseigner le titre, la description, le lieu, la priorité, la catégorie et le service.
4. Valider le formulaire.

Un incident reçoit une référence unique. Son statut initial est `NOUVEAU`.

### Rechercher et consulter

1. Ouvrir la liste des incidents.
2. Utiliser la recherche et les filtres de statut, priorité, service ou catégorie.
3. Cliquer sur un incident pour voir son détail, son historique et ses pièces jointes.

### Ajouter ou retirer une pièce jointe

Depuis le détail d’un incident, utiliser la zone de dépôt de fichier pour ajouter un document. La liste permet de télécharger ou de supprimer les fichiers autorisés. La taille maximale d’un fichier est de 10 Mo.

### Modifier, affecter ou changer le statut

- Un `EMPLOYEE` peut modifier son incident tant qu’il est encore au statut `NOUVEAU`.
- Un `MANAGER` ou un `ADMIN` peut modifier un incident et l’affecter à un agent.
- Un `AGENT` peut changer le statut des incidents qui lui sont affectés.
- Les changements de statut peuvent être accompagnés d’un commentaire et sont visibles dans l’historique.

## Lancer une analyse IA

Cette action est réservée aux rôles `MANAGER` et `ADMIN`.

1. Ouvrir le menu **Analyse IA**.
2. Sélectionner l’incident à analyser.
3. Lancer l’analyse.
4. Attendre l’enregistrement du résultat.

Le backend appelle Gemini si une clé API est configurée. Sinon, il utilise son mode local déterministe. Dans les deux cas, le résultat est conservé et associé à l’incident.

## Consulter les résultats d’une analyse

1. Depuis la page **Analyse IA**, ouvrir l’analyse souhaitée ou choisir un incident avec son historique d’analyses.
2. Lire :
   - le résumé ;
   - les causes possibles ;
   - la priorité suggérée et sa justification ;
   - les recommandations ;
   - les informations manquantes.
3. Si une priorité suggérée est proposée, l’interface permet de l’appliquer à l’incident.

Les analyses passées restent consultables : le lancement d’une nouvelle analyse n’efface pas les précédentes.

## Créer et gérer une charte d’intervention

Ces actions sont réservées aux rôles `MANAGER` et `ADMIN`.

### Créer une charte

1. Ouvrir le menu **Chartes**.
2. Choisir l’incident concerné.
3. Soit générer un brouillon à partir de la dernière analyse, soit créer une charte manuellement.
4. Renseigner le titre, l’objectif, les précautions de sécurité, les ressources nécessaires et les étapes.
5. Enregistrer la charte.

Une charte commence au statut `BROUILLON`. Chaque étape possède un ordre, un titre, une description et une durée estimée.

### Faire évoluer une charte

1. Ouvrir le détail de la charte.
2. Modifier le contenu si la charte est encore modifiable.
3. Soumettre la charte lorsqu’elle est prête.
4. La charte passe en `EN_ATTENTE_VALIDATION`.
5. Un `MANAGER` ou un `ADMIN` peut alors la valider ou la rejeter avec un motif.

Une charte validée peut servir de base à une intervention.

## Consulter et suivre une intervention

### Créer ou affecter

1. Ouvrir le menu **Interventions**.
2. Un `MANAGER` ou un `ADMIN` peut créer une intervention à partir d’une charte.
3. Choisir éventuellement une date de début prévue.
4. Affecter un agent technique.

L’intervention démarre au statut `PLANIFIEE`, puis passe à `AFFECTEE` après affectation.

### Suivre l’exécution

1. Ouvrir le détail de l’intervention.
2. Un `AGENT`, un `MANAGER` ou un `ADMIN` peut démarrer l’intervention.
3. Chaque étape peut être démarrée, terminée, bloquée avec motif ou débloquée.
4. L’agent peut saisir des notes et la durée réellement passée sur une étape.
5. Pour terminer, saisir un rapport d’intervention puis finaliser.
6. Un `MANAGER` ou un `ADMIN` peut annuler une intervention en indiquant un motif.

Le détail affiche l’incident d’origine, la charte utilisée, l’agent affecté, les dates et le statut des étapes.

## Notifications et profil

- Le bandeau supérieur affiche le nombre de notifications non lues récupéré depuis l’API.
- La page complète des notifications affiche actuellement un écran d’initialisation : la lecture et la gestion détaillées des notifications ne sont pas encore disponibles dans l’interface.
- La page **Profil** affiche les informations de l’utilisateur connecté et son rôle.
- Les pages **Utilisateurs** et **Paramètres** affichent également un écran d’initialisation. La création d’utilisateur est disponible côté API mais pas encore dans l’interface.

## Bon à savoir

- Les données saisies sont enregistrées dans MySQL ; aucun exemple fictif n’est généré par l’interface.
- Les actions de sécurité sont vérifiées par le backend, même lorsque l’interface masque certains boutons.
- Si l’API n’est pas accessible, vérifier que le backend est lancé et que `VITE_API_URL` pointe vers `http://localhost:8080/api`.
- Si aucune clé Gemini n’est configurée, les analyses et brouillons de charte utilisent le mode local déterministe du backend.
