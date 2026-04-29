import { Request, Response, NextFunction } from "express";

export function authMiddleware(req: Request, res: Response, next: NextFunction) {
  const secret = req.headers["x-service-secret"];
  if (secret !== process.env.BOT_SERVICE_SECRET) {
    return res.status(401).json({ message: "Unauthorized" });
  }
  next();
}
