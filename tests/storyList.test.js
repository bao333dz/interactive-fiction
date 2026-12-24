import assert from "node:assert/strict";
import test from "node:test";
import { renderStoryListItems } from "../public/js/views/storyList.js";

test("numbers stories by list position instead of database IDs", () => {
  const html = renderStoryListItems([
    {
      id: 7,
      title: "Newest",
      published: false,
      startSceneId: 99,
      _count: { scenes: 1 },
    },
    { id: 2, title: "Oldest", published: true, _count: { scenes: 1 } },
  ]);

  assert.match(html, /Story #2<\/small>\s*<h3>Newest/);
  assert.match(html, /Story #1<\/small>\s*<h3>Oldest/);
  assert.match(html, /href="#\/stories\/7\/play">Play/);
  assert.doesNotMatch(html, /href="#\/stories\/2\/play">Play/);
});
