import { Router } from "express";
import { prisma } from "../db.js";

const router = Router();

router.post("/scenes/:id/choices", async (req, res) => {
  const fromSceneId = parsePathId(req.params.id);
  if (fromSceneId === null) {
    return res.status(400).json({ error: "Scene id must be a positive integer." });
  }

  const body = req.body;
  if (
    body === null ||
    typeof body !== "object" ||
    Array.isArray(body) ||
    typeof body.label !== "string" ||
    body.label.trim() === "" ||
    !Number.isSafeInteger(body.toSceneId) ||
    body.toSceneId < 1
  ) {
    return res.status(400).json({
      error: "A non-empty label and positive integer toSceneId are required.",
    });
  }

  const sourceScene = await prisma.scene.findUnique({
    where: { id: fromSceneId },
    select: { id: true, storyId: true },
  });

  if (!sourceScene) {
    return res.status(404).json({ error: "Source scene not found." });
  }

  const targetScene = await prisma.scene.findUnique({
    where: { id: body.toSceneId },
    select: { id: true, storyId: true },
  });

  if (!targetScene) {
    return res.status(404).json({ error: "Target scene not found." });
  }

  if (sourceScene.storyId !== targetScene.storyId) {
    return res.status(400).json({
      error: "Choice target must belong to the same story as its source scene.",
    });
  }

  const choice = await prisma.choice.create({
    data: {
      label: body.label.trim(),
      fromSceneId: sourceScene.id,
      toSceneId: targetScene.id,
    },
  });

  return res.status(201).json(choice);
});

function parsePathId(value) {
  if (typeof value !== "string" || !/^[1-9]\d*$/.test(value)) {
    return null;
  }

  const id = Number(value);
  return Number.isSafeInteger(id) ? id : null;
}

export default router;
