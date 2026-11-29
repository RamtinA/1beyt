const root = document.documentElement;
const logo = document.getElementById("logo");
const block = document.getElementById("ganjoor-block");
const verse = block.parentElement; // <main class="verse">, holds the --d reveal delay
const poetSelect = document.getElementById("poet_selector");
const footer = document.querySelector("footer");
const shareBtn = document.getElementById("share");
const shareLabel = shareBtn.querySelector(".share-label");

// Same scale the CSS intro uses (--k is 0.25 for returning visitors)
const introScale = parseFloat(getComputedStyle(root).getPropertyValue("--k")) || 1;
const INTRO_DELAY = 4.5 * introScale; // seconds after page load before the first verse slides in
const FADE_MS = 400; // matches the #ganjoor-block opacity transition
const LOADING_HINT_MS = 300; // pulse the logo only if a verse takes longer than this
const MAX_HISTORY = 10;
const ERROR_HTML = '<p class="ganjoor-error">بیتی دریافت نشد؛ دوباره تلاش کنید.</p>';

// Phones get the system share sheet; everything else copies to the clipboard
const useShareSheet = Boolean(navigator.share) && matchMedia("(pointer: coarse)").matches;
const SHARE_LABEL = useShareSheet ? "اشتراک‌گذاری" : "کپی بیت";
shareLabel.textContent = SHARE_LABEL;

const verses = []; // innerHTML of the last verses, oldest first
let pos = -1; // index in verses of the verse on screen (verses.length after an error)
let loading = false;
let introDone = false;
let loadingTimer;

// ---- Showing verses ----

const reveal = (delay = 0) => {
  clearTimeout(loadingTimer);
  logo.classList.remove("is-loading");
  block.removeAttribute("aria-busy");
  verse.style.setProperty("--d", `${delay}s`);
  block.classList.remove("is-hidden");
  shareBtn.hidden = !block.querySelector(".ganjoor-m1");
  loading = false;
  if (freshPending) fresh(); // a poet change arrived while this verse was loading
};

// The Ganjoor script fills #ganjoor-block with a verse when it runs
const fetchBeyt = (isFirst = false) => {
  const script = document.createElement("script");
  script.src = `https://c.ganjoor.net/beyt.php?block=ganjoor-block&p=${poetSelect.value}`;
  script.onload = () => {
    script.remove();
    if (block.querySelector(".ganjoor-m1")) {
      verses.push(block.innerHTML);
      if (verses.length > MAX_HISTORY) verses.shift();
      pos = verses.length - 1;
    }
    reveal(isFirst && !introDone ? Math.max(0, INTRO_DELAY - performance.now() / 1000) : 0);
  };
  script.onerror = () => {
    script.remove();
    block.innerHTML = ERROR_HTML;
    pos = verses.length;
    reveal();
  };
  document.head.append(script);
};

// Fade the current verse out, then run `work` to put the next one in
const swap = (work) => {
  if (loading) return;
  loading = true;
  block.classList.add("is-hidden");
  block.setAttribute("aria-busy", "true");
  setTimeout(work, FADE_MS);
};

const showFromHistory = (index) => {
  pos = index;
  block.innerHTML = verses[pos];
  reveal();
};

const fetchNew = () => {
  loadingTimer = setTimeout(() => logo.classList.add("is-loading"), LOADING_HINT_MS);
  fetchBeyt();
};

// Next: step forward through verses first, then fetch a new verse
const next = () => swap(() => (pos < verses.length - 1 ? showFromHistory(pos + 1) : fetchNew()));
const previous = () => {
  if (pos > 0) swap(() => showFromHistory(pos - 1));
};
// New verse right away (poet changed). If one is already loading, run once it lands.
let freshPending = false;
const fresh = () => {
  freshPending = loading;
  if (!loading) swap(fetchNew);
};

// ---- Intro ----
// The footer fades in last, so its end marks the end of the intro.
// A click or key press while it's still playing jumps straight to the end.

const endIntro = () => {
  introDone = true;
  try {
    localStorage.setItem("introSeen", "1");
  } catch {}
};
footer.addEventListener("animationend", endIntro, { once: true });

