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
      <form class="scene-ending-form" data-id="${scene.id}">
        <label>
          <input type="checkbox" name="isEnding" ${scene.isEnding ? "checked" : ""} />
          Ending scene
        </label>
        <div class="ending-type-field"${scene.isEnding ? "" : " hidden"}>
          <label>
            Define your ending scene
            <input
              name="endingType"
              type="text"
              value="${escapeHtml(scene.endingType ?? "")}"
              placeholder="e.g. Bad ending, Good ending, Secret ending"
            />
          </label>
        </div>
        <button type="submit">Save ending</button>
      </form>
      <button type="button" class="delete-scene-btn" data-id="${scene.id}">Delete Scene</button>

      ${renderChoiceEditor(scene, scenes)}
    </article>
  `;
}

export function bindSceneEditors(container, onChange, statusElement) {
  container.querySelectorAll(".scene-ending-form").forEach((form) => {
    const endingTypeField = form.querySelector(".ending-type-field");
    form.elements.isEnding.addEventListener("change", () => {
      endingTypeField.hidden = !form.elements.isEnding.checked;
    });
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      try {
        await apiRequest(`/api/scenes/${form.dataset.id}`, {
          method: "PATCH",
          body: {
            isEnding: form.elements.isEnding.checked,
            endingType: form.elements.isEnding.checked
              ? form.elements.endingType.value.trim()
              : null,
          },
        });
        await onChange();
      } catch (error) {
        showError(statusElement, error);
      }
    });
  });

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
