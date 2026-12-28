require("dotenv").config();
const express = require("express");
const { google } = require("googleapis");
const path = require("node:path");
require("dotenv").config({ path: path.join(__dirname, ".env") });
const crypto = require("node:crypto");

const app = express();
app.use(express.json());

// Autoriser les requêtes provenant du front-end (CORS)
app.use((req, res, next) => {
  res.header("Access-Control-Allow-Origin", "*");
  res.header("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
  res.header("Access-Control-Allow-Headers", "Content-Type, Authorization");
  if (req.method === "OPTIONS") return res.sendStatus(200);
  next();
});

// Authentification Google Sheets avec credentials.json
const auth = new google.auth.GoogleAuth({
  keyFile: path.join(__dirname, "credentials.json"),
  scopes: ["https://www." + "googleapis.com" + "/auth/spreadsheets"],
});

const sheets = google.sheets({ version: "v4", auth });
const SPREADSHEET_ID = process.env.SPREADSHEET_ID;

// Route de test pour vérifier la connexion au serveur
app.get("/health", (req, res) => {
  res.json({ ok: true, message: "Serveur Défi Sportif opérationnel !" });
});

/* Route de test pour lire l'onglet activites du Google Sheet
app.get("/api/test-sheets", async (req, res) => {
  try {
    const response = await sheets.spreadsheets.values.get({
      spreadsheetId: SPREADSHEET_ID,
      range: "'activites'!A1:F10",
    });
    res.json({ rows: response.data.values || [] });
  } catch (error) {
    console.error("Erreur Google Sheets :", error.message);
    res.status(500).json({ error: error.message });
  }
});*/

// 1. Redirection vers la vraie page d'autorisation Discord
app.get("/api/connexion", (req, res) => {
  const params = new URLSearchParams({
    client_id: process.env.DISCORD_CLIENT_ID,
    redirect_uri: process.env.DISCORD_REDIRECT_URI,
    response_type: "code",
    scope: "identify",
  });

  const url = `https://discord.com/oauth2/authorize?` + params.toString()

  console.log(url.toString());
  res.redirect(url);
});

// 2. Retour de Discord : échange du code et affichage direct en JSON (pour test sans front)
app.get("/api/auth/callback", async (req, res) => {
  const code = req.query.code;
  if (!code) return res.status(400).json({ error: "Code Discord manquant." });

  try {
    // Échange du code contre un access_token Discord
    const tokenRes = await fetch("https://discord.com/api/oauth2/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id: process.env.DISCORD_CLIENT_ID,
        client_secret: process.env.DISCORD_CLIENT_SECRET,
        grant_type: "authorization_code",
        code: String(code),
        redirect_uri: process.env.DISCORD_REDIRECT_URI,
      }),
    });
    const tokenData = await tokenRes.json();

    if (!tokenData.access_token) {
      return res.status(400).json({ error: "Erreur token Discord", details: tokenData });
    }

    // Récupération du profil Discord
    const userRes = await fetch("https://discord.com" + "/api/users/@me", {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
    });
    const discordUser = await userRes.json();
    if (!discordUser.id) {
      return res.status(400).json({ error: "Profil Discord introuvable." });
    }

    // Ajoute l'utilisateur à sa première connexion
    const { data } = await sheets.spreadsheets.values.get({
      spreadsheetId: SPREADSHEET_ID,
      range: "'utilisateurs'!A2:A",
    });

    const dejaInscrit = (data.values || []).flat().includes(discordUser.id);

    if (!dejaInscrit) {
      await sheets.spreadsheets.values.append({
        spreadsheetId: SPREADSHEET_ID,
        range: "'utilisateurs'!A:E",
        valueInputOption: "RAW",
        requestBody: {
          values: [[discordUser.id, discordUser.username, "participant", "", ""]],
        },
      });
    }



    // Création du token de session (valide 24h)
    const sessionToken = crypto.randomUUID();
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();

    // Enregistrement dans l'onglet 'sessions'
    await sheets.spreadsheets.values.append({
      spreadsheetId: SPREADSHEET_ID,
      range: "'sessions'!A:C",
      valueInputOption: "USER_ENTERED",
      requestBody: {
        values: [[sessionToken, discordUser.id, expiresAt]],
      },
    });

    // Sans front : affichage direct en JSON
    if (!process.env.FRONTEND_URL) {
      return res.json({
        message: "Connexion réussie ! Token enregistré dans Google Sheets.",
        token: sessionToken,
        expires_at: expiresAt,
        utilisateur: {
          id: discordUser.id,
          username: discordUser.username,
        },
      });
    }

    // Avec front : redirection vers React
    res.redirect(`${process.env.FRONTEND_URL}/?token=${sessionToken}`);
  } catch (error) {
    console.error("Erreur OAuth2 Discord :", error);
    res.status(500).json({
      error: "Échec de l'authentification Discord.",
      details: error.message,
      cause: error.cause ? String(error.cause) : null,
    });
  }
});

