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
      <form id="story-filters" class="story-filters">
        <label>
          Search stories
          <input type="search" name="q" placeholder="Search titles and summaries" />
        </label>
        <label>
          Publication status
          <select name="published">
            <option value="">All stories</option>
            <option value="true">Published</option>
            <option value="false">Drafts</option>
          </select>
        </label>
        <label>
          Stories per page
          <select name="perPage">
            <option value="5">5</option>
            <option value="10" selected>10</option>
            <option value="25">25</option>
            <option value="50">50</option>
          </select>
        </label>
        <button type="submit">Search</button>
      </form>
      <div id="stories-status" role="status">Loading stories...</div>
      <ul id="stories-container" class="story-list"></ul>
      <nav id="story-pagination" class="story-pagination" aria-label="Story list pages" hidden>
        <button type="button" id="previous-page-btn">Previous</button>
        <span id="pagination-label"></span>
        <button type="button" id="next-page-btn">Next</button>
      </nav>
    </section>
  `;

  const form = container.querySelector("#create-story-form");
  const createStatus = container.querySelector("#create-story-status");
  const statusEl = container.querySelector("#stories-status");
  const listEl = container.querySelector("#stories-container");
  const filtersForm = container.querySelector("#story-filters");
  const paginationEl = container.querySelector("#story-pagination");
  const paginationLabel = container.querySelector("#pagination-label");
  const previousPageButton = container.querySelector("#previous-page-btn");
  const nextPageButton = container.querySelector("#next-page-btn");
  let page = 1;
  let perPage = Number(filtersForm.elements.perPage.value);

  async function loadStories() {
    showLoading(statusEl, "Loading stories...");
    listEl.innerHTML = "";
    try {
      const params = new URLSearchParams({
        page: String(page),
        perPage: String(perPage),
      });
      const query = filtersForm.elements.q.value.trim();
      const published = filtersForm.elements.published.value;
      if (query) params.set("q", query);
      if (published) params.set("published", published);

      const data = await apiRequest(`/api/stories?${params}`);
      const items = data.items || [];
      const pagination = data.pagination;
      if (items.length === 0) {
        clearStatus(statusEl);
        statusEl.textContent = query || published
          ? "No stories match those filters."
          : "No stories yet. Create one above!";
        paginationEl.hidden = true;
        return;
      }
      clearStatus(statusEl);
      listEl.innerHTML = renderStoryListItems(items, pagination);
      paginationEl.hidden = pagination.totalPages <= 1;
      paginationLabel.textContent =
        `Page ${pagination.page} of ${pagination.totalPages} · ${pagination.totalItems} stories`;
      previousPageButton.disabled = pagination.page <= 1;
      nextPageButton.disabled = pagination.page >= pagination.totalPages;
    } catch (err) {
      showError(statusEl, err);
      paginationEl.hidden = true;
    }
  }

  filtersForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    page = 1;
    perPage = Number(filtersForm.elements.perPage.value);
    await loadStories();
  });

  previousPageButton.addEventListener("click", async () => {
    if (page > 1) {
      page -= 1;
      await loadStories();
    }
  });

  nextPageButton.addEventListener("click", async () => {
    page += 1;
    await loadStories();
  });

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

export function renderStoryListItems(items, pagination = null) {
  return items
    .map(
      (story, index) => `
          <li class="story-item card">
            <div>
              <small>Story #${
                pagination
                  ? pagination.totalItems - (pagination.page - 1) * pagination.perPage - index
                  : items.length - index
              }</small>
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