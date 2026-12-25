import assert from "node:assert/strict";
import test from "node:test";
import { renderSceneEditor } from "../public/js/views/sceneEditor.js";

test("renders a required editable background URL and escaped preview", () => {
  const html = renderSceneEditor(
    {
      id: 12,
      title: "Forest",
      body: "A quiet forest.",
      imageUrl: 'https://example.com/image.jpg?caption="forest"',
      isEnding: false,
      outgoing: [],
    },
    [
      { id: 12, title: "Forest" },
      { id: 27, title: "Clearing" },
    ],
  );

  assert.match(html, /<h3>#1 Forest/);
  assert.match(html, /class="scene-image-form" data-id="12"/);
  assert.match(html, /name="imageUrl" type="url".*required/s);
  assert.match(html, /caption=&quot;forest&quot;/);
  assert.match(html, /<option value="12"[^>]*>\s*#1 Forest\s*<\/option>/);
  assert.match(html, /<option value="27"[^>]*>\s*#2 Clearing\s*<\/option>/);
  assert.match(html, /class="ending-type-field" hidden/);
});

test("shows the ending type field for existing ending scenes", () => {
  const html = renderSceneEditor(
    {
      id: 8,
      title: "Hidden door",
      body: "The ending.",
      imageUrl: "https://example.com/background.jpg",
      isEnding: true,
      endingType: "Secret ending",
      outgoing: [],
    },
    [{ id: 8, title: "Hidden door" }],
  );

  assert.match(html, /class="ending-type-field">/);
  assert.match(html, /value="Secret ending"/);
});
