const STORAGE_KEY = "bayaoas_church_static_v1";

const DEFAULT_ANNOUNCEMENTS = [
  {
    id: 1,
    title: "Sunday Worship & Holy Communion",
    category: "Worship",
    event_date: "Every First Sunday • 10:00 AM - 12:00 PM",
    location: "Main Sanctuary",
    message:
      "Join our church family as we gather around the Lord's Table in worship, prayer, and the preaching of God's Word. Fellowship lunch follows after service.",
    is_pinned: 1,
    created_at: new Date().toISOString(),
  },
  {
    id: 2,
    title: "Nazarene Youth International (NYI) Friday Night",
    category: "Youth",
    event_date: "Friday • 6:30 PM",
    location: "Fellowship Hall",
    message:
      "All high school, college, and young adults are invited for acoustic worship, interactive Bible study, and fellowship games. Bring a friend!",
    is_pinned: 0,
    created_at: new Date().toISOString(),
  },
  {
    id: 3,
    title: "Bayaoas Community Compassion & Feeding Outreach",
    category: "Outreach",
    event_date: "Saturday • 8:00 AM",
    location: "Bayaoas Church & Neighborhood",
    message:
      "Volunteers are welcome to help pack food parcels and bless local families in our community. Sign up after Sunday service.",
    is_pinned: 0,
    created_at: new Date().toISOString(),
  },
  {
    id: 4,
    title: "Midweek Hour of Prayer & Intercession",
    category: "Prayer",
    event_date: "Wednesday • 7:00 PM",
    location: "Camantiles / Main Sanctuary",
    message:
      "Come lift up our families, church ministries, students, and community needs together in midweek prayer.",
    is_pinned: 0,
    created_at: new Date().toISOString(),
  },
];

const liveBadgeEl = document.getElementById("live-badge");
const liveTextEl = document.getElementById("live-text");
const liveToastEl = document.getElementById("live-toast");

const postModalEl = document.getElementById("post-modal");
const togglePostBtn = document.getElementById("toggle-post-btn");
const closePostBtn = document.getElementById("close-post-btn");
const cancelPostBtn = document.getElementById("cancel-post-btn");
const watchOnlineBtn = document.getElementById("watch-online-btn");
const connectBtn = document.getElementById("connect-btn");
const visitConnectBtn = document.getElementById("visit-connect-btn");
const resetDemoBtn = document.getElementById("reset-demo-btn");

const connectModalEl = document.getElementById("connect-modal");
const closeConnectBtn = document.getElementById("close-connect-btn");
const cancelConnectBtn = document.getElementById("cancel-connect-btn");
const connectFormEl = document.getElementById("connect-form");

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
  div.textContent = text ?? "";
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
  if (!liveToastEl) return;
  liveToastEl.textContent = text;
  liveToastEl.classList.remove("hidden");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    liveToastEl.classList.add("hidden");
  }, 4000);
}

function openModal() {
  if (!postModalEl) return;
  postModalEl.classList.remove("hidden");
  titleInput?.focus();
}

function closeModal() {
  if (!postModalEl) return;
  postModalEl.classList.add("hidden");
  if (formStatusEl) formStatusEl.textContent = "";
}

function saveToStorage(list) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  } catch {
    // Ignore storage restrictions
  }
}

function sortAnnouncements(list) {
  return [...list].sort((a, b) => {
    if (Number(b.is_pinned) !== Number(a.is_pinned)) {
      return Number(b.is_pinned) - Number(a.is_pinned);
    }
    return b.id - a.id;
  });
}

function updateStats() {
  if (statTotalEl) statTotalEl.textContent = announcements.length;
  if (statPinnedEl) {
    statPinnedEl.textContent = announcements.filter((a) => Number(a.is_pinned) === 1).length;
  }
}

function renderFeatured() {
  if (!featuredSlotEl) return;
  const featured = announcements.find((a) => Number(a.is_pinned) === 1);
  if (!featured) {
    featuredSlotEl.innerHTML = "";
    return;
  }

  const meta = [featured.event_date, featured.location].filter(Boolean).join(" • ");

  featuredSlotEl.innerHTML = `
    <article class="featured-banner featured-card">
      <div class="featured-label">Featured • ${escapeHtml(featured.category)}</div>
      <h3>${escapeHtml(featured.title)}</h3>
      ${meta ? `<div class="card-meta event-sub">${escapeHtml(meta)}</div>` : ""}
      <p class="card-msg event-body">${escapeHtml(featured.message)}</p>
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
      (item.location || "").toLowerCase().includes(q);
    return matchesCat && matchesSearch;
  });

  if (resultsCountEl) {
    resultsCountEl.textContent = `Showing ${filtered.length} update${filtered.length === 1 ? "" : "s"}`;
  }

  if (!feedGridEl) return;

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
            <div class="card-top card-meta-top">
              <span class="badge-cat badge-${escapeHtml(item.category)}">${escapeHtml(item.category)}</span>
              <span class="card-date">${formatDate(item.created_at)}</span>
            </div>
            <h3 class="card-title">${escapeHtml(item.title)}</h3>
            ${meta ? `<div class="card-meta event-sub">${escapeHtml(meta)}</div>` : ""}
            <p class="card-msg event-body">${escapeHtml(item.message)}</p>
          </div>
          <div class="card-bottom card-actions">
            <span class="pin-label">${Number(item.is_pinned) === 1 ? "Pinned" : ""}</span>
            <button type="button" class="btn-remove mini-btn" data-delete-id="${item.id}">Remove</button>
          </div>
        </article>
      `;
    })
    .join("");
}

