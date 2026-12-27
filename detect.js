// Pure detection logic: no chrome.* calls, so it can be dropped into another extension.
const GameDetect = (() => {
  const norm = (s) => String(s).toLowerCase().replace(/\s+/g, " ").trim();

  // Pull a `name = {...}` JSON object out of YouTube's page HTML.
  function extractJson(html, name) {
    const m = new RegExp(`${name}(?:"\\])?\\s*=\\s*\\{`).exec(html);
    if (!m) return null;
    const start = html.indexOf("{", m.index);
    let depth = 0;
    let inString = false;
    for (let i = start; i < html.length; i++) {
      const c = html[i];
      if (inString) {
        if (c === "\\") i++;
        else if (c === '"') inString = false;
      } else if (c === '"') inString = true;
      else if (c === "{") depth++;
      else if (c === "}" && --depth === 0) {
        try { return JSON.parse(html.slice(start, i + 1)); } catch { return null; }
      }
    }
    return null;
  }

  // Text on the "Game" card in the description (game name, year, ...).
  function cardText(data) {
    const found = [];
    const walk = (node, inCard) => {
      if (typeof node === "string") {
        if (inCard) found.push(norm(node));
      } else if (node && typeof node === "object") {
        for (const key in node) walk(node[key], inCard || key === "heroCardBodyViewModel");
      }
    };
    walk(data?.engagementPanels, false);
    return found;
  }

  // Whole-word match, so "LCK" doesn't hit "blckd".
  const hasWord = (text, word) => {
    const safe = word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return new RegExp(`(?<![\\p{L}\\p{N}])${safe}(?![\\p{L}\\p{N}])`, "u").test(text);
  };

  // Returns { term, via } for a match, or null.
  function detect(html, terms) {
    const wanted = terms.map(norm).filter(Boolean);
    const hit = (via, test) => {
      const term = wanted.find(test);
      return term ? { term, via } : null;
    };

    const card = cardText(extractJson(html, "ytInitialData"));
    const video = extractJson(html, "ytInitialPlayerResponse")?.videoDetails;
    const title = norm(video?.title ?? "");
    const strong = hit("game card", (t) => card.includes(t)) ?? hit("title", (t) => hasWord(title, t));
    // Creators stuff tags with other games, so only trust tags when there is no card.
    if (strong || card.length) return strong;

    const tags = (video?.keywords ?? []).map(norm);
    const text = `${title} ${norm(video?.shortDescription ?? "")}`;
    return hit("tags", (t) => tags.includes(t) || hasWord(text, `#${t.replace(/ /g, "")}`));
  }

  return { detect };
})();
if (typeof module !== "undefined") module.exports = GameDetect;
