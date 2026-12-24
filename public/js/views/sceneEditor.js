import { apiRequest, showError } from "../api.js";
import {
  bindChoiceEditors,
  renderChoiceEditor,
} from "../components/choiceEditor.js";

export function renderSceneEditor(scene, scenes) {
  const sceneNumber = scenes.findIndex((item) => item.id === scene.id) + 1;
  return `
    <article class="card scene-card" data-scene-id="${scene.id}">
      <h3>#${sceneNumber} ${escapeHtml(scene.title)} ${scene.isEnding ? "(Ending)" : ""}</h3>
      <p>${escapeHtml(scene.body || "")}</p>
      <img
        class="scene-image-preview"
        src="${escapeHtml(scene.imageUrl)}"
        alt="Background image for scene ${scene.id}"
        loading="lazy"
      />
      <form class="scene-image-form" data-id="${scene.id}">
        <label>
          Background image URL
          <input name="imageUrl" type="url" value="${escapeHtml(scene.imageUrl)}" required />
        </label>
        <button type="submit">Save background image</button>
      </form>
      <button type="button" class="delete-scene-btn" data-id="${scene.id}">Delete Scene</button>

      ${renderChoiceEditor(scene, scenes)}
    </article>
  `;
}

export function bindSceneEditors(container, onChange, statusElement) {
  container.querySelectorAll(".scene-image-form").forEach((form) => {
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      const imageUrl = form.elements.imageUrl.value.trim();
      try {
        await apiRequest(`/api/scenes/${form.dataset.id}`, {
          method: "PATCH",
          body: { imageUrl },
        });
        await onChange();
      } catch (error) {
        showError(statusElement, error);
      }
    });
  });

  container.querySelectorAll(".delete-scene-btn").forEach((button) => {
    button.addEventListener("click", async () => {
      const sceneId = Number(button.dataset.id);
      try {
        await apiRequest(`/api/scenes/${sceneId}`, { method: "DELETE" });
        await onChange();
      } catch (error) {
        showError(statusElement, error);
      }
    });
  });

  bindChoiceEditors(container, onChange);
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}