// 3. Fiche détaillée d'un participant
app.get("/api/participants/:discord_id", async (req, res) => {
  try {
    const targetId = req.params.discord_id;

    const [usersRes, activitiesRes] = await Promise.all([
      sheets.spreadsheets.values.get({
        spreadsheetId: SPREADSHEET_ID,
        range: "'utilisateurs'!A2:E",
      }),
      sheets.spreadsheets.values.get({
        spreadsheetId: SPREADSHEET_ID,
        range: "'activites'!A2:G",
      }),
    ]);

    const userRow = (usersRes.data.values || []).find((row) => row[0] === targetId);
    const userActivities = (activitiesRes.data.values || [])
      .filter((row) => row[1] === targetId)
      .map(([id, , sport, duree, jour, points]) => ({
        id_activite: id,
        type_sport: sport,
        duree_minutes: Number(duree) || 0,
        jour,
        points_gagnes: Number(points) || 0,
      }));

    const totalPoints = userActivities.reduce((sum, act) => sum + act.points_gagnes, 0);

    res.json({
      discord_id: targetId,
      username: userRow ? userRow[1] : "Inconnu",
      date_dern_maj: (activitiesRes.data.values || [])
        .filter((r) => r[1] === targetId)
        .map((r) => r[6]).filter(Boolean).sort().at(-1) || null,
      total_points: totalPoints,
      activites: userActivities,
    });
  } catch (error) {
    console.error("Erreur fiche participant :", error);
    res.status(500).json({ error: "Impossible de charger la fiche du participant." });
  }
});

// 4. Classement global ou filtré par sport
app.get("/api/classement", async (req, res) => {
  try {
    const sportFilter =
      typeof req.query.sport === "string"
        ? req.query.sport.trim().toLowerCase()
        : "";

    const [usersResponse, activitiesResponse] = await Promise.all([
      sheets.spreadsheets.values.get({
        spreadsheetId: SPREADSHEET_ID,
        range: "'utilisateurs'!A2:E",
      }),
      sheets.spreadsheets.values.get({
        spreadsheetId: SPREADSHEET_ID,
        range: "'activites'!A2:G",
      }),
    ]);

    const usersRows = usersResponse.data.values || [];
    const config = await lire("'Config'!A2:B");
    const mois = config.find(([cle]) => cle === "mois_actif")?.[1];
    const activitiesRows = (activitiesResponse.data.values || [])
      .filter((r) => !mois || String(r[4] || "").startsWith(mois));
    const scores = new Map();

    for (const [discordId, username] of usersRows) {
      if (!discordId) continue;

      scores.set(discordId, {
        discord_id: discordId,
        username: username || "Anonyme",
        total_points: 0,
        date_dern_maj: null,
      });
    }

    for (const [, discordId, sport, , , points, updatedAt] of activitiesRows) {
      if (!discordId) continue;

      const normalizedSport = String(sport || "").trim().toLowerCase();
      if (sportFilter && normalizedSport !== sportFilter) continue;

      const numericPoints = points === "" || points === undefined ? 0 : Number(points);
      if (!Number.isFinite(numericPoints)) {
        throw new Error("Une activité contient une valeur de points invalide.");
      }

      let participant = scores.get(discordId);
      if (!participant) {
        participant = {
          discord_id: discordId,
          username: "Inconnu",
          total_points: 0,
          date_dern_maj: null,
        };
        scores.set(discordId, participant);
      }

      participant.total_points += numericPoints;
      if (updatedAt && (!participant.date_dern_maj || updatedAt > participant.date_dern_maj)) {
        participant.date_dern_maj = updatedAt;
      }
    }

    const classement = [...scores.values()].sort(
      (a, b) => b.total_points - a.total_points
    );

    res.json({ classement });
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    console.error("Erreur lors du calcul du classement :", error);
    res.status(500).json({
      error: "Impossible de calculer le classement.",
      details: detail,
    });
  }
});


