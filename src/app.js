import express from "express";
import { fileURLToPath } from "node:url";
import { errorHandler } from "./middleware/errorHandler.js";
import { notFound } from "./middleware/notFound.js";
import choicesRouter from "./routes/choices.routes.js";

const app = express();
const publicDirectory = fileURLToPath(new URL("../public/", import.meta.url));

app.use(express.json());
app.use("/api", choicesRouter);
app.use(express.static(publicDirectory));

app.use(notFound);
app.use(errorHandler);

export default app;

import path from "node:path";
import { fileURLToPath } from "node:url";
import express from "express";
import { notFound } from "./middleware/notFound.js";
import { errorHandler } from "./middleware/errorHandler.js";
import { storiesRouter } from "./routes/stories.routes.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const publicDir = path.resolve(__dirname, "../public");

export function createApp() {
  const app = express();

  app.use(express.json());
  app.use(express.static(publicDir));

  app.get("/api/health", (req, res) => {
    res.status(200).json({ ok: true });
  });

  // Mount routers in later steps:
  // app.use("/api/scenes", scenesRouter);
  // app.use("/api/choices", choicesRouter);
  // app.use("/api/plays", playsRouter);

  app.use("/api/stories", storiesRouter);
  app.use(notFound);
  app.use(errorHandler);

  return app;
}