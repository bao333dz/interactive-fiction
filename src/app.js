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
