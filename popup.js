const DEFAULTS = { redirectUrl: "https://www.google.com/", games: ["League of Legends"] };
const $ = (id) => document.getElementById(id);

chrome.storage.sync.get(DEFAULTS).then((s) => {
  $("url").value = s.redirectUrl;
  $("games").value = s.games.join("\n");
});

$("form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const games = $("games").value.split("\n").map((g) => g.trim()).filter(Boolean);
  try {
    await chrome.storage.sync.set({ redirectUrl: $("url").value, games });
    $("status").textContent = "Saved";
  } catch (err) {
    $("status").textContent = `Couldn't save: ${err.message}`;
  }
});
