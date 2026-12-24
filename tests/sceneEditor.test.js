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
    [],
  );

  assert.match(html, /class="scene-image-form" data-id="12"/);
  assert.match(html, /name="imageUrl" type="url".*required/s);
  assert.match(html, /caption=&quot;forest&quot;/);
});