const skipIntro = (event) => {
  if (introDone || event.metaKey || event.ctrlKey || event.altKey) return; // keep shortcuts like ⌘R working
  event.preventDefault();
  event.stopImmediatePropagation();
  endIntro();
  for (const animation of document.getAnimations()) {
    try {
      animation.finish();
    } catch {} // infinite animations (the loading pulse) can't be finished
  }
  verse.style.setProperty("--d", "0s");
};
window.addEventListener("click", skipIntro, true);
window.addEventListener("keydown", skipIntro, true);

// ---- Controls ----

// Poet lives in the URL: no query = random, ?p=<Ganjoor slug> picks a poet (e.g. ?p=hafez).
// Slugs match Ganjoor's own URLs (ganjoor.net/hafez) and are set as data-slug on each <option>.
const BASE_TITLE = document.title;

const updateTitle = () => {
  const option = poetSelect.selectedOptions[0];
  document.title = option.dataset.slug ? `${BASE_TITLE} | ${option.textContent}` : BASE_TITLE;
};

const applyPoetFromUrl = () => {
  const slug = new URLSearchParams(location.search).get("p")?.toLowerCase();
  const option = [...poetSelect.options].find((o) => o.dataset.slug && o.dataset.slug === slug);
  poetSelect.value = option ? option.value : "0";
  if (slug && !option) window.history.replaceState(null, "", location.pathname); // unknown poet → plain homepage
  updateTitle();
};

applyPoetFromUrl();

try {
  localStorage.removeItem("poet"); // the poet used to be remembered here; the URL replaces that
} catch {}

logo.addEventListener("click", next);

poetSelect.addEventListener("change", () => {
  const slug = poetSelect.selectedOptions[0].dataset.slug;
  window.history.pushState(null, "", slug ? `?p=${slug}` : location.pathname);
  updateTitle();
  fresh();
});

// Back / forward between poets
window.addEventListener("popstate", () => {
  applyPoetFromUrl();
  fresh();
});

// Keyboard (RTL reading order): Space / Enter / ← next, → previous
document.addEventListener("keydown", (event) => {
  if (event.target !== document.body || event.metaKey || event.ctrlKey || event.altKey) return;
  const action = { " ": next, Enter: next, ArrowLeft: next, ArrowRight: previous }[event.key];
  if (!action) return;
  event.preventDefault();
  action();
});

// Swipe (RTL, like turning a page): right → next, left → previous
let touchStart = null;
document.addEventListener(
  "touchstart",
  (event) => {
    const t = event.touches[0];
    touchStart = event.touches.length === 1 ? { x: t.clientX, y: t.clientY } : null;
  },
  { passive: true }
);
document.addEventListener(
  "touchend",
  (event) => {
    if (!touchStart || !introDone || event.target.closest("select")) return;
    const t = event.changedTouches[0];
    const dx = t.clientX - touchStart.x;
    const dy = t.clientY - touchStart.y;
    touchStart = null;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) (dx > 0 ? next : previous)();
  },
  { passive: true }
);

// ---- Share / copy ----

let labelTimer;
const flashLabel = (text) => {
  shareLabel.textContent = text;
  clearTimeout(labelTimer);
  labelTimer = setTimeout(() => (shareLabel.textContent = SHARE_LABEL), 2000);
};

shareBtn.addEventListener("click", async () => {
  const line = (selector) => block.querySelector(selector)?.textContent.trim() ?? "";
  const poetLink = block.querySelector(".ganjoor-poet a");
  const text = `${line(".ganjoor-m1")}\n${line(".ganjoor-m2")}\n— ${line(".ganjoor-poet")}`;
  const url = poetLink?.href;

  if (useShareSheet) {
    try {
      await navigator.share({ text, url });
    } catch {} // the visitor closed the share sheet
    return;
  }
  try {
    await navigator.clipboard.writeText(url ? `${text}\n${url}` : text);
    flashLabel("کپی شد ✓");
  } catch {
    flashLabel("کپی نشد");
  }
});

// Briefly show the "نمایش ... دیگر" hint so visitors know the logo is clickable
setTimeout(() => {
  logo.classList.add("hint");
  setTimeout(() => logo.classList.remove("hint"), 2000);
}, 10000);

loading = true;
fetchBeyt(true);
