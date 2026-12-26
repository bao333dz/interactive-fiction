import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";
import app from "../src/app.js";
import { prisma } from "../src/db.js";

test("filters and paginates stories over HTTP", async () => {
  const marker = randomUUID();
  const storyIds = [];
  const server = app.listen(0);
  const listening = new Promise((resolve, reject) => {
    server.once("listening", resolve);
    server.once("error", reject);
  });

  try {
    const firstPublished = await prisma.story.create({
      data: {
        title: `Catalog ${marker} first`,
        summary: "Find me by summary token",
        published: true,
      },
    });
    storyIds.push(firstPublished.id);

    const secondPublished = await prisma.story.create({
      data: {
        title: `Catalog ${marker} second`,
        summary: "Another searchable story",
        published: true,
      },
    });
    storyIds.push(secondPublished.id);

    const draft = await prisma.story.create({
      data: {
        title: `Catalog ${marker} draft`,
        summary: "A draft story",
        published: false,
      },
    });
    storyIds.push(draft.id);

    await listening;
    const baseUrl = `http://127.0.0.1:${server.address().port}`;
    const firstPageResponse = await fetch(
      `${baseUrl}/api/stories?q=${marker}&published=true&page=1&perPage=1`,
    );
    assert.equal(firstPageResponse.status, 200);
    const firstPage = await firstPageResponse.json();
    assert.equal(firstPage.items.length, 1);
    assert.equal(firstPage.items[0].id, secondPublished.id);
    assert.deepEqual(firstPage.pagination, {
      page: 1,
      perPage: 1,
      totalItems: 2,
      totalPages: 2,
    });

    const secondPageResponse = await fetch(
      `${baseUrl}/api/stories?q=${marker}&published=true&page=2&perPage=1`,
    );
    assert.equal(secondPageResponse.status, 200);
    const secondPage = await secondPageResponse.json();
    assert.equal(secondPage.items.length, 1);
    assert.equal(secondPage.items[0].id, firstPublished.id);
    assert.equal(secondPage.pagination.page, 2);

    const summarySearchResponse = await fetch(
      `${baseUrl}/api/stories?q=summary%20token`,
    );
    assert.equal(summarySearchResponse.status, 200);
    const summarySearch = await summarySearchResponse.json();
    assert.deepEqual(
      summarySearch.items.map((story) => story.id),
      [firstPublished.id],
    );

    for (const invalidQuery of [
      "published=maybe",
      "page=0",
      "perPage=101",
    ]) {
      const invalidResponse = await fetch(
        `${baseUrl}/api/stories?${invalidQuery}`,
      );
      assert.equal(invalidResponse.status, 400, invalidQuery);
    }

    const draftResponse = await fetch(
      `${baseUrl}/api/stories?q=${marker}&published=false`,
    );
    const drafts = await draftResponse.json();
    assert.deepEqual(
      drafts.items.map((story) => story.id),
      [draft.id],
    );
  } finally {
    if (server.listening) {
      await new Promise((resolve) => server.close(resolve));
    }
    if (storyIds.length > 0) {
      await prisma.story.deleteMany({ where: { id: { in: storyIds } } });
    }
    await prisma.$disconnect();
  }
});
