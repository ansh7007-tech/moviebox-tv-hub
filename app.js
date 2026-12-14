const TMDB_KEY = "8265bd1679663a7ea12ac168da84d2e8";
const TMDB_BASE = "https://api.themoviedb.org/3";
const IMG_BASE = "https://image.tmdb.org/t/p/w500";

const DEFAULT_PLATFORMS = [
  { name: "Cineby (Free Movies)", icon: "🎬", url: "https://www.cineby.app" },
  { name: "HydraHD (Fast HD)", icon: "⚡", url: "https://hydrahd.com" },
  { name: "Braflix (Hindi & Global)", icon: "🍿", url: "https://www.braflix.ru" },
  { name: "Plex Free Movies & TV", icon: "📺", url: "https://watch.plex.tv" },
  { name: "Pluto TV (Live & Free)", icon: "📡", url: "https://pluto.tv" },
  { name: "HiAnime (Anime)", icon: "🍥", url: "https://hianime.to" },
  { name: "YouTube (Web)", icon: "▶️", url: "https://www.youtube.com/tv" },
  { name: "Live TV / Sports", icon: "⚽", url: "https://thetvapp.to" }
];

function getPlatforms() {
  try {
    const custom = JSON.parse(localStorage.getItem("custom_platforms") || "[]");
    return [...DEFAULT_PLATFORMS, ...custom];
  } catch (e) {
    return DEFAULT_PLATFORMS;
  }
}

let currentSection = "home";
let currentItem = null;

const grid = document.getElementById("grid-container");
const sectionTitle = document.getElementById("section-title");
const searchBox = document.getElementById("search-box");
const searchInput = document.getElementById("search-input");
const playerOverlay = document.getElementById("player-overlay");
const playerFrame = document.getElementById("player-frame");
const playerTitle = document.getElementById("player-title");

// Register Samsung Tizen TV remote keys if running on Tizen
if (window.tizen && tizen.tvinputdevice) {
  try {
    tizen.tvinputdevice.registerKey("MediaPlayPause");
    tizen.tvinputdevice.registerKey("ColorF0Red");
  } catch (e) {}
}

async function fetchTMDB(endpoint) {
  const sep = endpoint.includes("?") ? "&" : "?";
  const res = await fetch(`${TMDB_BASE}${endpoint}${sep}api_key=${TMDB_KEY}`);
  const data = await res.json();
  return data.results || [];
}

function renderMovies(items) {
  grid.innerHTML = "";
  items.forEach((item) => {
    if (!item.poster_path) return;
    const title = item.title || item.name || "Untitled";
    const type = item.media_type === "tv" || item.first_air_date ? "tv" : "movie";
    const card = document.createElement("button");
    card.className = "card focusable";
    card.innerHTML = `
      <img src="${IMG_BASE}${item.poster_path}" alt="${title}" loading="lazy" />
      <div class="card-title">${title}</div>
    `;
    card.onclick = () => openPlayer({ id: item.id, title, type });
    grid.appendChild(card);
  });
}

function renderPlatforms() {
  grid.innerHTML = "";
  getPlatforms().forEach((p) => {
    const card = document.createElement("button");
    card.className = "card platform-card focusable";
    card.innerHTML = `
      <div class="p-icon">${p.icon || "🌐"}</div>
      <div class="p-name">${p.name}</div>
    `;
    card.onclick = () => {
      playerTitle.textContent = p.name;
      playerFrame.src = p.url;
      playerOverlay.classList.remove("hidden");
      document.getElementById("close-player").focus();
    };
    grid.appendChild(card);
  });

  const addCard = document.createElement("button");
  addCard.className = "card platform-card focusable";
  addCard.innerHTML = `
    <div class="p-icon">➕</div>
    <div class="p-name">Add Custom Site</div>
  `;
  addCard.onclick = () => {
    const name = prompt("Site Name (e.g. MySite):");
    if (!name) return;
    const url = prompt("Site URL (e.g. https://example.com):");
    if (!url) return;
    const custom = JSON.parse(localStorage.getItem("custom_platforms") || "[]");
    custom.push({ name, icon: "🌐", url });
    localStorage.setItem("custom_platforms", JSON.stringify(custom));
    renderPlatforms();
  };
  grid.appendChild(addCard);
}

