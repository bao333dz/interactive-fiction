import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";
import app from "../src/app.js";
import { prisma } from "../src/db.js";

test("starts and reads playthroughs using the story start scene", async () => {
  const storyIds = [];
  const sceneIds = [];
  const server = app.listen(0);
  const listening = new Promise((resolve, reject) => {
    server.once("listening", resolve);
    server.once("error", reject);
  });

  try {
    const story = await prisma.story.create({
      data: { title: `Play route test ${randomUUID()}` },
    });
    storyIds.push(story.id);

    const startScene = await prisma.scene.create({
      data: {
        storyId: story.id,
        title: "Starting scene",
        body: "The adventure begins.",
      },
    });
    sceneIds.push(startScene.id);

    const nextScene = await prisma.scene.create({
      data: {
        storyId: story.id,
        title: "Next scene",
        body: "The adventure continues.",
      },
    });
    sceneIds.push(nextScene.id);

    await prisma.story.update({
      where: { id: story.id },
      data: { startSceneId: startScene.id },
    });

    const choice = await prisma.choice.create({
      data: {
        label: "Continue",
        fromSceneId: startScene.id,
        toSceneId: nextScene.id,
      },
    });

    const storyWithoutStart = await prisma.story.create({
      data: { title: `Play route test without start ${randomUUID()}` },
    });
    storyIds.push(storyWithoutStart.id);

    await listening;
    const baseUrl = `http://127.0.0.1:${server.address().port}`;

    const startResponse = await fetch(`${baseUrl}/api/plays`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ storyId: story.id }),
    });
    assert.equal(startResponse.status, 201);

    const playthrough = await startResponse.json();
    assert.equal(playthrough.storyId, story.id);
    assert.equal(playthrough.currentSceneId, startScene.id);
    assert.equal(playthrough.currentScene.id, startScene.id);
    assert.equal(playthrough.currentScene.outgoing[0].id, choice.id);

    const readResponse = await fetch(`${baseUrl}/api/plays/${playthrough.id}`);
    assert.equal(readResponse.status, 200);
    const readPlaythrough = await readResponse.json();
    assert.equal(readPlaythrough.id, playthrough.id);
    assert.equal(readPlaythrough.currentScene.id, startScene.id);
    assert.equal(readPlaythrough.currentScene.outgoing[0].id, choice.id);

    const noStartResponse = await fetch(`${baseUrl}/api/plays`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ storyId: storyWithoutStart.id }),
    });
    assert.equal(noStartResponse.status, 400);
    assert.deepEqual(await noStartResponse.json(), {
      error: "Story has no start scene.",
    });

    const missingStoryResponse = await fetch(`${baseUrl}/api/plays`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ storyId: 2000000000 }),
    });
    assert.equal(missingStoryResponse.status, 404);

    const missingPlaythroughResponse = await fetch(
      `${baseUrl}/api/plays/2000000000`,
    );
    assert.equal(missingPlaythroughResponse.status, 404);
  } finally {
    if (server.listening) {
      await new Promise((resolve) => server.close(resolve));
    }

    if (sceneIds.length > 0) {
      await prisma.choice.deleteMany({
        where: { fromSceneId: { in: sceneIds } },
      });
    }
    if (storyIds.length > 0) {
      await prisma.playthrough.deleteMany({
        where: { storyId: { in: storyIds } },
      });
      await prisma.story.deleteMany({
        where: { id: { in: storyIds } },
      });
    }

    await prisma.$disconnect();
  }
});
