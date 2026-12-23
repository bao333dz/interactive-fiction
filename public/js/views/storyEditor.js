import { apiRequest, showLoading, showError, clearStatus } from "../api.js";

export async function renderStoryEditor(container, storyId) {
  if (!storyId) {
    container.innerHTML = `<p>Invalid story ID. <a href="#/">Back to stories</a></p>`;
    return;
  }

  container.innerHTML = `
    <section class="story-editor-view">
      <p><a href="#/">← Back to Stories</a> | <a href="#/stories/${storyId}/play">Play</a></p>
      <div id="editor-status" role="status">Loading story...</div>
      <div id="editor-content"></div>
    </section>
  `;

  const statusEl = container.querySelector("#editor-status");
  const contentEl = container.querySelector("#editor-content");

  async function loadAndRender() {
    showLoading(statusEl, "Loading story...");
    try {
      const story = await apiRequest(`/api/stories/${storyId}`);
      const scenes = story.scenes ?? [];
      clearStatus(statusEl);

      contentEl.innerHTML = `
        <h1>Edit: ${escapeHtml(story.title)}</h1>

        <form id="story-meta-form" class="card">
          <label>Title <input name="title" value="${escapeAttr(story.title)}" required /></label>
          <label>Summary <textarea name="summary" rows="2">${escapeHtml(story.summary ?? "")}</textarea></label>
          <label>
            Start Scene
            <select name="startSceneId">
              <option value="">-- None --</option>
              ${scenes
                .map(
                  (s) =>
                    `<option value="${s.id}" ${story.startSceneId === s.id ? "selected" : ""}>#${s.id} ${escapeHtml(s.title)}</option>`,
                )
                .join("")}
            </select>
          </label>
          <label>
            <input type="checkbox" name="published" ${story.published ? "checked" : ""} />
            Published
          </label>
          <button type="submit">Save Story</button>
          <button type="button" id="delete-story-btn">Delete Story</button>
          <p id="meta-status" role="status"></p>
        </form>

        <form id="create-scene-form" class="card">
          <h2>Add Scene</h2>
          <label>Title <input name="title" required /></label>
          <label>Body <textarea name="body" rows="3"></textarea></label>
          <label><input type="checkbox" name="isEnding" /> Ending scene</label>
          <button type="submit">Add Scene</button>
        </form>

        <section class="scenes-section">
          <h2>Scenes (${scenes.length})</h2>
          ${scenes
            .map(
              (scene) => `
              <article class="card scene-card" data-scene-id="${scene.id}">
                <h3>#${scene.id} ${escapeHtml(scene.title)} ${scene.isEnding ? "(Ending)" : ""}</h3>
                <p>${escapeHtml(scene.body || "")}</p>
                <button type="button" class="delete-scene-btn" data-id="${scene.id}">Delete Scene</button>

                <h4>Outgoing Choices</h4>
                <ul>
                  ${(scene.outgoing ?? [])
                    .map(
                      (c) =>
                        `<li>${escapeHtml(c.label)} → Scene #${c.toSceneId}</li>`,
                    )
                    .join("")}
                </ul>

                <form class="add-choice-form" data-from-id="${scene.id}">
                  <input name="label" placeholder="Choice label" required />
                  <select name="toSceneId" required>
                    <option value="">Target scene...</option>
                    ${scenes
                      .map(
                        (target) =>
                          `<option value="${target.id}">#${target.id} ${escapeHtml(target.title)}</option>`,
                      )
                      .join("")}
                  </select>
                  <button type="submit">Add Choice</button>
                </form>
              </article>
            `,
            )
            .join("")}
        </section>
      `;

      bindEvents(story);
    } catch (err) {
      showError(statusEl, err);
    }
  }

  function bindEvents() {
    const metaForm = contentEl.querySelector("#story-meta-form");
    const metaStatus = contentEl.querySelector("#meta-status");

    metaForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const startVal = metaForm.startSceneId.value;
      try {
        showLoading(metaStatus, "Saving...");
        await apiRequest(`/api/stories/${storyId}`, {
          method: "PATCH",
          body: {
            title: metaForm.title.value.trim(),
            summary: metaForm.summary.value.trim(),
            published: metaForm.published.checked,
            startSceneId: startVal ? Number(startVal) : null,
          },
        });
        clearStatus(metaStatus);
        metaStatus.textContent = "Saved.";
        await loadAndRender();
      } catch (err) {
        showError(metaStatus, err);
      }
    });

    contentEl.querySelector("#delete-story-btn").addEventListener("click", async () => {
      try {
        await apiRequest(`/api/stories/${storyId}`, { method: "DELETE" });
        window.location.hash = "#/";
      } catch (err) {
        showError(metaStatus, err);
      }
    });

    contentEl.querySelector("#create-scene-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const f = e.currentTarget;
      try {
        await apiRequest("/api/scenes", {
          method: "POST",
          body: {
            storyId,
            title: f.title.value.trim(),
            body: f.body.value.trim(),
            isEnding: f.isEnding.checked,
          },
        });
        await loadAndRender();
      } catch (err) {
        showError(statusEl, err);
      }
    });

    contentEl.querySelectorAll(".delete-scene-btn").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const sceneId = Number(btn.dataset.id);
        try {
          await apiRequest(`/api/scenes/${sceneId}`, { method: "DELETE" });
          await loadAndRender();
        } catch (err) {
          showError(statusEl, err);
        }
      });
    });

    contentEl.querySelectorAll(".add-choice-form").forEach((form) => {
      form.addEventListener("submit", async (e) => {
        e.preventDefault();
        const fromId = Number(form.dataset.fromId);
        const label = form.label.value.trim();
        const toSceneId = Number(form.toSceneId.value);
        try {
          await apiRequest(`/api/scenes/${fromId}/choices`, {
            method: "POST",
            body: { label, toSceneId },
          });
          await loadAndRender();
        } catch (err) {
          showError(statusEl, err);
        }
      });
    });
  }

  await loadAndRender();
}

function escapeHtml(str) {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function escapeAttr(str) {
  return escapeHtml(str);
}