function loadAnnouncements() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        announcements = sortAnnouncements(parsed);
        renderFeed();
        return;
      }
    }
  } catch {
    // Fallback to defaults
  }

  announcements = sortAnnouncements(DEFAULT_ANNOUNCEMENTS);
  saveToStorage(announcements);
  renderFeed();
}

togglePostBtn?.addEventListener("click", openModal);
closePostBtn?.addEventListener("click", closeModal);
cancelPostBtn?.addEventListener("click", closeModal);

watchOnlineBtn?.addEventListener("click", () => {
  showToast("Sunday worship opens at 10:00 AM - 12:00 PM.");
});

connectBtn?.addEventListener("click", () => {
  if (connectModalEl) {
    connectModalEl.classList.remove("hidden");
  } else {
    document.getElementById("announcements-section")?.scrollIntoView({ behavior: "smooth" });
  }
});

visitConnectBtn?.addEventListener("click", () => {
  connectModalEl?.classList.remove("hidden");
});

closeConnectBtn?.addEventListener("click", () => connectModalEl?.classList.add("hidden"));
cancelConnectBtn?.addEventListener("click", () => connectModalEl?.classList.add("hidden"));

connectFormEl?.addEventListener("submit", (e) => {
  e.preventDefault();
  const name = document.getElementById("visitor-name")?.value.trim();
  connectFormEl.reset();
  connectModalEl?.classList.add("hidden");
  showToast(`Thank you, ${name || "friend"}! Your message has been received.`);
});

postModalEl?.addEventListener("click", (e) => {
  if (e.target === postModalEl) closeModal();
});

filterButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    filterButtons.forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    activeCategory = btn.dataset.category || "All";
    renderFeed();
  });
});

searchInput?.addEventListener("input", (e) => {
  searchQuery = e.target.value.trim();
  renderFeed();
});

formEl?.addEventListener("submit", (e) => {
  e.preventDefault();
  if (formStatusEl) formStatusEl.textContent = "";

  const title = titleInput?.value.trim() || "";
  const category = categoryInput?.value || "Announcement";
  const eventDate = dateInput?.value.trim() || "";
  const location = locationInput?.value.trim() || "Bayaoas Church";
  const message = messageInput?.value.trim() || "";
  const isPinned = pinInput?.checked ? 1 : 0;

  if (!title || !message) {
    if (formStatusEl) formStatusEl.textContent = "Please fill in Title and Details.";
    return;
  }

  if (isPinned === 1) {
    announcements = announcements.map((a) => ({ ...a, is_pinned: 0 }));
  }

  const newItem = {
    id: Date.now(),
    title,
    category,
    event_date: eventDate,
    location,
    message,
    is_pinned: isPinned,
    created_at: new Date().toISOString(),
  };

  announcements = sortAnnouncements([newItem, ...announcements]);
  saveToStorage(announcements);
  renderFeed();

  formEl.reset();
  closeModal();
  showToast(`Published: ${newItem.title}`);
});

feedGridEl?.addEventListener("click", (e) => {
  const btn = e.target.closest("button[data-delete-id]");
  if (!btn) return;
  const id = Number(btn.dataset.deleteId);
  announcements = announcements.filter((a) => a.id !== id);
  saveToStorage(announcements);
  renderFeed();
  showToast("Announcement removed.");
});

resetDemoBtn?.addEventListener("click", () => {
  announcements = sortAnnouncements(DEFAULT_ANNOUNCEMENTS);
  saveToStorage(announcements);
  activeCategory = "All";
  searchQuery = "";
  if (searchInput) searchInput.value = "";
  filterButtons.forEach((b) => b.classList.toggle("active", b.dataset.category === "All"));
  renderFeed();
  showToast("Sample church bulletin restored.");
});

if (liveTextEl) liveTextEl.textContent = "BULLETIN";
liveBadgeEl?.classList.remove("offline");

loadAnnouncements();

// Hero Image Slider (Add new filenames from your Images/ folder here)
const HERO_IMAGES = [
  {
    src: "./Images/HomeImage1.jpg",
    alt: "Bayaoas Church of the Nazarene sanctuary and congregation",
  },
  {
    src: "./Images/HomeImage2.jpg",
    alt: "Sunday worship and fellowship at Bayaoas Church",
  },
  {
    src: "./Images/HomeImage3.png",
    alt: "Bayaoas Church community ministry",
  },
  {
      src: "./Images/HomeImage4.jpg",
    alt: "Bayaoas Church community ministry",
  },
];

