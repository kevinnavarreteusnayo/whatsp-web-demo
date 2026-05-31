import 'dotenv/config';
import {
  makeWASocket,
  useMultiFileAuthState,
  DisconnectReason,
} from "@whiskeysockets/baileys";
import { stages } from "./stages.js";
import { getState, setState } from "./storage.js";
import { startCronJobs } from "./cron_jobs.js";
import { processNaturalLanguage } from "./nlp/index.js";
import Pino from "pino";
import qrcode from "qrcode-terminal";

const logger = Pino();

let client = null;

async function start() {
  const { state, saveCreds } = await useMultiFileAuthState(
    "./tokens/session-name"
  );

  client = makeWASocket({
    auth: state,
    logger: Pino({ level: "silent" }),
    browser: ["WhatsApp-Bot", "Chrome", "5.0"],
    syncFullHistory: false,
    defaultQueryTimeoutMs: 60000,
    generateHighQualityLinkPreview: true,
    markOnlineOnConnect: true,
    printQRInTerminal: false,
  });

  client.ev.on("creds.update", saveCreds);

  client.ev.on("connection.update", async (update) => {
    const { qr, connection, lastDisconnect, isOnline } = update;

    if (qr) {
      console.log("\n\n████████████████████████████████████████");
      console.log("👇👇👇 ESCANEA ESTE CÓDIGO QR 👇👇👇");
      console.log("████████████████████████████████████████\n");
      qrcode.generate(qr, { small: true });
      console.log("\n████████████████████████████████████████");
      console.log("👆👆👆 USA TU TELÉFONO PARA ESCANEAR 👆👆👆");
      console.log("████████████████████████████████████████\n\n");
    }

    if (connection === "open") {
      console.log("\n✅✅✅ Conexión de WhatsApp ABIERTA! ✅✅✅\n");
      startCronJobs(client);
    }

    if (connection === "close") {
      const statusCode = lastDisconnect?.error?.output?.statusCode;
      const shouldReconnect = statusCode !== DisconnectReason.loggedOut;

      if (shouldReconnect) {
        console.log("\n❌ Conexión cerrada. Reconectando en 5 segundos...\n");
        await new Promise(resolve => setTimeout(resolve, 5000));
        console.log("🔄 Intentando reconectar...\n");
        if (client) client.end();
        await new Promise(resolve => setTimeout(resolve, 1000));
        start();
      } else {
        console.log("\n✋ Bot desconectado. Saliendo correctamente.\n");
        process.exit(0);
      }
    }
  });

  client.ev.on("messages.upsert", async ({ messages }) => {
    for (const message of messages) {
      try {
        if (message.key.fromMe) return;
        if (!message.message) return;

        const text =
          message.message.conversation ||
          message.message.extendedTextMessage?.text ||
          "";
        const from = message.key.remoteJid;

        if (!text) return;

        const state = getState(from);

        // 🤖 Intentar procesamiento de lenguaje natural primero (pedidos con IA)
        const nlResult = await processNaturalLanguage({
          from,
          message: text,
          client,
          state,
        });

        if (nlResult?.handled) {
          // Procesador NL manejó el mensaje
          if (nlResult.response) {
            await client.sendMessage(from, { text: nlResult.response });
          }
          continue;
        }

        // Volver al enrutamiento tradicional por etapas
        const messageResponse = stages[state.stage].stage.exec({
          from,
          message: text,
          client,
          state,
        });

        if (messageResponse) {
          await client.sendMessage(from, { text: messageResponse });
        }
      } catch (error) {
        console.error("Error procesando mensaje:", error);
      }
    }
  });

  process.removeAllListeners("SIGINT");
  process.on("SIGINT", function () {
    console.log("👋 Cerrando bot correctamente...");
    if (client) client.end();
    process.exit(0);
  });
}

process.setMaxListeners(15);

start().catch((err) => {
  console.error("❌ Error iniciando bot:", err);
  process.exit(1);
});
