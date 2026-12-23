import { apiRequest, showError } from "../api.js";
import {
  bindChoiceEditors,
  renderChoiceEditor,
} from "../components/choiceEditor.js";

export function renderSceneEditor(scene, scenes) {
  return `
    <article class="card scene-card" data-scene-id="${scene.id}">
      <h3>#${scene.id} ${escapeHtml(scene.title)} ${scene.isEnding ? "(Ending)" : ""}</h3>
      <p>${escapeHtml(scene.body || "")}</p>
      <button type="button" class="delete-scene-btn" data-id="${scene.id}">Delete Scene</button>

      ${renderChoiceEditor(scene, scenes)}
    </article>
  `;
}

export function bindSceneEditors(container, onChange, statusElement) {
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