async function verifToken(req, res, next) {
  const token = req.headers.authorization?.replace("Bearer ", "").trim();
  if (!token) {
    return res.status(401).json({ error: "Token manquant" });
  }

  try {
    const { data } = await sheets.spreadsheets.values.get({
      spreadsheetId: SPREADSHEET_ID,
      range: "'sessions'!A:C",
    });

    const lignes = data.values || [];
    const index = lignes.findIndex(([t]) => t === token);
    const [, discordId, expiration] = lignes[index] || [];

    if (!discordId || !(new Date(expiration) > new Date())) {
      return res.status(401).json({ error: "Session invalide ou expirée." });
    }

    req.discordId = discordId;
    req.ligneSession = index + 1;
    next();

  } catch (error) {
    console.error("Erreur vérification token :", error.message);
    res.status(500).json({ error: "Impossible de vérifier la session." });
  }
}


// Qui est connecté ? Renvoie l'identifiant, le pseudo et le rôle
app.get("/api/moi", verifToken, async (req, res) => {
  try {
    // Colonnes A à C de "utilisateurs" : discord_id, username, role
    const utilisateurs = await lire("'utilisateurs'!A2:C");
    const ligne = utilisateurs.find(([id]) => id === req.discordId) || [];

    res.json({
      discord_id: req.discordId,
      username: ligne[1] || "Inconnu",
      role: ligne[2] || "participant",
    });
  } catch (error) {
    console.error("Erreur /api/moi :", error.message);
    res.status(500).json({ error: "Impossible de charger l'utilisateur." });
  }
});


// Déconnexion : la session expire immédiatement
app.post("/api/deconnexion", verifToken, async (req, res) => {
  try {
    await sheets.spreadsheets.values.update({
      spreadsheetId: SPREADSHEET_ID,
      range: `'sessions'!C${req.ligneSession}`,
      valueInputOption: "RAW",
      requestBody: { values: [[new Date().toISOString()]] },
    });
    res.json({ ok: true });
  } catch (error) {
    console.error("Erreur déconnexion :", error.message);
    res.status(500).json({ error: "Déconnexion impossible." });
  }
});



// ===== Activités =====
async function lire(range) {
  const { data } = await sheets.spreadsheets.values.get({ spreadsheetId: SPREADSHEET_ID, range });
  return data.values || [];
}

const nombre = (v) => Number(String(v).replace(",", "."));

// Vérifie la saisie et calcule les points (plafond par sport et par jour)
async function preparerActivite(body, discordId, idExclu) {
  const { sport, duree, jour } = body || {};
  const minutes = Number(duree);
  if (typeof sport !== "string" || !Number.isInteger(minutes) || minutes < 1 || minutes > 1440
    || !/^\d{4}-\d{2}-\d{2}$/.test(jour)) {
    return { erreur: "Sport, durée ou jour invalide." };
  }

  const [bareme, activites] = await Promise.all([lire("'Bareme'!A2:C"), lire("'activites'!A2:G")]);
  const regle = bareme.find(([s]) => s && s.trim().toLowerCase() === sport.trim().toLowerCase());
  if (!regle) return { erreur: "Sport absent du barème." };

  const dejaGagnes = activites
    .filter((r) => r[0] !== idExclu && r[1] === discordId && r[2] === regle[0] && r[4] === jour)
    .reduce((total, r) => total + (Number(r[5]) || 0), 0);
  const points = Math.max(0, Math.min(Math.round(minutes * nombre(regle[1])), nombre(regle[2]) - dejaGagnes));
  const maj = new Date().toISOString().slice(0, 19).replace("T", " ");

  return { valeurs: [regle[0], minutes, jour, points, maj], activites };
}





