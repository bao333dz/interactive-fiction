import { createRouter } from "./router.js";
import { renderStoryList } from "./views/storyList.js";
import { renderStoryEditor } from "./views/storyEditor.js";

const appEl = document.querySelector("#app");

const router = createRouter({
  container: appEl,
  handlers: {
    "story-list": (el) => renderStoryList(el),
    "story-editor": (el, { id }) => renderStoryEditor(el, id),
    "story-player": (el, { id }) => {
      el.innerHTML = `<p><a href="#/">Back</a> — Player view for story #${id} (next step).</p>`;
    },
  },
});

router.start();