function getEmbedUrl(item, serverNum) {
  const isTv = item.type === "tv";
  if (serverNum === 1) {
    return isTv
      ? `https://vidsrc.xyz/embed/tv/${item.id}/1/1`
      : `https://vidsrc.xyz/embed/movie/${item.id}`;
  }
  if (serverNum === 2) {
    return isTv
      ? `https://embed.su/embed/tv/${item.id}/1/1`
      : `https://embed.su/embed/movie/${item.id}`;
  }
  return isTv
    ? `https://www.2embed.cc/embedtv/${item.id}&s=1&e=1`
    : `https://www.2embed.cc/embed/${item.id}`;
}

function openPlayer(item, serverNum = 1) {
  currentItem = item;
  playerTitle.textContent = item.title;
  document.querySelectorAll(".srv-btn[data-server]").forEach((b) => {
    b.classList.toggle("active", Number(b.dataset.server) === serverNum);
  });
  playerFrame.src = getEmbedUrl(item, serverNum);
  playerOverlay.classList.remove("hidden");
  document.getElementById("close-player").focus();
}

function closePlayer() {
  playerFrame.src = "about:blank";
  playerOverlay.classList.add("hidden");
  currentItem = null;
}

async function loadSection(section) {
  currentSection = section;
  document.querySelectorAll(".nav-btn").forEach((b) => {
    b.classList.toggle("active", b.dataset.section === section);
  });
  searchBox.classList.toggle("hidden", section !== "search");

  if (section === "home") {
    sectionTitle.textContent = "Hindi / Bollywood & Trending";
    const hindi = await fetchTMDB("/discover/movie?with_original_language=hi&sort_by=popularity.desc");
    const trending = await fetchTMDB("/trending/all/week");
    renderMovies([...hindi.slice(0, 10), ...trending.slice(0, 10)]);
  } else if (section === "hindi") {
    sectionTitle.textContent = "Hindi / Bollywood Movies & Series";
    const hindi = await fetchTMDB("/discover/movie?with_original_language=hi&sort_by=popularity.desc");
    renderMovies(hindi);
  } else if (section === "hollywood") {
    sectionTitle.textContent = "Hollywood / English Movies";
    const eng = await fetchTMDB("/discover/movie?with_original_language=en&sort_by=popularity.desc");
    renderMovies(eng);
  } else if (section === "anime") {
    sectionTitle.textContent = "Anime & Cartoons";
    const anime = await fetchTMDB("/discover/tv?with_genres=16&sort_by=popularity.desc");
    renderMovies(anime);
  } else if (section === "platforms") {
    sectionTitle.textContent = "Free Non-Paid Streaming Platforms";
    renderPlatforms();
  } else if (section === "search") {
    sectionTitle.textContent = "Search Movies & Series";
    grid.innerHTML = "";
    searchInput.focus();
  }
}

document.querySelectorAll(".nav-btn").forEach((btn) => {
  btn.onclick = () => loadSection(btn.dataset.section);
});

document.getElementById("search-go").onclick = async () => {
  const q = searchInput.value.trim();
  if (!q) return;
  const results = await fetchTMDB(`/search/multi?query=${encodeURIComponent(q)}`);
  renderMovies(results);
};

document.querySelectorAll(".srv-btn[data-server]").forEach((btn) => {
  btn.onclick = () => {
    if (currentItem) openPlayer(currentItem, Number(btn.dataset.server));
  };
});

document.getElementById("close-player").onclick = closePlayer;

// Tizen Back key (10009) & Escape handling
document.addEventListener("keydown", (e) => {
  if (e.keyCode === 10009 || e.key === "Escape") {
    if (!playerOverlay.classList.contains("hidden")) {
      closePlayer();
    }
  }
});

loadSection("home");
