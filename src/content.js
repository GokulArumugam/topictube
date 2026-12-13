/*
 * TopicTube — content script. Hides YouTube videos that don't match your topics.
 */
(() => {
  const { api, loadSettings, buildMatcher } = globalThis.TopicTube;

  // Top-level "video card" elements across home, search, sidebar, channel pages.
  const CARD_SEL = [
    "ytd-rich-item-renderer", "ytd-video-renderer", "ytd-compact-video-renderer",
    "ytd-grid-video-renderer", "ytd-playlist-renderer", "ytd-compact-playlist-renderer",
    "ytd-radio-renderer", "ytd-compact-radio-renderer", "ytd-reel-item-renderer",
    "ytd-movie-renderer", "yt-lockup-view-model",
    "ytm-shorts-lockup-view-model", "ytm-shorts-lockup-view-model-v2"
  ].join(",");

  // Tried in order; YouTube ships several card designs (and renames classes often).
  const TITLE_SELS = [
    "#video-title", "#video-title-link",
    ".ytLockupMetadataViewModelTitle", ".yt-lockup-metadata-view-model__title",
    ".yt-lockup-metadata-view-model-wiz__title", ".shortsLockupViewModelHostMetadataTitle", "h3"
  ];

  const CHANNEL_SELS = [
    "ytd-channel-name a", "ytd-channel-name #text",
    ".ytContentMetadataViewModelMetadataText", ".yt-content-metadata-view-model__metadata-text",
    ".yt-content-metadata-view-model-wiz__metadata-text"
  ];

  const EXTRA_SEL = ".metadata-snippet-text, #description-text, .metadata-snippet-container";

  // Pages that are the user's own curated lists — never filter there.
  const SKIP_PATHS = [/^\/playlist/, /^\/feed\/(history|playlists|library|you)/];

  let settings = null;
  let judge = null;
  let stats = { shown: 0, hidden: 0 };
  const watchAllowed = new Set(); // video ids the user chose to "watch anyway"

  const text = (el) => (el?.textContent || "").replace(/\s+/g, " ").trim();

  function pageActive() {
    if (!settings?.enabled) return false;
    const p = location.pathname;
    if (SKIP_PATHS.some((re) => re.test(p))) return false;
    if (!settings.filterSearch && p.startsWith("/results")) return false;
    return true;
  }

  const first = (root, sels) => {
    for (const sel of sels) {
      const el = root.querySelector(sel);
      if (el && el.textContent.trim()) return el;
    }
    return null;
  };

  function readCard(card) {
    const tEl = first(card, TITLE_SELS);
    const title = (tEl?.getAttribute("title") || text(tEl) ||
      card.querySelector("a[aria-label]")?.getAttribute("aria-label") || "").trim();
    const channel = text(first(card, CHANNEL_SELS));
    const extra = text(card.querySelector(EXTRA_SEL));
    return { title, channel, extra };
  }

  function processCards() {
    const active = pageActive();
    const next = { shown: 0, hidden: 0 };
    for (const card of document.querySelectorAll(CARD_SEL)) {
      // Nested cards (e.g. lockup inside rich-item) are handled by the outer one.
      if (card.parentElement?.closest(CARD_SEL)) continue;
      if (!active) {
        card.classList.remove("tt-hide");
        delete card.dataset.ttKey;
        continue;
      }
      const info = readCard(card);
      if (!info.title) continue; // not rendered yet; we'll see it again
      const key = `${info.title}|${info.channel}`;
      if (card.dataset.ttKey !== key) {
        // YouTube recycles elements on navigation, so re-judge when the text changes.
        card.dataset.ttKey = key;
        card.classList.toggle("tt-hide", judge(info) === "hide");
      }
      card.classList.contains("tt-hide") ? next.hidden++ : next.shown++;
    }
    stats = next;
    guardWatch(active);
  }

  // ---- Optional: block off-topic watch pages --------------------------------
  let overlay = null;

  function guardWatch(active) {
    const onWatch = location.pathname === "/watch";
    const vid = new URLSearchParams(location.search).get("v");
    if (!active || !settings.guardWatchPage || !onWatch || !vid || watchAllowed.has(vid)) {
      return removeOverlay();
    }
    const meta = document.querySelector("ytd-watch-metadata");
    const title = text(meta?.querySelector("h1"));
    if (!title) return;
    const channel = text(meta.querySelector("ytd-channel-name a"));
    if (judge({ title, channel }) === "show") return removeOverlay();
    showOverlay(vid, title);
  }

  function pauseVideo() {
    const v = document.querySelector("video");
    if (v && !v.paused) v.pause();
  }

  function showOverlay(vid, title) {
    if (overlay?.dataset.vid === vid) return pauseVideo();
    removeOverlay();
    overlay = document.createElement("div");
    overlay.id = "tt-overlay";
    overlay.dataset.vid = vid;
    overlay.innerHTML = `
      <div class="tt-box">
        <div class="tt-h">Off-topic video</div>
        <div class="tt-t"></div>
        <p>This doesn't match your TopicTube topics.</p>
        <div class="tt-btns">
          <button class="tt-back">Go back</button>
          <button class="tt-anyway">Watch anyway</button>
        </div>
      </div>`;
    overlay.querySelector(".tt-t").textContent = title;
    overlay.querySelector(".tt-back").onclick = () =>
      history.length > 1 ? history.back() : (location.href = "/");
    overlay.querySelector(".tt-anyway").onclick = () => {
      watchAllowed.add(vid);
      removeOverlay();
      document.querySelector("video")?.play();
    };
    document.documentElement.appendChild(overlay);
    document.addEventListener("play", pauseVideo, true);
    pauseVideo();
  }

  function removeOverlay() {
    if (!overlay) return;
    overlay.remove();
    overlay = null;
    document.removeEventListener("play", pauseVideo, true);
  }

  // ---- Scheduling -----------------------------------------------------------
  let scheduled = false;
  function schedule() {
    if (scheduled || !settings) return;
    scheduled = true;
    setTimeout(() => {
      scheduled = false;
      processCards();
    }, 60);
  }

  function applyRootClasses() {
    const root = document.documentElement;
    const on = pageActive();
    root.classList.toggle("tt-on", on);
    root.classList.toggle("tt-noshorts", on && settings.hideShorts);
    root.classList.toggle("tt-dimmode", on && settings.dimInsteadOfHide);
  }

  function rejudgeAll() {
    for (const el of document.querySelectorAll("[data-tt-key]")) delete el.dataset.ttKey;
    applyRootClasses();
    processCards();
  }

  async function init() {
    settings = await loadSettings();
    judge = buildMatcher(settings);
    applyRootClasses();

    new MutationObserver(schedule).observe(document.documentElement, { childList: true, subtree: true });
    // SPA navigation: page type may change (e.g. into /playlist).
    document.addEventListener("yt-navigate-finish", () => { applyRootClasses(); schedule(); });
    // Safety net for in-place text updates the observer can miss.
    setInterval(schedule, 2000);
    schedule();

    api.storage.onChanged.addListener((changes, area) => {
      if (area !== "local" || !changes.settings) return;
      settings = { ...settings, ...changes.settings.newValue };
      judge = buildMatcher(settings);
      rejudgeAll();
    });

    api.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
      if (msg?.type === "tt:stats") {
        sendResponse({ ...stats, active: pageActive() });
      }
    });
  }

  init();
})();
