const path = require("node:path");
require("dotenv").config({ path: path.join(__dirname, "..", ".env") });
const { Client, Events, GatewayIntentBits, MessageFlags, SlashCommandBuilder } = require("discord.js");
const { google } = require("googleapis");

const PREFIXE = process.env.TRIGRAMME.toLowerCase();
const API = `http://localhost:${process.env.PORT || 5000}`;

const sheets = google.sheets({
  version: "v4",
  auth: new google.auth.GoogleAuth({
    keyFile: path.join(__dirname, "..", "credentials.json"),
    scopes: ["https://www.googleapis.com/auth/spreadsheets.readonly"],
  }),
});

const client = new Client({ intents: [GatewayIntentBits.Guilds] });

// Définition des commandes
const cmdClassement = new SlashCommandBuilder()
  .setName(`${PREFIXE}-classement`)
  .setDescription("Affiche le classement")
  .addStringOption((o) => o.setName("sport").setDescription("Filtrer par sport"));

const cmdPoints = new SlashCommandBuilder()
  .setName(`${PREFIXE}-points`)
  .setDescription("Affiche les points d'un participant")
  .addUserOption((o) => o.setName("participant").setDescription("Participant").setRequired(true));

const cmdDeclarer = new SlashCommandBuilder()
  .setName(`${PREFIXE}-declarer`)
  .setDescription("Déclare une de tes activités")
  .addStringOption((o) => o.setName("sport").setDescription("Ex : course, velo, yoga").setRequired(true))
  .addIntegerOption((o) =>
    o.setName("duree").setDescription("Durée en minutes").setRequired(true).setMinValue(1).setMaxValue(1440))
  .addStringOption((o) => o.setName("date").setDescription("AAAA-MM-JJ (aujourd'hui par défaut)"));

client.once(Events.ClientReady, async () => {
  await client.application.commands.set(
    [cmdClassement, cmdPoints, cmdDeclarer],
    process.env.DISCORD_GUILD_ID,
  );
  console.log(`Bot connecté : ${client.user.tag}`);
});

async function lireClassement(sport = "") {
  const res = await fetch(`${API}/api/classement?sport=${encodeURIComponent(sport)}`);
  if (!res.ok) throw new Error(`API : ${res.status}`);
  return (await res.json()).classement;
}

// Cherche une session non expirée de cet utilisateur
async function tokenValide(discordId) {
  const { data } = await sheets.spreadsheets.values.get({
    spreadsheetId: process.env.SPREADSHEET_ID,
    range: "'sessions'!A:C",
  });
  const session = (data.values || []).find(
    ([, id, expiration]) => id === discordId && new Date(expiration) > new Date(),
  );
  return session?.[0];
}

async function classement(interaction) {
  const liste = await lireClassement(interaction.options.getString("sport") || "");
  const texte = liste
    .slice(0, 10)
    .map((p, i) => `${i + 1}. ${p.username} : ${p.total_points} pts`)
    .join("\n");
  await interaction.editReply(texte || "Aucun participant pour le moment.");
}

async function points(interaction) {
  const membre = interaction.options.getUser("participant");
  const ligne = (await lireClassement()).find((p) => p.discord_id === membre.id);
  await interaction.editReply(
    ligne ? `${ligne.username} : ${ligne.total_points} pts ce mois-ci` : `${membre.username} ne participe pas encore.`,
  );
}

async function declarer(interaction) {
  const token = await tokenValide(interaction.user.id);
  if (!token) {
    return interaction.editReply("Session absente ou expirée : reconnecte-toi sur le site.");
  }

  const res = await fetch(`${API}/api/activites`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify({
      sport: interaction.options.getString("sport"),
      duree: interaction.options.getInteger("duree"),
      jour: interaction.options.getString("date")
        || new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Paris" }),
    }),
  });
  const data = await res.json();
  await interaction.editReply(res.ok ? `Activité ajoutée : ${data.points} pts.` : data.error);
}

const COMMANDES = {
  [`${PREFIXE}-classement`]: classement,
  [`${PREFIXE}-points`]: points,
  [`${PREFIXE}-declarer`]: declarer,
};

client.on(Events.InteractionCreate, async (interaction) => {
  if (!interaction.isChatInputCommand()) return;
  const executer = COMMANDES[interaction.commandName];
  if (!executer) return;

  try {
    // La réponse à "declarer" n'est visible que par son auteur
    const prive = interaction.commandName === `${PREFIXE}-declarer`;
    await interaction.deferReply(prive ? { flags: MessageFlags.Ephemeral } : {});
    await executer(interaction);
  } catch (error) {
    console.error("Erreur commande :", error.message);
    await interaction.editReply("Une erreur est survenue.").catch(() => {});
  }
});

client.login(process.env.DISCORD_BOT_TOKEN);