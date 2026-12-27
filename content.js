const DEFAULTS = { redirectUrl: "https://www.google.com/", games: ["League of Legends"] };

const videoId = (url) => {
  const u = new URL(url);
  if (u.pathname === "/watch") return u.searchParams.get("v");
  return u.pathname.match(/^\/(?:shorts|live)\/([\w-]{11})/)?.[1] ?? null;
};

let lastId = null;

async function check() {
  const id = videoId(location.href);
  if (id === lastId) return;
  lastId = id;
  if (!id) return;
  try {
    const { redirectUrl, games } = await chrome.storage.sync.get(DEFAULTS);
    if (videoId(redirectUrl) === id) return; // never loop on the destination itself
    const res = await fetch(`/watch?v=${id}`);
    const hit = GameDetect.detect(await res.text(), games);
    // replace() keeps the video out of history, so Back doesn't return to it.
    if (hit && videoId(location.href) === id) location.replace(redirectUrl);
  } catch (err) {
    console.warn("[Game Redirect] check failed", err);
  }
}

// YouTube swaps videos without reloading the page, so watch the URL.
check();
setInterval(check, 300);
