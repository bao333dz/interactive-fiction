import { apiRequest, showLoading, showError, clearStatus } from "../api.js";

export async function renderStoryList(container) {
  container.innerHTML = `
    <section class="story-list-view">
      <h1>Interactive Fiction</h1>

      <form id="create-story-form" class="card">
        <h2>Create New Story</h2>
        <label>
          Title
          <input type="text" name="title" required placeholder="e.g. Night at the Lighthouse" />
        </label>
        <label>
          Summary
          <textarea name="summary" rows="2" placeholder="Short description..."></textarea>
        </label>
        <button type="submit">Create Story</button>
        <p id="create-story-status" role="status"></p>
      </form>

      <section class="existing-stories-section" aria-labelledby="existing-stories-heading">
        <h2 id="existing-stories-heading">Browse Existing Stories</h2>
        <p>Choose <strong>Play</strong> on a story below to begin, or choose <strong>Edit</strong> to see how it is made.</p>
      </section>
      <div id="stories-status" role="status">Loading stories...</div>
      <ul id="stories-container" class="story-list"></ul>
    </section>
  `;

  const form = container.querySelector("#create-story-form");
  const createStatus = container.querySelector("#create-story-status");
  const statusEl = container.querySelector("#stories-status");
  const listEl = container.querySelector("#stories-container");

  async function loadStories() {
    showLoading(statusEl, "Loading stories...");
    listEl.innerHTML = "";
    try {
      const data = await apiRequest("/api/stories");
      const items = data.items || [];
      if (items.length === 0) {
        clearStatus(statusEl);
        statusEl.textContent = "No stories yet. Create one above!";
        return;
      }
      clearStatus(statusEl);
      listEl.innerHTML = renderStoryListItems(items);
    } catch (err) {
      showError(statusEl, err);
    }
  }

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const submitBtn = form.querySelector("button[type='submit']");
    const title = form.title.value.trim();
    const summary = form.summary.value.trim();

    if (!title) {
      showError(createStatus, "Title is required.");
      return;
    }

    submitBtn.disabled = true;
    showLoading(createStatus, "Creating...");
    try {
      const data = await apiRequest("/api/stories", {
        method: "POST",
        body: { title, summary },
      });
      form.reset();
      clearStatus(createStatus);
      createStatus.textContent = `Created "${data.title}".`;
      await loadStories();
    } catch (err) {
      showError(createStatus, err);
    } finally {
      submitBtn.disabled = false;
    }
  });

  await loadStories();
}

export function renderStoryListItems(items) {
  return items
    .map(
      (story, index) => `
          <li class="story-item card">
            <div>
              <small>Story #${items.length - index}</small>
              <h3>${escapeHtml(story.title)}</h3>
              <p>${escapeHtml(story.summary || "No summary.")}</p>
              <small>
                Scenes: ${story._count?.scenes ?? 0} |
                Status: ${story.published ? "Published" : "Draft"}
              </small>
            </div>
            <div class="story-actions">
              <a href="#/stories/${story.id}/edit">Edit</a>
              ${
                story.startSceneId
                  ? `<a href="#/stories/${story.id}/play">Play</a>`
                  : `<span aria-disabled="true">${
                      story._count?.scenes > 0
                        ? "Choose a start scene to enable Play"
                        : "Add a scene to enable Play"
                    }</span>`
              }
            </div>
          </li>
        `,
    )
    .join("");
}

function escapeHtml(str) {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}