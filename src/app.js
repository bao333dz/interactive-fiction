import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { errorHandler } from "./middleware/errorHandler.js";
import { notFound } from "./middleware/notFound.js";
import choicesRouter from "./routes/choices.routes.js";
import { storiesRouter } from "./routes/stories.routes.js";

const currentDirectory = path.dirname(fileURLToPath(import.meta.url));
const publicDirectory = path.resolve(currentDirectory, "../public");

export function createApp() {
  const app = express();

  app.use(express.json());
  app.use(express.static(publicDirectory));

  app.get("/api/health", (req, res) => {
    res.status(200).json({ ok: true });
  });

  app.use("/api/stories", storiesRouter);
  app.use("/api", choicesRouter);
  app.use(notFound);
  app.use(errorHandler);

  return app;
}

const app = createApp();

export default app;
