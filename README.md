Projet AAW – Sujet 8 : Défi sportif de la promo
Groupe : ________ · Trigramme : ___ (préfixe de toutes vos commandes) · Pile : NodeJS + React · Données : un spreadsheet propre au groupe

1. Contexte
La promo lance un défi sportif sur le mois. Chacun déclare ses activités et gagne des points. Votre application suit les activités et tient le classement. Elle a deux points d'entrée : le site web et un bot Discord.

2. Ressource gérée
Chaque utilisateur gère ses activités : type de sport, durée, jour et points gagnés.

3. Exigences

3.1 Site non connecté
Page d'accueil avec menu et présentation du défi.
Lien de connexion et lien vers le classement dans le menu.
Classement des participants, filtrable par type de sport.
Fiche d'un participant : ses activités, son total et la date de dernière mise à jour.

3.2 Connexion
Authentification via l'API Discord (OAuth2). Aucun mot de passe local.

3.3 Site connecté
Un lien « Modifier » apparaît dans le menu.
L'utilisateur déclare et corrige uniquement ses propres activités.

3.4 Bot Discord
Commande de consultation : les points d'un participant et le classement.
Commande de mise à jour : déclarer une activité.
Toutes les commandes sont préfixées par votre trigramme (exemple : /abc-points).
Le bot est ajouté au serveur Discord de test du module.
Le README liste toutes les commandes avec leurs paramètres.

3.5 Sécurité
Un token de session stocké en base de données, avec une date d'expiration.
Un token expiré est refusé par le site comme par le bot.

3.6 Administration
Un rôle administrateur, géré dans vos données.
L'administrateur modifie les activités de n'importe quel participant.
L'administrateur déconnecte un utilisateur (invalidation de son token).
Action propre au sujet : définir le barème de points par sport et remettre à zéro le classement du mois.

4. Éléments remis en cours
Le projet ne peut être ni démarré ni validé sans les éléments ci-dessous. Ils ne sont pas diffusés par écrit : venez les chercher en séance.

Élément                                                              	Remis le
Spreadsheet de départ : structure des colonnes et activités d'exemple	________
Identifiants du serveur Discord de test et de l'application bot	________
Règle métier du sujet : barème de points et plafond quotidien	________
Scénarios de démonstration à jouer lors de la soutenance	________

5. Jalons
Jalon	Contenu attendu	Date
J1	Schéma de données et maquettes du site	________
J2	Connexion Discord et classement	________
J3	Bot Discord fonctionnel	________
J4	Backoffice administrateur	________
Soutenance	Démonstration et questions individuelles	________

6. Livrables et évaluation
Dépôt Git avec un historique de commits régulier et lisible, auquel chaque membre contribue.

README : installation, configuration, liste des commandes du bot.
Soutenance individuelle : démonstration en direct, puis modification de code demandée en séance sur votre propre projet.


## Installation

1. `cd backend && npm install`
2. Copier `.env.example` en `.env` et remplir les valeurs (`PORT=5000`).
3. Placer la clé du compte de service Google dans `backend/credentials.json` (ne jamais la publier).
4. Partager le spreadsheet en Éditeur avec l'adresse `client_email` de cette clé.
5. Lancer l'API : `node index.js`
6. Dans un second terminal : `cd frontend && npm install && npm run dev`

## Spreadsheet (schéma de données)

| Onglet | Colonnes |
|---|---|
| utilisateurs | discord_id, username, role (participant ou admin), session_token, token_expires_at (ces deux dernières non utilisées) |
| sessions | token, discord_id, expires_at |
| activites | id, discord_id, sport, duration_min, date, points, updated_at |
| Bareme | sport, points_par_minute, plafond_quotidien |
| Config | cle, valeur (mois_actif au format AAAA-MM) |

Le plafond s'applique par participant, par sport et par jour.


## Bot Discord

Dans `backend/.env` : `DISCORD_BOT_TOKEN`, `DISCORD_GUILD_ID` et `TRIGRAMME`.
Le bot démarre avec `node index.js`. Il doit être ajouté au serveur avec les scopes `bot` et `applications.commands`.

| Commande | Paramètres | Effet |
|---|---|---|
| `/abc-classement` | `sport` (facultatif) | Affiche les 10 premiers |
| `/abc-points` | `participant` (obligatoire) | Points du mois d'un participant |
| `/abc-declarer` | `sport`, `duree` en minutes, `date` AAAA-MM-JJ (facultative) | Déclare une activité. Il faut une session valide (connexion sur le site) |



## Barème des points

Barème défini par le groupe, faute de barème fourni. Les valeurs restent modifiables par un administrateur.

| sport | points_par_minute | plafond_quotidien |
| :--- | :--- | :--- |
| course | 1 | 60 |
| velo | 0,5 | 60 |
| natation | 1,5 | 60 |
| musculation | 0,8 | 50 |
| football | 0,8 | 60 |
| basketball | 0,8 | 60 |
| randonnee | 0,5 | 80 |
| yoga | 0,5 | 40 |
