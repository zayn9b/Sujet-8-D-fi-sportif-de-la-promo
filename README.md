# Défi sportif de la promo (Projet AAW, Sujet 8)
 
La promo déclare ses activités sportives, gagne des points et suit le classement du mois, via un site web et un bot Discord.
 
**Pile :** Node.js (Express) · React (Vite, Tailwind) · discord.js · Google Sheets
 
## En ligne
 
- Site : https://sujet-8-d-fi-sportif-de-la-promo-1.onrender.com
- API (état du serveur) : https://defi-sportif-api.onrender.com/health
 
L'offre gratuite de Render met le serveur en veille après 15 min : le premier chargement peut prendre environ 1 minute.
Chrome peut afficher une alerte « Site dangereux » à la connexion. Le site a fonctionné avec un autre navigateur.
 
## Équipe
 
| Membre | Partie |
|---|---|
| Zayneb | Bot Discord et sécurité |
| Wiame | Front React |
| Melissa | Données et administration |
 
## Fonctionnalités
 
- **Sans connexion :** accueil, classement filtrable par sport, fiche d'un participant.
- **Connecté (Discord OAuth2, sans mot de passe) :** déclarer et corriger ses propres activités.
- **Sécurité :** token de session stocké dans le spreadsheet, valable 24 h, refusé après expiration par le site et le bot.
- **Administration :** modifier toute activité, déconnecter un utilisateur, définir le barème, remettre à zéro le classement du mois.
 
## Installation locale
 
Prérequis : Node.js 22.22 ou plus, un spreadsheet Google, une application Discord avec un bot.
 
```bash
git clone https://github.com/zayn9b/Sujet-8-D-fi-sportif-de-la-promo.git
cd Sujet-8-D-fi-sportif-de-la-promo
```
 
1. Backend : `cd backend && npm install`, puis copier `.env.example` en `.env`.
2. Placer la clé du compte de service Google dans `backend/credentials.json`.
3. Partager le spreadsheet en Éditeur avec l'adresse `client_email` de cette clé.
4. Dans le Developer Portal Discord (OAuth2), ajouter la redirection `http://localhost:5000/api/auth/callback`.
5. Lancer l'API et le bot : `node index.js`
6. Dans un second terminal : `cd frontend && npm install && npm run dev`, puis ouvrir http://localhost:5173
 
Ne jamais publier `.env` ni `credentials.json`.
 
## Configuration
 
| Variable (`backend/.env`) | Rôle |
|---|---|
| `PORT` | Port de l'API (5000) |
| `SPREADSHEET_ID` | Identifiant du spreadsheet |
| `DISCORD_CLIENT_ID`, `DISCORD_CLIENT_SECRET` | Application Discord |
| `DISCORD_REDIRECT_URI` | Adresse de retour OAuth2 |
| `FRONTEND_URL` | Adresse du site, sans `/` final |
| `DISCORD_BOT_TOKEN`, `DISCORD_GUILD_ID` | Bot et serveur Discord |
| `TRIGRAMME` | Préfixe des commandes du bot |
 
Frontend (`frontend/.env`) : `VITE_API_URL`, adresse de l'API (par défaut `http://localhost:5000`).
 
## Bot Discord
 
Le bot démarre avec l'API si `TRIGRAMME` et `DISCORD_BOT_TOKEN` sont renseignés. L'inviter avec les scopes `bot` et `applications.commands`.
 
| Commande | Paramètres | Effet |
|---|---|---|
| `/abc-classement` | `sport` (facultatif) | Affiche les 10 premiers |
| `/abc-points` | `participant` (obligatoire) | Points du mois d'un participant |
| `/abc-declarer` | `sport`, `duree` en minutes, `date` AAAA-MM-JJ (facultative) | Déclare une activité (connexion préalable sur le site requise) |
 
## Administration
 
Toute nouvelle connexion crée un compte `participant`. Pour nommer un administrateur, écrire `admin` dans la colonne `role` de l'onglet `utilisateurs`, puis rafraîchir la page.
 
Le mois classé est défini par `mois_actif` dans l'onglet `Config` : **le mettre à jour à chaque nouveau mois**.
 
La remise à zéro met à 0 les points de toutes les activités du mois actif. Elle est définitive.
 
## Données (spreadsheet)
 
| Onglet | Colonnes |
|---|---|
| utilisateurs | discord_id, username, role, session_token, token_expires_at (les deux dernières non utilisées) |
| sessions | token, discord_id, expires_at |
| activites | id, discord_id, sport, duration_min, date, points, updated_at |
| Bareme | sport, points_par_minute, plafond_quotidien |
| Config | cle, valeur (`mois_actif` au format AAAA-MM) |
 
## Barème
 
Défini par le groupe, faute de barème fourni. Modifiable par un administrateur.
Le plafond s'applique par participant, par sport et par jour.
 
| Sport | Points par minute | Plafond quotidien |
|---|---|---|
| course, velo, natation, musculation, football, basketball, randonnee | 1 | 120 |
| yoga | 1 | 60 |
 
## Déploiement (Render)
 
- **Web Service** (dossier `backend`) : `npm install` puis `node index.js`. `credentials.json` est ajouté en Secret File et les variables ci-dessus dans Environment.
- **Static Site** (dossier `frontend`) : `npm install && npm run build`, dossier publié `dist`, variable `VITE_API_URL`, règle de réécriture `/*` vers `/index.html`.
- Ajouter `https://defi-sportif-api.onrender.com/api/auth/callback` aux redirections Discord.
 
## Guide de test pour le professeur
 
Aucune installation nécessaire. Comptez quelques minutes, avec un compte Discord.
 
### 1. Accès
 
- Ouvrir le site : https://sujet-8-d-fi-sportif-de-la-promo-1.onrender.com
- Attendre environ 1 minute au premier chargement si le serveur est en veille.
- Utiliser de préférence un autre navigateur que Chrome, qui peut afficher une alerte « Site dangereux » à la connexion. Edge c'est parfait !
- Rejoindre notre serveur Discord (invitation envoyée)
 
### 2. Sans connexion
 
1. Consulter l'accueil.
2. Ouvrir **Classement** et filtrer par sport.
3. Cliquer sur un participant pour voir ses activités, son total et la dernière mise à jour.
 
### 3. Connecté
 
1. Cliquer sur **Se connecter avec Discord**, puis autoriser.
2. Ouvrir **Modifier** et déclarer une activité, par exemple 20 min de yoga à la date du jour.
3. Corriger cette activité.
4. Vérifier les points dans **Classement**.
 
### 4. Bot Discord
 
Sur le serveur de test, après s'être connecté au site :
 
1. `/abc-classement` : le classement doit être le même que sur le site.
2. `/abc-points` : choisir un participant.
3. `/abc-declarer` : par exemple `sport` = course, `duree` = 30. La réponse n'est visible que par vous.
 
### 5. Administration
 
1. Après votre première connexion, prévenez-nous : nous vous donnerons le rôle `admin`.
2. Rafraîchir la page, puis ouvrir **Administration**.
3. Onglet **Participants** : voir qui est connecté, déconnecter un utilisateur.
4. Onglet **Activités** : corriger l'activité d'un autre participant.
5. Onglet **Barème** : modifier les points d'un sport.
6. Onglet **Remise à zéro** : à tester en dernier, car l'action est définitive.
 
### 6. Session expirée ou fermée
 
Dans **Participants**, déconnecter votre propre compte, puis essayer `/abc-declarer` : le bot refuse et demande de se reconnecter sur le site.
 