let currentSlide = 0;
const heroImgEl = document.getElementById("hero-slide-img");
const heroPrevBtn = document.getElementById("hero-prev-btn");
const heroNextBtn = document.getElementById("hero-next-btn");
const heroDotsEl = document.getElementById("hero-dots");

function renderHeroDots() {
  if (!heroDotsEl) return;
  heroDotsEl.innerHTML = HERO_IMAGES.map(
    (_, idx) =>
      `<button type="button" class="hero-dot ${idx === currentSlide ? "active" : ""}" data-slide="${idx}" aria-label="Show photo ${idx + 1}"></button>`
  ).join("");
}

function goToSlide(index) {
  if (!heroImgEl || HERO_IMAGES.length === 0) return;
  currentSlide = (index + HERO_IMAGES.length) % HERO_IMAGES.length;
  const nextPhoto = HERO_IMAGES[currentSlide];

  heroImgEl.classList.add("is-fading");
  setTimeout(() => {
    heroImgEl.src = nextPhoto.src;
    heroImgEl.alt = nextPhoto.alt;
    heroImgEl.classList.remove("is-fading");
  }, 150);

  renderHeroDots();
}

heroPrevBtn?.addEventListener("click", () => goToSlide(currentSlide - 1));
heroNextBtn?.addEventListener("click", () => goToSlide(currentSlide + 1));

heroDotsEl?.addEventListener("click", (e) => {
  const dot = e.target.closest("[data-slide]");
  if (!dot) return;
  goToSlide(Number(dot.dataset.slide));
});

// Keyboard Left/Right Arrow Support
document.addEventListener("keydown", (e) => {
  if (e.target.matches("input, textarea, select")) return;
  if (e.key === "ArrowLeft") goToSlide(currentSlide - 1);
  if (e.key === "ArrowRight") goToSlide(currentSlide + 1);
});

renderHeroDots();

const ADMIN_SESSION_KEY = "bayaoas_admin_unlocked_v1";
const ADMIN_PIN = "2026"; // Demo gate only (visible in client JS on GitHub Pages)

const adminToggleBtn = document.getElementById("admin-toggle-btn");
const connectStatusEl = document.getElementById("connect-status");
const connectSubmitBtn = document.getElementById("connect-submit-btn");

function isAdminUnlocked() {
  try {
    return sessionStorage.getItem(ADMIN_SESSION_KEY) === "1";
  } catch {
    return false;
  }
}

function syncAdminUI() {
  const unlocked = isAdminUnlocked();
  document.body.classList.toggle("admin-enabled", unlocked);

  if (adminToggleBtn) {
    adminToggleBtn.textContent = unlocked ? "Admin Mode: On (Lock)" : "Admin Mode: Off";
  }

  if (!unlocked && postModalEl && !postModalEl.classList.contains("hidden")) {
    closeModal();
  }
}

adminToggleBtn?.addEventListener("click", () => {
  if (isAdminUnlocked()) {
    sessionStorage.removeItem(ADMIN_SESSION_KEY);
    syncAdminUI();
    showToast("Admin Mode locked. Bulletin is now read-only.");
    return;
  }

  const enteredPin = window.prompt("Enter church admin PIN to unlock bulletin posting:");
  if (enteredPin === null) return;

  if (enteredPin.trim() === ADMIN_PIN) {
    sessionStorage.setItem(ADMIN_SESSION_KEY, "1");
    syncAdminUI();
    showToast("Admin Mode unlocked for this browser tab.");
  } else {
    showToast("Incorrect admin PIN.");
  }
});

togglePostBtn?.addEventListener("click", () => {
  if (!isAdminUnlocked()) {
    showToast("Turn on Admin Mode in the footer to post updates.");
    return;
  }
  openModal();
});

connectFormEl?.addEventListener("submit", async (e) => {
  e.preventDefault();
  if (connectStatusEl) connectStatusEl.textContent = "Sending...";
  if (connectSubmitBtn) connectSubmitBtn.disabled = true;

  const formData = new FormData(connectFormEl);
  const accessKey = String(formData.get("access_key") || "").trim();

  try {
    if (!accessKey || accessKey === "YOUR_WEB3FORMS_ACCESS_KEY") {
      throw new Error("Add your Web3Forms access key in index.html to enable email delivery.");
    }

    const res = await fetch("https://api.web3forms.com/submit", {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(Object.fromEntries(formData.entries())),
    });
    const data = await res.json();

    if (!res.ok || !data.success) {
      throw new Error(data.message || "Could not send your request.");
    }

    const visitorName = String(formData.get("name") || "friend").trim();
    connectFormEl.reset();
    if (connectStatusEl) connectStatusEl.textContent = "";
    connectModalEl?.classList.add("hidden");
    showToast(`Thank you, ${visitorName}! Your prayer request was emailed to the church.`);
  } catch (err) {
    if (connectStatusEl) {
      connectStatusEl.textContent = err.message || "Unable to send right now.";
    }
  } finally {
    if (connectSubmitBtn) connectSubmitBtn.disabled = false;
  }
});

// Initialize Admin Mode state on load
syncAdminUI();
