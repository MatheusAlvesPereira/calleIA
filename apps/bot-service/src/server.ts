import express from "express";
import { botsRouter } from "./routes/bots";
import { authMiddleware } from "./middleware/auth";

export function createServer() {
  const app = express();

  app.use(express.json());

  app.get("/health", (_req, res) => res.json({ status: "ok", uptime: process.uptime() }));

  app.use("/bots", authMiddleware, botsRouter);

  app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    console.error(err);
    res.status(500).json({ message: err.message ?? "Internal server error" });
  });

  return app;
}
