import { Router } from "express";
import { z } from "zod";
import { whatsappService } from "../services/whatsapp.service";
import { logger } from "../logger";

export const botsRouter = Router();

const startSchema = z.object({ botId: z.string(), userId: z.string() });
const stopSchema = z.object({ botId: z.string() });
const sendSchema = z.object({ botId: z.string(), to: z.string(), message: z.string() });

botsRouter.post("/start", async (req, res) => {
  try {
    const { botId, userId } = startSchema.parse(req.body);
    await whatsappService.startBot(botId, userId);
    res.json({ message: "Bot starting" });
  } catch (err) {
    logger.error(err, "Failed to start bot");
    res.status(500).json({ message: "Failed to start bot" });
  }
});

botsRouter.post("/stop", async (req, res) => {
  try {
    const { botId } = stopSchema.parse(req.body);
    await whatsappService.stopBot(botId);
    res.json({ message: "Bot stopped" });
  } catch (err) {
    logger.error(err, "Failed to stop bot");
    res.status(500).json({ message: "Failed to stop bot" });
  }
});

botsRouter.get("/:botId/status", (req, res) => {
  const status = whatsappService.getStatus(req.params.botId);
  res.json(status);
});

botsRouter.post("/send", async (req, res) => {
  try {
    const { botId, to, message } = sendSchema.parse(req.body);
    await whatsappService.sendMessage(botId, to, message);
    res.json({ message: "Sent" });
  } catch (err) {
    logger.error(err, "Failed to send message");
    res.status(500).json({ message: "Failed to send message" });
  }
});
