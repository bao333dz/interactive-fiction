import { Router } from "express";
import { prisma } from "../db.js";

export const playsRouter = Router();

function parsePositiveInt(value) {
  if (!/^\d+$/.test(String(value))) return null;
  const id = Number(value);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

function createHttpError(statusCode, message) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

const currentSceneInclude = {
  currentScene: {
    include: {
      outgoing: { orderBy: { id: "asc" } },
    },
  },
};

// POST /api/plays — start a playthrough at the story's start scene
playsRouter.post("/", async (req, res, next) => {
  try {
    const storyId = parsePositiveInt(req.body?.storyId);
    if (!storyId) {
      return next(createHttpError(400, "Valid storyId is required"));
    }

    const story = await prisma.story.findUnique({
      where: { id: storyId },
      include: { startScene: true },
    });

    if (!story) {
      return next(createHttpError(404, "Story not found"));
    }
    if (!story.startScene) {
      return next(createHttpError(400, "Story has no start scene."));
    }

    const playthrough = await prisma.playthrough.create({
      data: {
        storyId: story.id,
        currentSceneId: story.startScene.id,
      },
      include: currentSceneInclude,
    });

    return res.status(201).json(playthrough);
  } catch (error) {
    return next(error);
  }
});

// GET /api/plays/:id — read a playthrough and its current scene
playsRouter.get("/:id", async (req, res, next) => {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) {
      return next(createHttpError(400, "Invalid playthrough id"));
    }

    const playthrough = await prisma.playthrough.findUnique({
      where: { id },
      include: currentSceneInclude,
    });

    if (!playthrough) {
      return next(createHttpError(404, "Playthrough not found"));
    }

    return res.json(playthrough);
  } catch (error) {
    return next(error);
  }
});
