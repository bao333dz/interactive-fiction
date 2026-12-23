import { Router } from "express";
import { prisma } from "../db.js";

export const storiesRouter = Router();

function parsePositiveInt(value) {
  if (!/^\d+$/.test(String(value))) return null;
  const n = Number(value);
  return Number.isSafeInteger(n) && n > 0 ? n : null;
}

function createHttpError(statusCode, message, details) {
  const err = new Error(message);
  err.statusCode = statusCode;
  if (details !== undefined) err.details = details;
  return err;
}

// POST /api/stories — create a story
storiesRouter.post("/", async (req, res, next) => {
  try {
    const title = typeof req.body?.title === "string" ? req.body.title.trim() : "";
    const summary =
      typeof req.body?.summary === "string" ? req.body.summary.trim() : "";

    if (!title) {
      return next(createHttpError(400, "Title is required"));
    }

    const story = await prisma.story.create({
      data: {
        title,
        summary,
        published: false,
      },
    });

    return res.status(201).json(story);
  } catch (err) {
    return next(err);
  }
});

// GET /api/stories — list stories
storiesRouter.get("/", async (req, res, next) => {
  try {
    const stories = await prisma.story.findMany({
      orderBy: { id: "desc" },
      include: {
        _count: {
          select: { scenes: true },
        },
      },
    });

    return res.json({ items: stories });
  } catch (err) {
    return next(err);
  }
});

// GET /api/stories/:id — read single story with scenes & choices summary
storiesRouter.get("/:id", async (req, res, next) => {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) {
      return next(createHttpError(400, "Invalid story id"));
    }

    const story = await prisma.story.findUnique({
      where: { id },
      include: {
        startScene: {
          select: { id: true, title: true, isEnding: true },
        },
        scenes: {
          orderBy: { id: "asc" },
          include: {
            outgoing: {
              orderBy: { id: "asc" },
            },
          },
        },
      },
    });

    if (!story) {
      return next(createHttpError(404, "Story not found"));
    }

    return res.json(story);
  } catch (err) {
    return next(err);
  }
});