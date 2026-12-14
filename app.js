const liveBadgeEl = document.getElementById("live-badge");
const liveTextEl = document.getElementById("live-text");
const liveToastEl = document.getElementById("live-toast");

const postModalEl = document.getElementById("post-modal");
const togglePostBtn = document.getElementById("toggle-post-btn");
const closePostBtn = document.getElementById("close-post-btn");
const cancelPostBtn = document.getElementById("cancel-post-btn");
const watchOnlineBtn = document.getElementById("watch-online-btn");
const connectBtn = document.getElementById("connect-btn");

const formEl = document.getElementById("announcement-form");
const titleInput = document.getElementById("title-input");
const categoryInput = document.getElementById("category-input");
const dateInput = document.getElementById("date-input");
const locationInput = document.getElementById("location-input");
const messageInput = document.getElementById("message-input");
const pinInput = document.getElementById("pin-input");
const formStatusEl = document.getElementById("form-status");

const filterButtons = document.querySelectorAll(".filter-pill");
const searchInput = document.getElementById("search-input");
const resultsCountEl = document.getElementById("results-count");
const featuredSlotEl = document.getElementById("featured-slot");
const feedGridEl = document.getElementById("feed-grid");

const statTotalEl = document.getElementById("stat-total");
const statPinnedEl = document.getElementById("stat-pinned");

let announcements = [];
let activeCategory = "All";
let searchQuery = "";
let toastTimer = null;

function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}

function formatDate(isoString) {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function showToast(text) {
  liveToastEl.textContent = text;
  liveToastEl.classList.remove("hidden");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    liveToastEl.classList.add("hidden");
  }, 4500);
}

function openModal() {
  postModalEl.classList.remove("hidden");
  titleInput.focus();
}

function closeModal() {
  postModalEl.classList.add("hidden");
  formStatusEl.textContent = "";
}

function sortAnnouncements(list) {
  return [...list].sort((a, b) => {
    if (b.is_pinned !== a.is_pinned) return b.is_pinned - a.is_pinned;
    return b.id - a.id;
  });
}

function updateStats() {
  statTotalEl.textContent = announcements.length;
  statPinnedEl.textContent = announcements.filter((a) => a.is_pinned).length;
}

function renderFeatured() {
  const featured = announcements.find((a) => Number(a.is_pinned) === 1);
  if (!featured) {
    featuredSlotEl.innerHTML = "";
    return;
  }

  const meta = [featured.event_date, featured.location].filter(Boolean).join(" • ");

  featuredSlotEl.innerHTML = `
    <article class="featured-card">
      <div class="featured-label">Featured • ${escapeHtml(featured.category)}</div>
      <h3>${escapeHtml(featured.title)}</h3>
      ${meta ? `<div class="card-meta">${escapeHtml(meta)}</div>` : ""}
      <p class="card-msg">${escapeHtml(featured.message)}</p>
    </article>
  `;
}

function renderFeed() {
  updateStats();
  renderFeatured();

  const filtered = announcements.filter((item) => {
    const matchesCat = activeCategory === "All" || item.category === activeCategory;
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      !q ||
      item.title.toLowerCase().includes(q) ||
      item.message.toLowerCase().includes(q) ||
      item.location.toLowerCase().includes(q);
    return matchesCat && matchesSearch;
  });

  resultsCountEl.textContent = `Showing ${filtered.length} update${filtered.length === 1 ? "" : "s"}`;

  if (filtered.length === 0) {
    feedGridEl.innerHTML = `<div class="event-card" style="grid-column: 1 / -1;"><p>No updates match your current filter.</p></div>`;
    return;
  }

  feedGridEl.innerHTML = filtered
    .map((item) => {
      const meta = [item.event_date, item.location].filter(Boolean).join(" • ");
      return `
        <article class="event-card">
          <div>
            <div class="card-top">
            <span class="badge-cat badge-${escapeHtml(item.category)}">${escapeHtml(item.category)}</span>              <span class="card-date">${formatDate(item.created_at)}</span>
            </div>
            <h3 class="card-title">${escapeHtml(item.title)}</h3>
            ${meta ? `<div class="card-meta">${escapeHtml(meta)}</div>` : ""}
            <p class="card-msg">${escapeHtml(item.message)}</p>
          </div>
          <div class="card-bottom">
            <span class="pin-label">${Number(item.is_pinned) === 1 ? "Pinned" : ""}</span>
            <button type="button" class="btn-remove" data-delete-id="${item.id}">Remove</button>
          </div>
        </article>
      `;
    })
    .join("");
}

async function loadAnnouncements() {
  const res = await fetch("/announcements");
  if (!res.ok) throw new Error("Failed to load announcements");
  announcements = sortAnnouncements(await res.json());
  renderFeed();
}

togglePostBtn.addEventListener("click", openModal);
closePostBtn.addEventListener("click", closeModal);
cancelPostBtn.addEventListener("click", closeModal);

watchOnlineBtn.addEventListener("click", () => {
  showToast("Sunday livestream opens at 9:00 AM & 11:00 AM.");
});

connectBtn.addEventListener("click", () => {
  document.getElementById("announcements-section").scrollIntoView({ behavior: "smooth" });
});

postModalEl.addEventListener("click", (e) => {
  if (e.target === postModalEl) closeModal();
});

filterButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    filterButtons.forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    activeCategory = btn.dataset.category;
    renderFeed();
  });
});

searchInput.addEventListener("input", (e) => {
  searchQuery = e.target.value.trim();
  renderFeed();
});

formEl.addEventListener("submit", async (e) => {
  e.preventDefault();
  formStatusEl.textContent = "";

  const payload = {
    title: titleInput.value.trim(),
    category: categoryInput.value,
    event_date: dateInput.value.trim(),
    location: locationInput.value.trim(),
    message: messageInput.value.trim(),
    is_pinned: pinInput.checked,
  };

  try {
    const res = await fetch("/announcements", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Could not publish");
    formEl.reset();
    closeModal();
  } catch (err) {
    formStatusEl.textContent = err.message;
  }
});

feedGridEl.addEventListener("click", async (e) => {
  const btn = e.target.closest("button[data-delete-id]");
  if (!btn) return;
  await fetch(`/announcements/${btn.dataset.deleteId}`, { method: "DELETE" });
});

function connectLiveUpdates() {
  const source = new EventSource("/stream");

  source.onopen = () => {
    liveTextEl.textContent = "LIVE";
    liveBadgeEl.classList.remove("offline");
  };

  source.onerror = () => {
    liveTextEl.textContent = "OFFLINE";
    liveBadgeEl.classList.add("offline");
  };

  source.addEventListener("new-announcement", (event) => {
    const item = JSON.parse(event.data);
    if (!announcements.some((a) => a.id === item.id)) {
      announcements = sortAnnouncements([item, ...announcements]);
      renderFeed();
    }
    showToast(`New announcement: ${item.title}`);
  });

  source.addEventListener("deleted-announcement", (event) => {
    const { id } = JSON.parse(event.data);
    announcements = announcements.filter((a) => a.id !== id);
    renderFeed();
  });
}

loadAnnouncements();
connectLiveUpdates();