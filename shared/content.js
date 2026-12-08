(() => {
  const FALLBACK_SPEED = 1.5;
  const FALLBACK_SHORTS_SPEED = 1.0;
  const HIDE_DEFAULTS = {
    hideShortsFeed: false,
    hideShortsButton: false,
    hideShortsTab: false,
    hidePostsImages: false,
    hidePostsPolls: false,
    hidePostsText: false,
    hidePostsTab: false
  };
  const HIDE_KEYS = Object.keys(HIDE_DEFAULTS);
  const POST_TAB_TITLES = new Set([
    "posts", "community", "публикации", "сообщество", "beiträge", "publicaciones",
    "publicações", "pubblicazioni", "posty", "příspěvky", "gönderiler", "投稿",
    "게시물", "帖子", "貼文", "postingan", "पोस्ट", "المشاركات", "inlägg",
    "innlegg", "opslag", "julkaisut", "berichten"
  ]);

  let defaultSpeed = FALLBACK_SPEED;
  let shortsDefaultSpeed = FALLBACK_SHORTS_SPEED;
  let pageSpeeds = {};
  let hideSettings = { ...HIDE_DEFAULTS };
  let lastUrl = "";
  let enforceUntil = 0;
  let hideScanScheduled = false;

  const hookedVideos = new WeakSet();
  const adState = new WeakMap();

  const HIDE_CSS = `
    html[data-yt-hide-shorts-feed="1"] ytd-rich-section-renderer:has(ytd-rich-shelf-renderer[is-shorts]),
    html[data-yt-hide-shorts-feed="1"] ytd-rich-shelf-renderer[is-shorts],
    html[data-yt-hide-shorts-feed="1"] ytd-reel-shelf-renderer,
    html[data-yt-hide-shorts-feed="1"] ytm-reel-shelf-renderer,
    html[data-yt-hide-shorts-feed="1"] ytm-rich-section-renderer:has(ytm-shorts-lockup-view-model),
    html[data-yt-hide-shorts-feed="1"] ytm-rich-section-renderer:has(ytm-shorts-lockup-view-model-v2),
    html[data-yt-hide-shorts-feed="1"] ytm-rich-section-renderer:has(a[href^="/shorts/"]),
    html[data-yt-hide-shorts-feed="1"] grid-shelf-view-model:has(ytm-shorts-lockup-view-model),
    html[data-yt-hide-shorts-feed="1"] grid-shelf-view-model:has(ytm-shorts-lockup-view-model-v2),
    html[data-yt-hide-shorts-feed="1"] grid-shelf-view-model:has(a[href^="/shorts/"]),
    html[data-yt-hide-shorts-feed="1"] ytd-rich-item-renderer:has(a[href^="/shorts/"]),
    html[data-yt-hide-shorts-feed="1"] ytd-rich-item-renderer:has(ytm-shorts-lockup-view-model),
    html[data-yt-hide-shorts-feed="1"] ytd-rich-item-renderer:has(ytm-shorts-lockup-view-model-v2),
    html[data-yt-hide-shorts-feed="1"] ytd-video-renderer:has(a[href^="/shorts/"]),
    html[data-yt-hide-shorts-feed="1"] ytd-grid-video-renderer:has(a[href^="/shorts/"]),
    html[data-yt-hide-shorts-feed="1"] ytd-compact-video-renderer:has(a[href^="/shorts/"]),
    html[data-yt-hide-shorts-feed="1"] yt-lockup-view-model:has(a[href^="/shorts/"]),
    html[data-yt-hide-shorts-feed="1"] ytd-reel-item-renderer,
    html[data-yt-hide-shorts-feed="1"] ytm-reel-item-renderer,
    html[data-yt-hide-shorts-feed="1"] ytm-shorts-lockup-view-model,
    html[data-yt-hide-shorts-feed="1"] ytm-shorts-lockup-view-model-v2,
    html[data-yt-hide-shorts-feed="1"] ytm-rich-item-renderer:has(a[href^="/shorts/"]),
    html[data-yt-hide-shorts-feed="1"] ytm-video-with-context-renderer:has(a[href^="/shorts/"]),
    html[data-yt-hide-shorts-feed="1"] ytm-compact-video-renderer:has(a[href^="/shorts/"]),
    html[data-yt-hide-shorts-feed="1"] ytm-grid-video-renderer:has(a[href^="/shorts/"]),
    html[data-yt-hide-shorts-feed="1"] ytm-lockup-view-model:has(a[href^="/shorts/"]),
    html[data-yt-hide-shorts-feed="1"] ytd-notification-renderer:has(a[href^="/shorts/"]),
    html[data-yt-hide-shorts-button="1"] ytd-guide-entry-renderer:has(a[title="Shorts"]),
    html[data-yt-hide-shorts-button="1"] ytd-guide-entry-renderer:has(a[href="/shorts"]),
    html[data-yt-hide-shorts-button="1"] ytd-mini-guide-entry-renderer:has(a[title="Shorts"]),
    html[data-yt-hide-shorts-button="1"] ytd-mini-guide-entry-renderer:has(a[href="/shorts"]),
    html[data-yt-hide-shorts-button="1"] ytd-mini-guide-entry-renderer[aria-label="Shorts"],
    html[data-yt-hide-shorts-button="1"] ytm-pivot-bar-item-renderer:has(.pivot-shorts),
    html[data-yt-hide-shorts-button="1"] ytm-pivot-bar-item-renderer:has(a[href="/shorts"]),
    html[data-yt-hide-shorts-tab="1"] yt-tab-shape[tab-title="Shorts"],
    html[data-yt-hide-shorts-tab="1"] yt-tab-shape:has(a[href$="/shorts"]),
    html[data-yt-hide-shorts-tab="1"] tp-yt-paper-tab:has(a[href$="/shorts"]),
    html[data-yt-hide-shorts-tab="1"] .single-column-browse-results-tabs > a[href$="/shorts"],
    html[data-yt-hide-shorts-tab="1"] a[role="tab"][href$="/shorts"],
    html[data-yt-hide-posts-tab="1"] [data-yt-hide-posts-tab="1"],
    html[data-yt-hide-posts-tab="1"] yt-tab-shape:has(a[href$="/posts"]),
    html[data-yt-hide-posts-tab="1"] yt-tab-shape:has(a[href$="/community"]),
    html[data-yt-hide-posts-tab="1"] .single-column-browse-results-tabs > a[href$="/posts"],
    html[data-yt-hide-posts-tab="1"] .single-column-browse-results-tabs > a[href$="/community"],
    html[data-yt-hide-posts-tab="1"] a[role="tab"][href$="/posts"],
    html[data-yt-hide-posts-tab="1"] a[role="tab"][href$="/community"],
    html[data-yt-hide-posts-images="1"] ytd-rich-item-renderer:has(ytd-backstage-image-renderer:not([hidden]):not([disable-upgrade])),
    html[data-yt-hide-posts-images="1"] ytd-rich-item-renderer:has(ytd-post-multi-image-renderer:not([hidden]):not([disable-upgrade])),
    html[data-yt-hide-posts-images="1"] ytd-backstage-post-thread-renderer:has(ytd-backstage-image-renderer:not([hidden]):not([disable-upgrade])),
    html[data-yt-hide-posts-images="1"] ytd-backstage-post-thread-renderer:has(ytd-post-multi-image-renderer:not([hidden]):not([disable-upgrade])),
    html[data-yt-hide-posts-images="1"] [data-yt-post-kind="image"],
    html[data-yt-hide-posts-polls="1"] ytd-rich-item-renderer:has(ytd-backstage-poll-renderer:not([hidden]):not([disable-upgrade])),
    html[data-yt-hide-posts-polls="1"] ytd-rich-item-renderer:has(ytd-backstage-quiz-renderer:not([hidden]):not([disable-upgrade])),
    html[data-yt-hide-posts-polls="1"] ytd-backstage-post-thread-renderer:has(ytd-backstage-poll-renderer:not([hidden]):not([disable-upgrade])),
    html[data-yt-hide-posts-polls="1"] ytd-backstage-post-thread-renderer:has(ytd-backstage-quiz-renderer:not([hidden]):not([disable-upgrade])),
    html[data-yt-hide-posts-polls="1"] [data-yt-post-kind="poll"],
    html[data-yt-hide-posts-text="1"] [data-yt-post-kind="text"],
    html[data-yt-hide-posts-images="1"][data-yt-hide-posts-polls="1"][data-yt-hide-posts-text="1"] ytd-rich-section-renderer:has(ytd-post-renderer, ytd-backstage-post-renderer, ytd-backstage-post-thread-renderer),
    html[data-yt-hide-posts-images="1"][data-yt-hide-posts-polls="1"][data-yt-hide-posts-text="1"] ytm-rich-section-renderer:has(ytm-post-renderer, ytm-backstage-post-renderer),
    ytd-browse[page-subtype="subscriptions"] ytd-rich-section-renderer:has(ytd-rich-shelf-renderer:not([is-shorts])):not(:has(ytd-post-renderer, ytd-backstage-post-renderer, ytd-backstage-post-thread-renderer)),
    [data-yt-empty-post-shelf="1"] {
      display: none !important;
    }
  `;

  function ensureHideStyle() {
    if (document.getElementById("yt-speed-hide-style")) return;
    const parent = document.head || document.documentElement;
    if (!parent) return;
    const style = document.createElement("style");
    style.id = "yt-speed-hide-style";
    style.textContent = HIDE_CSS;
    parent.appendChild(style);
  }

  function applyHideAttributes() {
    const root = document.documentElement;
    if (!root) return;
    ensureHideStyle();
    const map = {
      hideShortsFeed: "data-yt-hide-shorts-feed",
      hideShortsButton: "data-yt-hide-shorts-button",
      hideShortsTab: "data-yt-hide-shorts-tab",
      hidePostsImages: "data-yt-hide-posts-images",
      hidePostsPolls: "data-yt-hide-posts-polls",
      hidePostsText: "data-yt-hide-posts-text",
      hidePostsTab: "data-yt-hide-posts-tab"
    };
    for (const [key, attr] of Object.entries(map)) {
      if (hideSettings[key]) {
        root.setAttribute(attr, "1");
      } else {
        root.removeAttribute(attr);
      }
    }
  }

  function classifyPost(post) {
    if (
      post.querySelector(
        'ytd-backstage-poll-renderer:not([hidden]):not([disable-upgrade]), ytd-backstage-quiz-renderer:not([hidden]):not([disable-upgrade]), ytm-backstage-poll-renderer:not([hidden]), ytm-backstage-quiz-renderer:not([hidden]), .backstage-poll, [role="radiogroup"]'
      )
    ) {
      return "poll";
    }
    const hasImageRenderer = post.querySelector(
      "ytd-backstage-image-renderer:not([hidden]):not([disable-upgrade]), ytd-post-multi-image-renderer:not([hidden]):not([disable-upgrade]), ytm-backstage-image-renderer:not([hidden]), ytm-post-multi-image-renderer:not([hidden]), #image-attachment:not([hidden]) img"
    );
    if (hasImageRenderer) {
      return "image";
    }
    const imgs = post.querySelectorAll("img");
    for (const img of imgs) {
      if (
        img.closest(
          "#author-thumbnail, .post-header, ytm-profile-icon, .channel-thumbnail, .author-thumbnail, ytd-video-renderer, ytm-video-with-context-renderer, ytd-playlist-renderer"
        )
      ) {
        continue;
      }
      if (
        img.closest(
          "#content-attachment, #post-attachment, .post-attachment, .backstage-post-attachment, .post-media, [class*='image']"
        ) ||
        img.clientWidth > 64 ||
        img.naturalWidth > 64
      ) {
        return "image";
      }
    }
    return "text";
  }

  function isPostKindHidden(kind) {
    return (
      (kind === "image" && hideSettings.hidePostsImages) ||
      (kind === "poll" && hideSettings.hidePostsPolls) ||
      (kind === "text" && hideSettings.hidePostsText)
    );
  }

  function scanHideTargets() {
    hideScanScheduled = false;

    if (hideSettings.hidePostsTab) {
      document
        .querySelectorAll(
          "yt-tab-group-shape yt-tab-shape, tp-yt-paper-tabs tp-yt-paper-tab, .single-column-browse-results-tabs > a, ytm-browse [role='tab']"
        )
        .forEach((tab) => {
          const title = (tab.getAttribute("tab-title") || tab.textContent || "")
            .trim()
            .toLowerCase();
          const hasPostHref =
            tab.matches('a[href$="/posts"], a[href$="/community"]') ||
            Boolean(tab.querySelector('a[href$="/posts"], a[href$="/community"]'));
          if (hasPostHref || POST_TAB_TITLES.has(title)) {
            tab.dataset.ytHidePostsTab = "1";
          }
        });
    }

    if (
      !hideSettings.hidePostsImages &&
      !hideSettings.hidePostsPolls &&
      !hideSettings.hidePostsText
    ) {
      return;
    }

    const posts = document.querySelectorAll(
      "ytd-backstage-post-renderer, ytd-post-renderer, ytm-backstage-post-renderer, ytm-post-renderer"
    );
    posts.forEach((post) => {
      const kind = classifyPost(post);
      post.dataset.ytPostKind = kind;
      const thread = post.closest("ytd-backstage-post-thread-renderer, ytm-backstage-post-thread-renderer");
      if (thread) thread.dataset.ytPostKind = kind;
      const item = post.closest("ytd-rich-item-renderer, ytm-rich-item-renderer");
      if (item) item.dataset.ytPostKind = kind;
    });

    document
      .querySelectorAll(
        "ytd-rich-section-renderer, ytd-rich-shelf-renderer, ytm-rich-section-renderer, ytm-shelf-renderer, ytm-item-section-renderer"
      )
      .forEach((shelf) => {
        const postItems = shelf.querySelectorAll(
          "ytd-rich-item-renderer[data-yt-post-kind], ytm-rich-item-renderer[data-yt-post-kind], ytd-backstage-post-thread-renderer[data-yt-post-kind], ytm-backstage-post-renderer[data-yt-post-kind], ytm-post-renderer[data-yt-post-kind]"
        );
        if (postItems.length === 0) return;
        const hasOtherContent = Boolean(
          shelf.querySelector(
            "ytd-video-renderer, ytm-video-with-context-renderer, ytm-compact-video-renderer, ytd-rich-item-renderer:not([data-yt-post-kind]), ytm-rich-item-renderer:not([data-yt-post-kind])"
          )
        );
        if (hasOtherContent) {
          shelf.removeAttribute("data-yt-empty-post-shelf");
          return;
        }
        const allHidden = Array.from(postItems).every((el) =>
          isPostKindHidden(el.dataset.ytPostKind)
        );
        if (allHidden) {
          shelf.setAttribute("data-yt-empty-post-shelf", "1");
        } else {
          shelf.removeAttribute("data-yt-empty-post-shelf");
        }
      });
  }

  function scheduleHideScan() {
    if (
      !hideSettings.hidePostsTab &&
      !hideSettings.hidePostsImages &&
      !hideSettings.hidePostsPolls &&
      !hideSettings.hidePostsText
    ) {
      return;
    }
    if (hideScanScheduled) return;
    hideScanScheduled = true;
    requestAnimationFrame(scanHideTargets);
  }

  function getPageKey(urlString) {
    try {
      const url = new URL(urlString);
      const host = url.hostname.toLowerCase();
      if (
        host !== "youtube.com" &&
        host !== "www.youtube.com" &&
        host !== "m.youtube.com"
      ) {
        return null;
      }
      if (url.pathname === "/watch") {
        const v = url.searchParams.get("v");
        if (v) return `watch:${v}`;
      }
      if (url.pathname.startsWith("/shorts/")) {
        const id = url.pathname.split("/")[2];
        if (id) return `shorts:${id}`;
      }
      if (url.pathname.startsWith("/live/")) {
        const id = url.pathname.split("/")[2];
        if (id) return `live:${id}`;
      }
      return `path:${url.pathname}`;
    } catch {
      return null;
    }
  }

  function getTargetSpeed() {
    const key = getPageKey(location.href);
    if (key && pageSpeeds[key] && typeof pageSpeeds[key].speed === "number") {
      return pageSpeeds[key].speed;
    }
    if (key && key.startsWith("shorts:")) {
      return shortsDefaultSpeed;
    }
    return defaultSpeed;
  }

  function syncSessionStorage(speed) {
    try {
      sessionStorage.setItem(
        "yt-player-playback-rate",
        JSON.stringify({
          data: String(speed),
          creation: Date.now()
        })
      );
    } catch (e) {}
  }

  function isAdPlaying(video) {
    const player = video.closest(".html5-video-player");
    return Boolean(
      player &&
        (player.classList.contains("ad-showing") ||
          player.classList.contains("ad-interrupting"))
    );
  }

  function applySpeed(video) {
    if (!video || isAdPlaying(video)) return;
    const target = getTargetSpeed();
    syncSessionStorage(target);
    if (video.playbackRate !== target) {
      video.playbackRate = target;
    }
  }

  function triggerEnforce(video) {
    enforceUntil = Date.now() + 1500;
    applySpeed(video);
  }

  function applyToAllVideos() {
    document.querySelectorAll("video").forEach(triggerEnforce);
  }

  ensureHideStyle();

  const settingsReady = browser.storage.local
    .get(["defaultSpeed", "shortsDefaultSpeed", "pageSpeeds", ...HIDE_KEYS])
    .then((data) => {
      if (typeof data.defaultSpeed === "number") {
        defaultSpeed = data.defaultSpeed;
      }
      if (typeof data.shortsDefaultSpeed === "number") {
        shortsDefaultSpeed = data.shortsDefaultSpeed;
      }
      if (data.pageSpeeds && typeof data.pageSpeeds === "object") {
        pageSpeeds = data.pageSpeeds;
      }
      for (const key of HIDE_KEYS) {
        hideSettings[key] = Boolean(data[key]);
      }
      applyHideAttributes();
      scheduleHideScan();
      syncSessionStorage(getTargetSpeed());
      applyToAllVideos();
    })
    .catch(() => {
      syncSessionStorage(getTargetSpeed());
    });

  // Обновление настроек в реальном времени при изменениях в popup-меню
  browser.storage.onChanged.addListener((changes, area) => {
    if (area !== "local") return;
    if (changes.defaultSpeed && typeof changes.defaultSpeed.newValue === "number") {
      defaultSpeed = changes.defaultSpeed.newValue;
    }
    if (changes.shortsDefaultSpeed && typeof changes.shortsDefaultSpeed.newValue === "number") {
      shortsDefaultSpeed = changes.shortsDefaultSpeed.newValue;
    }
    if (changes.pageSpeeds) {
      pageSpeeds = changes.pageSpeeds.newValue || {};
    }
    let hideChanged = false;
    for (const key of HIDE_KEYS) {
      if (changes[key]) {
        hideSettings[key] = Boolean(changes[key].newValue);
        hideChanged = true;
      }
    }
    if (hideChanged) {
      applyHideAttributes();
      scanHideTargets();
    }
    applyToAllVideos();
  });

  // Прямая команда из popup-меню для мгновенного отклика
  browser.runtime.onMessage.addListener((msg) => {
    if (!msg) return;
    if (msg.type === "APPLY_SPEED") {
      applyToAllVideos();
    } else if (msg.type === "APPLY_HIDE") {
      applyHideAttributes();
      scanHideTargets();
    }
  });

  function hookVideo(video) {
    if (hookedVideos.has(video)) return;
    hookedVideos.add(video);

    video.addEventListener("loadedmetadata", async () => {
      await settingsReady;
      triggerEnforce(video);
    });

    video.addEventListener("playing", async () => {
      await settingsReady;
      const inAd = isAdPlaying(video);
      if (inAd) {
        adState.set(video, true);
        return;
      }

      const wasAd = adState.get(video);
      if (wasAd || location.href !== lastUrl) {
        adState.set(video, false);
        lastUrl = location.href;
        triggerEnforce(video);
      }
    });

    video.addEventListener("ratechange", () => {
      if (Date.now() < enforceUntil && !isAdPlaying(video)) {
        const target = getTargetSpeed();
        if (video.playbackRate !== target) {
          video.playbackRate = target;
        }
      }
    });

    if (video.readyState >= 1) {
      lastUrl = location.href;
      settingsReady.then(() => triggerEnforce(video));
    }
  }

  function scanVideos() {
    document.querySelectorAll("video").forEach(hookVideo);
  }

  function scanPage() {
    ensureHideStyle();
    scanVideos();
    scheduleHideScan();
  }

  const observer = new MutationObserver(scanPage);

  if (document.documentElement) {
    observer.observe(document.documentElement, { childList: true, subtree: true });
  } else {
    window.addEventListener("DOMContentLoaded", () => {
      scanPage();
      observer.observe(document.documentElement, { childList: true, subtree: true });
    });
  }

  const onNavigate = async () => {
    lastUrl = "";
    await settingsReady;
    scanPage();
    applyToAllVideos();
  };

  window.addEventListener("yt-navigate-finish", onNavigate);
  window.addEventListener("state-navigateend", onNavigate);
  window.addEventListener("popstate", onNavigate);
})();