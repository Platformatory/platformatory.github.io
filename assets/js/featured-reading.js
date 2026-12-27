// Pulls the "Featured" posts from the Write Ahead Log (/blog/) at runtime and
// drops the relevant ones into any [data-reading-for="<offering>"] slot.
// Self-updating: whatever is featured on the blog shows up here. 
(function () {
  var slots = document.querySelectorAll("[data-reading-for]");
  if (!slots.length || !window.fetch || !window.DOMParser) return;

  // Offering -> topic keywords (matched as whole words against title + dek).
  var TOPICS = {
    "streaming": ["kafka", "flink", "streaming", "stream", "cdc", "debezium", "real-time", "event", "edge", "iot"],
    "agentic-ai": ["agent", "agents", "agentic", "mcp", "a2a", "llm", "ai"],
    "platformification": ["platform", "devx", "ops", "vibeops", "observability", "chargeback", "developers", "engineering"],
    "office-of-the-cto": ["sovereignty", "economics", "tco", "architecture", "architectures", "cost", "own", "rent", "memory"],
    "solutions": ["real-time", "cdc", "fraud", "retail", "banking", "data", "digital twin"],
    "co-creation": ["programming", "software engineering", "slop", "dogfooding", "productivity", "service"],
    "software-factory": ["programming", "software engineering", "software", "slop", "productivity", "developers", "coding", "spec", "testing", "autonomous", "verification", "eval"],
    "ai-ops": ["vibeops", "ops", "operations", "operational", "autonomous", "production", "3 a.m", "incident", "slo", "slos", "sre", "on-call", "fail"],
    "managed-services": ["operations", "ops", "vibeops", "self-hosting", "managed", "chargeback", "production", "3 a.m"]
  };

  function esc(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); }
  function score(post, words) {
    var text = (post.title + " " + post.dek).toLowerCase(), n = 0;
    words.forEach(function (w) { if (new RegExp("(^|[^a-z])" + esc(w) + "([^a-z]|$)").test(text)) n++; });
    return n;
  }

  // Local previews have no /blog/; read the live one (GitHub Pages allows CORS).
  var BASE = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) ? "https://platformatory.io" : "";

  fetch(BASE + "/blog/")
    .then(function (r) { if (!r.ok) throw r.status; return r.text(); })
    .then(function (html) {
      var doc = new DOMParser().parseFromString(html, "text/html");
      var cards = doc.querySelectorAll("#featured-posts .card");
      var posts = [];
      cards.forEach(function (c) {
        var t = c.querySelector(".card-title"), d = c.querySelector(".card-text"), a = c.querySelector("a.read-btn, a[href]");
        if (t && a) posts.push({ title: t.textContent.trim(), dek: d ? d.textContent.trim() : "", url: BASE + a.getAttribute("href") });
      });
      if (!posts.length) return;

      slots.forEach(function (slot) {
        var key = slot.getAttribute("data-reading-for");
        var limit = parseInt(slot.getAttribute("data-reading-limit") || "6", 10);
        var picks;
        if (key === "*") {
          picks = posts.slice();
        } else {
          var words = TOPICS[key] || [];
          picks = posts.map(function (p, i) { return { p: p, s: score(p, words), i: i }; })
            .filter(function (x) { return x.s > 0; })
            .sort(function (a, b) { return b.s - a.s || a.i - b.i; })
            .map(function (x) { return x.p; });
        }
        picks = picks.slice(0, limit);
        if (!picks.length) return;

        var compact = slot.hasAttribute("data-reading-compact");
        var list = slot.querySelector("[data-reading-list]") || slot;
        picks.forEach(function (p) {
          var a = document.createElement("a");
          a.href = p.url;
          if (compact) {
            var cls = slot.getAttribute("data-reading-link-class");
            a.className = cls === null ? "off-hub-reading-link" : cls;
            a.textContent = p.title;
          } else {
            a.className = "off-reading-card";
            a.innerHTML = "<h3></h3><p></p><span class=\"off-reading-more\">Read &rarr;</span>";
            a.querySelector("h3").textContent = p.title;
            a.querySelector("p").textContent = p.dek;
          }
          list.appendChild(a);
        });
        slot.hidden = false;
      });
    })
    .catch(function () { /* blog unreachable (e.g. local preview): leave slots hidden */ });
})();
