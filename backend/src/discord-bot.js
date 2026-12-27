const path = require("node:path");
require("dotenv").config({ path: path.join(__dirname, "..", ".env") });
const { Client, Events, GatewayIntentBits, SlashCommandBuilder } = require("discord.js");

const PREFIXE = process.env.TRIGRAMME.toLowerCase();
const API = `http://localhost:${process.env.PORT || 5000}`;

const client = new Client({ intents: [GatewayIntentBits.Guilds] });

// Définition des commandes
const cmdClassement = new SlashCommandBuilder()
  .setName(`${PREFIXE}-classement`)
  .setDescription("Affiche le classement")
  .addStringOption((o) => o.setName("sport").setDescription("Filtrer par sport"));

// Enregistrement sur le serveur de test
client.once(Events.ClientReady, async () => {
  await client.application.commands.set([cmdClassement], process.env.DISCORD_GUILD_ID);
  console.log(`Bot connecté : ${client.user.tag}`);
});

// Exécution des commandes
client.on(Events.InteractionCreate, async (interaction) => {
  if (!interaction.isChatInputCommand()) return;

  if (interaction.commandName === `${PREFIXE}-classement`) {
    await interaction.deferReply();
    try {
      const sport = interaction.options.getString("sport") || "";
      const res = await fetch(`${API}/api/classement?sport=${encodeURIComponent(sport)}`);
      if (!res.ok) throw new Error(res.status);

      const { classement } = await res.json();
      const texte = classement
        .slice(0, 10)
        .map((p, i) => `${i + 1}. ${p.username} : ${p.total_points} pts`)
        .join("\n");

      await interaction.editReply(texte || "Aucun participant pour le moment.");
    } catch (err) {
      console.error("Erreur classement :", err.message);
      await interaction.editReply("Impossible de charger le classement.");
    }
  }
});

client.login(process.env.DISCORD_BOT_TOKEN);