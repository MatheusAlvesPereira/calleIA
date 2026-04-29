import { createServer } from "./server";
import { logger } from "./logger";

const PORT = Number(process.env.PORT ?? 3001);

async function bootstrap() {
  const app = createServer();

  app.listen(PORT, () => {
    logger.info(`Bot Service running on port ${PORT}`);
  });

  process.on("SIGTERM", () => {
    logger.info("SIGTERM received, shutting down gracefully");
    process.exit(0);
  });
}

bootstrap().catch((err) => {
  logger.error(err, "Failed to start bot service");
  process.exit(1);
});