// Déclarer une activité (pour soi uniquement)
app.post("/api/activites", verifToken, async (req, res) => {
  try {
    const { erreur, valeurs, activites } = await preparerActivite(req.body, req.discordId);
    if (erreur) return res.status(400).json({ error: erreur });

    const id = Math.max(0, ...activites.map((r) => Number(r[0]) || 0)) + 1;
    await sheets.spreadsheets.values.append({
      spreadsheetId: SPREADSHEET_ID,
      range: "'activites'!A:G",
      valueInputOption: "RAW",
      requestBody: { values: [[id, req.discordId, ...valeurs]] },
    });
    res.status(201).json({ id, points: valeurs[3] });
  } catch (error) {
    console.error("Erreur ajout activité :", error.message);
    res.status(500).json({ error: "Ajout impossible." });
  }
});

// Corriger une de ses activités
app.put("/api/activites/:id", verifToken, async (req, res) => {
  try {
    const { erreur, valeurs, activites } = await preparerActivite(req.body, req.discordId, req.params.id);
    if (erreur) return res.status(400).json({ error: erreur });

    const index = activites.findIndex((r) => r[0] === req.params.id);
    if (index === -1) return res.status(404).json({ error: "Activité introuvable." });
    if (activites[index][1] !== req.discordId) {
      return res.status(403).json({ error: "Ce n'est pas ton activité." });
    }

    await sheets.spreadsheets.values.update({
      spreadsheetId: SPREADSHEET_ID,
      range: `'activites'!C${index + 2}:G${index + 2}`,
      valueInputOption: "RAW",
      requestBody: { values: [valeurs] },
    });
    res.json({ points: valeurs[3] });
  } catch (error) {
    console.error("Erreur correction activité :", error.message);
    res.status(500).json({ error: "Correction impossible." });
  }
});










// ===== Administration =====
async function verifAdmin(req, res, next) {
  try {
    const users = await lire("'utilisateurs'!A2:C");
    const moi = users.find((r) => r[0] === req.discordId);
    if (moi?.[2] !== "admin") return res.status(403).json({ error: "Réservé à l'administrateur." });
    next();
  } catch (error) {
    res.status(500).json({ error: "Vérification du rôle impossible." });
  }
}

const admin = express.Router();
app.use("/api/admin", verifToken, verifAdmin, admin);

const ecrire = (data) => sheets.spreadsheets.values.batchUpdate({
  spreadsheetId: SPREADSHEET_ID,
  requestBody: { valueInputOption: "RAW", data },
});

// Modifier l'activité de n'importe qui
admin.put("/activites/:id", async (req, res) => {
  const activites = await lire("'activites'!A2:G");
  const index = activites.findIndex((r) => r[0] === req.params.id);
  if (index === -1) return res.status(404).json({ error: "Activité introuvable." });

  const { erreur, valeurs } = await preparerActivite(req.body, activites[index][1], req.params.id);
  if (erreur) return res.status(400).json({ error: erreur });

  await ecrire([{ range: `'activites'!C${index + 2}:G${index + 2}`, values: [valeurs] }]);
  res.json({ points: valeurs[3] });
});

