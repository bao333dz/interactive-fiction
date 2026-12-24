import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";
import app from "../src/app.js";
import { prisma } from "../src/db.js";

test("requires a valid image URL when creating or updating a scene", async () => {
  const server = app.listen(0);
  const listening = new Promise((resolve, reject) => {
    server.once("listening", resolve);
    server.once("error", reject);
  });
  let storyId;

  try {
    const story = await prisma.story.create({
      data: { title: `Scene image test ${randomUUID()}` },
    });
    storyId = story.id;
    await listening;
    const baseUrl = `http://127.0.0.1:${server.address().port}`;

    const missingImageResponse = await fetch(`${baseUrl}/api/scenes`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        storyId,
        title: "Missing image",
        body: "This scene must be rejected.",
      }),
    });
    assert.equal(missingImageResponse.status, 400);

    const createResponse = await fetch(`${baseUrl}/api/scenes`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        storyId,
        title: "Scene with image",
        body: "The image belongs to this scene.",
        imageUrl: "https://example.com/background.jpg",
      }),
    });
    assert.equal(createResponse.status, 201);
    const scene = await createResponse.json();
    assert.equal(scene.imageUrl, "https://example.com/background.jpg");

    const storyAfterFirstScene = await prisma.story.findUnique({
      where: { id: storyId },
      select: { startSceneId: true },
    });
    assert.equal(storyAfterFirstScene.startSceneId, scene.id);

    const playResponse = await fetch(`${baseUrl}/api/plays`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ storyId }),
    });
    assert.equal(playResponse.status, 201);
    assert.equal((await playResponse.json()).currentSceneId, scene.id);

    const secondSceneResponse = await fetch(`${baseUrl}/api/scenes`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        storyId,
        title: "Another scene",
        body: "The existing start scene stays selected.",
        imageUrl: "https://example.com/another-background.jpg",
      }),
    });
    assert.equal(secondSceneResponse.status, 201);

    const storyAfterSecondScene = await prisma.story.findUnique({
      where: { id: storyId },
      select: { startSceneId: true },
    });
    assert.equal(storyAfterSecondScene.startSceneId, scene.id);

    const updateResponse = await fetch(`${baseUrl}/api/scenes/${scene.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ imageUrl: "https://example.com/updated.jpg" }),
    });
    assert.equal(updateResponse.status, 200);
    assert.equal(
      (await updateResponse.json()).imageUrl,
      "https://example.com/updated.jpg",
    );

    const invalidUpdateResponse = await fetch(
      `${baseUrl}/api/scenes/${scene.id}`,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ imageUrl: "javascript:alert(1)" }),
      },
    );
    assert.equal(invalidUpdateResponse.status, 400);
  } finally {
    if (server.listening) {
      await new Promise((resolve) => server.close(resolve));
    }
    if (storyId) {
      await prisma.playthrough.deleteMany({ where: { storyId } });
      await prisma.story.delete({ where: { id: storyId } });
    }
    await prisma.$disconnect();
  }
});
