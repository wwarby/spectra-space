// Example sunburst: select a folder to look inside, select the middle to go back.
const tree = ["Home", [
  ["Movies", [["Holiday 2026", 74], ["Screen recordings", 48], ["Family", 33], ["Edits", 21]]],
  ["Pictures", [["Photos library", 82], ["Raw", 26], ["Exports", 8]]],
  ["Developer", [["node_modules", 31], ["Simulators", 27], ["Containers", 18], ["Projects", 9]]],
  ["Downloads", [["Disk images", 24], ["Archives", 17], ["Installers", 11]]],
  ["Library", [["Caches", 22], ["Mail", 11], ["App data", 10]]],
  ["Documents", [["Scans", 13], ["Backups", 9], ["Work", 6]]],
]];
const colours = ["#22d3ee", "#818cf8", "#a78bfa", "#f472b6", "#fb923c", "#34d399"];
const svg = document.getElementById("burst");
const size = (n) => (Array.isArray(n[1]) ? n[1].reduce((s, c) => s + size(c), 0) : n[1]);
const read = (n, hint) => {
  document.getElementById("r-name").textContent = n[0];
  document.getElementById("r-size").textContent = `${size(n)} GB`;
  document.getElementById("r-hint").textContent = hint;
};
const make = (tag, attrs) => {
  const el = document.createElementNS("http://www.w3.org/2000/svg", tag);
  for (const k in attrs) el.setAttribute(k, attrs[k]);
  svg.append(el);
  return el;
};
const arc = (a, b, r, R) => {
  const p = (t, d) => `${d * Math.sin(t)} ${-d * Math.cos(t)}`;
  const big = b - a > Math.PI ? 1 : 0;
  return `M${p(a, R)}A${R} ${R} 0 ${big} 1 ${p(b, R)}L${p(b, r)}A${r} ${r} 0 ${big} 0 ${p(a, r)}Z`;
};
const activate = (el, fn) => {
  el.setAttribute("tabindex", "0");
  el.setAttribute("role", "button");
  el.addEventListener("click", fn);
  el.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); fn(); }
  });
};

let opener = "";
function draw(node, focusCentre) {
  svg.replaceChildren();
  const root = node === tree;
  const idle = root ? "Pick a folder" : "Select the middle to go back";
  const colourOf = (n, i) => colours[(root ? tree[1].indexOf(n) : tree[1].indexOf(node) + i) % colours.length];
  const centre = make("circle", { r: 78, fill: "#0d0d18", stroke: "rgb(255 255 255 / 14%)" });
  if (!root) {
    centre.setAttribute("aria-label", "Back to Home");
    activate(centre, () => {
      draw(tree);
      svg.querySelector(`[aria-label="${opener}"]`).focus();
    });
    if (focusCentre) centre.focus();
  }
  const slice = (n, a, b, r, R, colour, opacity, go, i) => {
    const el = make("path", { d: arc(a, b, r, R), fill: colour, opacity, "aria-label": `${n[0]}, ${size(n)} GB` });
    el.style.animationDelay = `${i * 50}ms`;
    el.addEventListener("pointerenter", () => read(n, `${Math.round((size(n) / size(node)) * 100)}% of ${node[0]}`));
    el.addEventListener("focus", () => read(n, `${Math.round((size(n) / size(node)) * 100)}% of ${node[0]}`));
    el.addEventListener("pointerleave", () => read(node, idle));
    el.addEventListener("blur", () => read(node, idle));
    if (go) activate(el, () => { opener = el.getAttribute("aria-label"); go(); });
    else { el.setAttribute("role", "img"); el.setAttribute("tabindex", "-1"); }
  };
  let a = 0;
  node[1].forEach((n, i) => {
    const b = a + (size(n) / size(node)) * Math.PI * 2;
    const colour = colourOf(n, i);
    const kids = Array.isArray(n[1]);
    const go = kids ? () => draw(n, true) : null;
    slice(n, a, b, 86, kids ? 145 : 200, colour, 0.92, go, i);
    let c = a;
    if (kids) n[1].forEach((k) => {
      const d = c + (size(k) / size(n)) * (b - a);
      slice(k, c, d, 149, 200, colour, 0.5, go, i + 4);
      c = d;
    });
    a = b;
  });
  read(node, idle);
  // One Tab stop for the chart; arrow keys move between its parts.
  const items = [...svg.querySelectorAll("[tabindex]")];
  items.forEach((el, i) => {
    el.tabIndex = i ? -1 : 0;
    el.addEventListener("focus", () => items.forEach((o) => { o.tabIndex = o === el ? 0 : -1; }));
  });
  svg.onkeydown = (e) => {
    const i = items.indexOf(document.activeElement);
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (i < 0 || !step) return;
    e.preventDefault();
    items[(i + step + items.length) % items.length].focus();
  };
}
draw(tree);

// View tabs
const tabs = [...document.querySelectorAll('[role="tab"]')];
const select = (tab) => {
  tabs.forEach((t) => {
    t.setAttribute("aria-selected", t === tab);
    t.tabIndex = t === tab ? 0 : -1;
  });
  document.getElementById("panel").setAttribute("aria-labelledby", tab.id);
  document.getElementById("panel-text").textContent = tab.dataset.text;
  const img = document.getElementById("panel-img");
  img.srcset = `img/${tab.dataset.img}-1020.webp 1020w, img/${tab.dataset.img}.webp 2040w`;
  img.src = `img/${tab.dataset.img}.webp`;
  img.alt = `SpectraSpace ${tab.textContent.toLowerCase()} view`;
};
tabs.forEach((tab, i) => {
  tab.addEventListener("click", () => select(tab));
  tab.addEventListener("keydown", (e) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!step) return;
    const next = tabs[(i + step + tabs.length) % tabs.length];
    select(next);
    next.focus();
  });
});