// Liste des utilisateurs avec leur rôle (pour l'onglet Participants)
admin.get("/utilisateurs", async (req, res) => {
  try {
    const lignes = await lire("'utilisateurs'!A2:C"); // discord_id, username, role
    const utilisateurs = lignes
      .filter(([discordId]) => discordId) // on ignore les lignes vides
      .map(([discord_id, username, role]) => ({
        discord_id,
        username: username || "Anonyme",
        role: role || "participant",
      }));
    res.json({ utilisateurs });
  } catch (error) {
    console.error("Erreur lecture utilisateurs :", error.message);
    res.status(500).json({ error: "Impossible de lire les utilisateurs." });
  }
});
//Liste des discord_id qui ont au moins une session encore valide=============================
admin.get("/sessions", async (req, res) => {
  try {
    const maintenant = new Date();
    const lignes = await lire("'sessions'!A2:C"); // token, discord_id, expires_at

    const connectes = lignes
      .filter(([, discordId, expiration]) => discordId && new Date(expiration) > maintenant)
      .map(([, discordId]) => discordId);

    // new Set(...) enlève les doublons (une personne peut avoir plusieurs sessions)
    res.json({ connectes: [...new Set(connectes)] });
  } catch (error) {
    console.error("Erreur lecture sessions :", error.message);
    res.status(500).json({ error: "Impossible de lire les sessions." });
  }
});

// Déconnecter un utilisateur
admin.post("/deconnecter/:discordId", async (req, res) => {
  const maintenant = new Date().toISOString();
  const data = (await lire("'sessions'!A:C"))
    .map((r, i) => ({ id: r[1], range: `'sessions'!C${i + 1}` }))
    .filter((s) => s.id === req.params.discordId)
    .map((s) => ({ range: s.range, values: [[maintenant]] }));
  if (data.length) await ecrire(data);
  res.json({ sessions_fermees: data.length });
});
// Lire le barème actuel (pour l'afficher dans l'administration)
admin.get("/bareme", async (req, res) => {
  try {
    const lignes = await lire("'Bareme'!A2:C");
    const bareme = lignes
      .filter(([sport]) => sport) // on ignore les lignes vides
      .map(([sport, points_par_minute, plafond_quotidien]) => ({
        sport,
        points_par_minute: nombre(points_par_minute) || 0,
        plafond_quotidien: nombre(plafond_quotidien) || 0,
      }));
    res.json({ bareme });
  } catch (error) {
    console.error("Erreur lecture barème :", error.message);
    res.status(500).json({ error: "Impossible de lire le barème." });
  }
});
// Définir le barème d'un sport
admin.put("/bareme", async (req, res) => {
  const { sport, points_par_minute, plafond_quotidien } = req.body || {};
  if (typeof sport !== "string" || !sport.trim() || !(points_par_minute >= 0) || !(plafond_quotidien >= 0)) {
    return res.status(400).json({ error: "Barème invalide." });
  }
  const index = (await lire("'Bareme'!A2:C"))
    .findIndex(([s]) => s?.trim().toLowerCase() === sport.trim().toLowerCase());
  const values = [[sport.trim(), Number(points_par_minute), Number(plafond_quotidien)]];

  if (index === -1) {
    await sheets.spreadsheets.values.append({
      spreadsheetId: SPREADSHEET_ID, range: "'Bareme'!A:C",
      valueInputOption: "RAW", requestBody: { values },
    });
  } else {
    await ecrire([{ range: `'Bareme'!A${index + 2}:C${index + 2}`, values }]);
  }
  res.json({ ok: true });
});

// Remettre à zéro le classement du mois
admin.post("/remise-a-zero", async (req, res) => {
  const mois = (await lire("'Config'!A2:B")).find(([c]) => c === "mois_actif")?.[1];
  if (!mois) return res.status(400).json({ error: "mois_actif manquant." });

  const data = (await lire("'activites'!A2:G"))
    .map((r, i) => ({ jour: String(r[4] || ""), range: `'activites'!F${i + 2}` }))
    .filter((a) => a.jour.startsWith(mois))
    .map((a) => ({ range: a.range, values: [[0]] }));
  if (data.length) await ecrire(data);
  res.json({ activites_remises_a_zero: data.length });
});



// Démarrage du serveur TOUJOURS à la fin du fichier
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Serveur démarré sur http://localhost:${PORT}`);
});

if (process.env.TRIGRAMME && process.env.DISCORD_BOT_TOKEN) require("./src/discord-bot");