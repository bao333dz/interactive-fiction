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

// POST /api/plays/:id/choices — move a playthrough to a chosen scene
playsRouter.post("/:id/choices", async (req, res, next) => {
  try {
    const playthroughId = parsePositiveInt(req.params.id);
    if (!playthroughId) {
      return next(createHttpError(400, "Invalid playthrough id"));
    }

    const choiceId = parsePositiveInt(req.body?.choiceId);
    if (!choiceId) {
      return next(createHttpError(400, "Valid choiceId is required"));
    }

    const playthrough = await prisma.playthrough.findUnique({
      where: { id: playthroughId },
      select: { id: true, storyId: true, currentSceneId: true },
    });
    if (!playthrough) {
      return next(createHttpError(404, "Playthrough not found"));
    }

    const choice = await prisma.choice.findUnique({
      where: { id: choiceId },
      select: {
        id: true,
        fromSceneId: true,
        toSceneId: true,
        fromScene: { select: { storyId: true } },
        toScene: { select: { storyId: true } },
      },
    });
    if (!choice) {
      return next(createHttpError(404, "Choice not found"));
    }

    if (choice.fromSceneId !== playthrough.currentSceneId) {
      return next(
        createHttpError(409, "Choice is not available from the current scene."),
      );
    }

    if (
      choice.fromScene.storyId !== playthrough.storyId ||
      choice.toScene.storyId !== playthrough.storyId
    ) {
      return next(
        createHttpError(409, "Choice must belong to the same story as the playthrough."),
      );
    }

    const move = await prisma.playthrough.updateMany({
      where: {
        id: playthrough.id,
        currentSceneId: playthrough.currentSceneId,
      },
      data: { currentSceneId: choice.toSceneId },
    });
    if (move.count !== 1) {
      return next(
        createHttpError(409, "Playthrough has already moved. Reload and try again."),
      );
    }

    const updated = await prisma.playthrough.findUnique({
      where: { id: playthrough.id },
      include: currentSceneInclude,
    });
    if (!updated) {
      return next(createHttpError(404, "Playthrough not found"));
    }

    return res.json(updated);
  } catch (error) {
    return next(error);
  }
});
