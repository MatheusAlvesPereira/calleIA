import makeWASocket, {
  DisconnectReason,
  useMultiFileAuthState,
  makeInMemoryStore,
  proto,
} from "@whiskeysockets/baileys";
import { Boom } from "@hapi/boom";
import QRCode from "qrcode";
import path from "path";
import { logger } from "../logger";
import { aiService } from "./ai.service";
import { prisma } from "@calleai/database";

interface BotInstance {
  socket: ReturnType<typeof makeWASocket>;
  status: "ACTIVE" | "INACTIVE" | "CONNECTING" | "QR_PENDING" | "ERROR";
  qr?: string;
}

class WhatsAppService {
  private instances = new Map<string, BotInstance>();
  private sessionsDir = process.env.SESSIONS_DIR ?? path.join(process.cwd(), "sessions");

  async startBot(botId: string, userId: string): Promise<void> {
    if (this.instances.has(botId)) {
      const inst = this.instances.get(botId)!;
      if (inst.status === "ACTIVE") return;
    }

    const sessionPath = path.join(this.sessionsDir, botId);
    const { state, saveCreds } = await useMultiFileAuthState(sessionPath);

    const socket = makeWASocket({
      auth: state,
      printQRInTerminal: false,
      logger: logger.child({ botId }) as any,
    });

    this.instances.set(botId, { socket, status: "CONNECTING" });
    await this.updateBotStatus(botId, "CONNECTING");

    socket.ev.on("creds.update", saveCreds);

    socket.ev.on("connection.update", async ({ connection, lastDisconnect, qr }) => {
      if (qr) {
        const qrImage = await QRCode.toDataURL(qr);
        const inst = this.instances.get(botId);
        if (inst) { inst.qr = qrImage; inst.status = "QR_PENDING"; }
        await this.updateBotStatus(botId, "QR_PENDING");
      }

      if (connection === "open") {
        const inst = this.instances.get(botId);
        if (inst) { inst.status = "ACTIVE"; delete inst.qr; }
        await this.updateBotStatus(botId, "ACTIVE");
        logger.info({ botId }, "Bot connected");
      }

      if (connection === "close") {
        const statusCode = (lastDisconnect?.error as Boom)?.output?.statusCode;
        const shouldReconnect = statusCode !== DisconnectReason.loggedOut;

        if (shouldReconnect) {
          logger.info({ botId }, "Reconnecting...");
          await this.startBot(botId, userId);
        } else {
          this.instances.delete(botId);
          await this.updateBotStatus(botId, "INACTIVE");
          logger.info({ botId }, "Bot logged out");
        }
      }
    });

    socket.ev.on("messages.upsert", async ({ messages }) => {
      for (const msg of messages) {
        if (!msg.key.fromMe && msg.message) {
          await this.handleIncomingMessage(botId, msg);
        }
      }
    });
  }

  async stopBot(botId: string): Promise<void> {
    const inst = this.instances.get(botId);
    if (!inst) return;

    await inst.socket.logout().catch(() => {});
    inst.socket.end(undefined);
    this.instances.delete(botId);
    await this.updateBotStatus(botId, "INACTIVE");
  }

  getStatus(botId: string) {
    const inst = this.instances.get(botId);
    return {
      status: inst?.status ?? "INACTIVE",
      qr: inst?.qr,
    };
  }

  async sendMessage(botId: string, to: string, message: string): Promise<void> {
    const inst = this.instances.get(botId);
    if (!inst || inst.status !== "ACTIVE") throw new Error("Bot not active");
    const jid = to.includes("@") ? to : `${to}@s.whatsapp.net`;
    await inst.socket.sendMessage(jid, { text: message });
  }

  private async handleIncomingMessage(botId: string, msg: proto.IWebMessageInfo) {
    const from = msg.key.remoteJid!;
    const body =
      msg.message?.conversation ??
      msg.message?.extendedTextMessage?.text ??
      "";

    if (!body) return;

    const bot = await prisma.bot.findUnique({
      where: { id: botId },
      include: { responses: { where: { isActive: true }, orderBy: { priority: "desc" } } },
    });

    if (!bot) return;

    const autoResponse = bot.responses.find((r) => {
      if (r.isRegex) {
        try { return new RegExp(r.trigger, "i").test(body); } catch { return false; }
      }
      return body.toLowerCase().includes(r.trigger.toLowerCase());
    });

    if (autoResponse) {
      await this.sendMessage(botId, from, autoResponse.response);
      return;
    }

    if (bot.aiEnabled) {
      const contactPhone = from.replace("@s.whatsapp.net", "");

      let conversation = await prisma.conversation.findUnique({
        where: { botId_contactPhone: { botId, contactPhone } },
        include: { messages: { orderBy: { createdAt: "asc" }, take: 20 } },
      });

      if (!conversation) {
        conversation = await prisma.conversation.create({
          data: { botId, contactPhone },
          include: { messages: { orderBy: { createdAt: "asc" }, take: 20 } },
        });
      }

      await prisma.message.create({
        data: { conversationId: conversation.id, role: "USER", content: body },
      });

      const aiReply = await aiService.chat(
        bot.aiPersonality ?? undefined,
        bot.aiRules as Record<string, unknown> ?? undefined,
        bot.aiTemperature,
        conversation.messages.map((m) => ({ role: m.role as "USER" | "ASSISTANT", content: m.content })),
        body
      );

      await prisma.message.create({
        data: { conversationId: conversation.id, role: "ASSISTANT", content: aiReply },
      });

      await this.sendMessage(botId, from, aiReply);
    }
  }

  private async updateBotStatus(botId: string, status: string) {
    await prisma.bot.update({ where: { id: botId }, data: { status: status as any } }).catch(() => {});
  }
}

export const whatsappService = new WhatsAppService();
