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

// Route de test pour lire l'onglet activites du Google Sheet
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
});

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
          values: [[discordUser.id, discordUser.username, 0, new Date().toISOString(), "USER"]],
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
        range: "'activites'!A2:F",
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
      date_dern_maj: userRow ? userRow[3] || null : null,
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
        range: "'activites'!A2:F",
      }),
    ]);

    const usersRows = usersResponse.data.values || [];
    const activitiesRows = activitiesResponse.data.values || [];
    const scores = new Map();

    for (const [discordId, username, , lastUpdate] of usersRows) {
      if (!discordId) continue;

      scores.set(discordId, {
        discord_id: discordId,
        username: username || "Anonyme",
        total_points: 0,
        date_dern_maj: lastUpdate || null,
      });
    }

    for (const [, discordId, sport, , , points] of activitiesRows) {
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

    if (!discordId || new Date(expiration) <= new Date()) {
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

// laisse passer uniquement les admins
async function verifAdmin(req, res, next) {
  try {
    const { data } = await sheets.spreadsheets.values.get({
      spreadsheetId: SPREADSHEET_ID,
      range: "'utilisateurs'!A2:E",
    });
    const ligne = (data.values || []).find(([id]) => id === req.discordId);

    if (ligne?.[4] !== "ADMIN") {
      return res.status(403).json({ error: "Réservé aux administrateurs" });
    }
    next();
  } catch (error) {
    console.error("Erreur vérification admin :", error.message);
    res.status(500).json({ error: "Impossible de vérifier le rôle" });
  }
}

app.get("/api/admin/moi", verifToken, verifierAdmin, (req, res) => {
  res.json({ admin: true });
});

app.get("/api/moi", verifToken, (req, res) => {
  res.json({ discord_id: req.discordId });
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


// Démarrage du serveur TOUJOURS à la fin du fichier
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Serveur démarré sur http://localhost:${PORT}`);
});

require("./src/discord-bot");