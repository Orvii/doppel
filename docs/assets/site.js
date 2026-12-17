"use strict";
const $ = (selector) => document.querySelector(selector);
const all = (selector) => [...document.querySelectorAll(selector)];
const motion = matchMedia("(prefers-reduced-motion: reduce)");

// Dalgaları yalnızca sayfa açıldığında ve boyut değiştiğinde çiz.
function terrain() {
  const canvas = $("#terrain"),
    w = canvas.clientWidth,
    h = canvas.clientHeight;
  const scale = Math.min(devicePixelRatio, 2);
  canvas.width = w * scale;
  canvas.height = h * scale;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.scale(scale, scale);
  const mobile = w < 681;
  let seed = 811;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  function dot(x, y, r, a) {
    ctx.fillStyle = "rgba(192,244,129," + a + ")";
    ctx.fillRect(x, y, r, r);
  }
  const span = w / 2;
  for (let i = 0; i < w * 1.55; i++) {
    const x = random() * w,
      y = random() * h * 0.9;
    const alpha = Math.pow(Math.abs(x / span - 1), 1.1);
    dot(x, y, 0.45 + random() * 1.15, random() * 0.42 * alpha);
  }
  function ridge(side) {
    ctx.save();
    if (side) {
      ctx.translate(w, 0);
      ctx.scale(-1, 1);
    }
    const height = mobile ? 0.5 : 1;
    const base = mobile ? 0.395 : 0;
    const f = (x, t) => {
      const peak = Math.exp(-Math.pow((x - (side ? 0.18 : 0.13) - t * 0.22) / 0.245, 2));
      const curve = side ? 0.44 : 0.45;
      const crest = peak * (side ? 0.27 : 0.226) * (1 - t * 1.25);
      const fold = Math.sin(3.9 * x + 3.2 * t + (side ? 1.1 : 0.35)) * 0.1;
      return h * (base + height * (curve + 0.37 * t + x * 0.12 + fold - crest));
    };
    const edge = mobile ? 0.77 : 1;
    const halo = ctx.createRadialGradient(
      span * 0.1,
      h * (mobile ? 0.72 : 0.53),
      2,
      span * 0.1,
      h * (mobile ? 0.72 : 0.53),
      span * 0.84,
    );
    halo.addColorStop(0, "#9aec2515");
    halo.addColorStop(1, "#9aec2500");
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, span, h);
    const density = mobile ? 62 : 116;
    for (let j = 0; j < density; j++) {
      const t = j / (density - 1);
      const light =
        0.24 + 0.75 * Math.exp(-Math.pow((t - 0.31) / 0.18, 2)) + 0.24 * Math.sin(t * 14 + 1);
      const gradient = ctx.createLinearGradient(0, 0, span * edge, 0);
      const intensity = (mobile ? 0.58 : 0.78) * light;
      [
        [0, 0.69],
        [0.19, 0.98],
        [0.38, 0.69],
        [0.55, 0.3],
        [0.82, 0.06],
        [1, 0],
      ].forEach(([offset, a]) =>
        gradient.addColorStop(offset, "rgba(171,243,77," + a * intensity + ")"),
      );
      ctx.beginPath();
      for (let x = 0; x <= span + 4; x += 3) ctx.lineTo(x, f(x / span, t));
      ctx.lineWidth = j % 6 === 0 ? 0.95 : 0.55;
      ctx.strokeStyle = gradient;
      ctx.stroke();
      for (let i = 0; i < 68; i++) {
        const x = Math.pow(random(), 1.5);
        const y = f(x, t) + (random() - 0.5) * random() * 32;
        dot(x * span, y, random() * 1.5, 0.75 * light * Math.pow(1 - x, 2));
      }
    }
    for (let j = 0; j < 6; j++) {
      const x = [0.049, 0.14, 0.22, 0.35, 0.115, 0.47][j] * span;
      const y = f(x / span, [0.25, 0.31, 0.02, 0.14, 0.55, 0.23][j]);
      ctx.beginPath();
      ctx.arc(x, y, j % 3 === 0 ? 2.8 : 1.8, 0, Math.PI * 2);
      ctx.shadowColor = "#adff32";
      ctx.shadowBlur = 12;
      ctx.fillStyle = "#d2ff94";
      ctx.fill();
      ctx.shadowBlur = 0;
    }
    ctx.restore();
  }
  ridge(0);
  ridge(1);
}
terrain();
let delay;
window.addEventListener("resize", () => {
  clearTimeout(delay);
  delay = setTimeout(terrain, 120);
});

let tr = false;
const t = (english, turkish) => (tr ? turkish : english);
const original = new Map(all("[data-tr]").map((node) => [node, node.textContent]));
const tips = new Map(all("[data-title-tr]").map((node) => [node, node.title]));
const form = $("#workflow"),
  demo = $("#demo"),
  nameInput = $("#name"),
  result = $("#result");
// Sekme açık kaldığı sürece yalnızca hedefleri sakla. Ad her çalıştırmada formdan alınır.
const recorded = new Map();
let step = 0,
  command = 0,
  playing = false,
  runId = 0,
  finished = null,
  copyTimer;
const build = $("#commands code").textContent;
const commands = [build, "./target/debug/doppel", "./target/debug/doppel --mcp-config"];
const labels = ["doppel_observe", "doppel_record", "doppel_replay"];
const examples = [
  "<i>// Linux · AT-SPI</i>\n\n<b>[0]</b>  entry      Name\n<b>[1]</b>  list item  Blue\n<b>[2]</b>  list item  Green\n<b>[3]</b>  button     Save\n<b>[4]</b>  status     Ready",
  '<i>// actions</i>\n\n[\n  { "op": <b>"type"</b>, "target": 0,\n    "text": "Orvii" },\n  { "op": <b>"select"</b>, "target": 2 },\n  { "op": <b>"click"</b>, "target": 3 }\n]',
  '<i>// Saved Berkay Green</i>\n\n{\n  "cache": <b>"hit"</b>,\n  "actions": 3,\n  "turns": <b>0</b>,\n  "images": <b>0</b>\n}',
];
function showStep(index) {
  step = index;
  all("[data-step]").forEach((el, i) => el.setAttribute("aria-pressed", i === step));
  $("#tool-name").textContent = labels[step];
  $("#example-code").innerHTML = examples[step];
}
function showCommand(index) {
  command = index;
  clearTimeout(copyTimer);
  all("[data-cmd]").forEach((el, i) => el.setAttribute("aria-pressed", i === index));
  $("#commands code").textContent = commands[index];
  $("#copy span").textContent = t("Copy", "Kopyala");
  $("#copy use").setAttribute("href", "#copy-icon");
  $(".instruction").textContent = [
    t(
      "Look for “stored” on the first run and “hit” on replay.",
      "İlk turda “stored”, tekrarda “hit” görmelisin.",
    ),
    t(
      "After building, run this from doppel/src-tauri in a graphical session.",
      "Derlemeden sonra grafik oturumunda doppel/src-tauri dizininden çalıştır.",
    ),
    t(
      "After building, run from doppel/src-tauri. Add the generated demo configuration to your MCP client.",
      "Derlemeden sonra doppel/src-tauri dizininden çalıştır. Üretilen demo ayarını MCP istemcine ekle.",
    ),
  ][index];
}
all("[data-step]").forEach((el, i) => (el.onclick = () => showStep(i)));
all("[data-cmd]").forEach((el, i) => (el.onclick = () => showCommand(i)));
$("#copy").onclick = async () => {
  const index = command;
  try {
    await navigator.clipboard.writeText(commands[index]);
    if (index !== command) return;
    $("#copy span").textContent = t("Copied", "Kopyalandı");
    $("#copy use").setAttribute("href", "#check");
  } catch {
    const selection = window.getSelection();
    selection.selectAllChildren($("#commands code"));
    $("#copy span").textContent = t("Selected", "Seçildi");
  }
  clearTimeout(copyTimer);
  copyTimer = setTimeout(() => showCommand(command), 2300);
};
const color = () => form.elements.color.value;
const colorLabel = () => (color() === "Green" ? t("Green", "Yeşil") : t("Blue", "Mavi"));
function showDemo() {
  const value = (playing ? nameInput.dataset.request : nameInput.value).trim();
  $("#arg").textContent = '"' + value + '"';
  $("#choice").textContent = colorLabel();
  $("#saved").textContent = finished ? t("Verified", "Doğrulandı") : t("Save", "Kaydet");
  $("#phase").textContent = playing
    ? t("Running", "Çalışıyor")
    : finished
      ? finished.hit
        ? t("Cache hit", "Eşleşti")
        : t("Stored", "Kaydedildi")
      : t("Preview", "Önizleme");
  $("#run span").textContent = playing
    ? t("Running…", "Çalışıyor…")
    : recorded.has(color())
      ? t("Replay workflow", "Akışı tekrarla")
      : t("Run workflow", "Akışı çalıştır");
  if (finished) {
    result.textContent =
      t("Saved ", "Kaydedildi · ") +
      value +
      " · " +
      colorLabel() +
      " — " +
      (finished.hit
        ? t("Replayed from memory in this tab.", "Bu sekmedeki kayıt kullanıldı.")
        : t("Change the name to try a cached replay.", "Önbellekten tekrarlamak için adı değiştir."));
  } else
    result.textContent = playing
      ? t("Simulating three actions in this tab…", "Bu sekmede üç adım canlandırılıyor…")
      : tr
        ? result.dataset.tr
        : original.get(result);
}
function clearDemo() {
  runId++;
  delete nameInput.dataset.request;
  playing = false;
  finished = null;
  demo.classList.remove("running", "done");
  delete demo.dataset.active;
  form.querySelectorAll("input,button").forEach((el) => (el.disabled = false));
  $("#pointer").style.transform = "";
  all(".trace li").forEach((node) => (node.className = ""));
  showDemo();
}
form.addEventListener("input", clearDemo);
$("#reset").onclick = () => {
  form.reset();
  recorded.clear();
  clearDemo();
};
function movePointer(target) {
  const box = $(".name-box").getBoundingClientRect(),
    dest = target.getBoundingClientRect();
  if (!motion.matches)
    $("#pointer").style.transform =
      "translate(" +
      (dest.left + dest.width * 0.64 - box.left - box.width * 0.55) +
      "px," +
      (dest.top + dest.height * 0.53 - box.top - box.height * 0.53) +
      "px)";
}
async function run() {
  if (playing || !form.reportValidity()) return;
  clearDemo();
  const id = runId;
  const selected = color(),
    hit = recorded.has(selected);
  const targets = recorded.get(selected) ?? [
    ".form h2",
    "#name",
    'input[value="' + selected + '"] + span',
    "#run",
  ];
  nameInput.dataset.request = nameInput.value;
  playing = true;
  form.querySelectorAll("input,button").forEach((el) => (el.disabled = true));
  demo.classList.add("running");
  showDemo();
  const trace = all(".trace li");
  const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  const duration = motion.matches ? 80 : hit ? 490 : 780;
  if (!motion.matches) nameInput.value = "";
  for (let i = 0; i < trace.length; i++) {
    if (id !== runId) return;
    demo.dataset.active = i;
    movePointer($(targets[i]));
    trace.forEach((node, n) => (node.className = n === i ? "current" : n < i ? "past" : "future"));
    if (targets[i] === "#name" && !motion.matches) {
      const letters = Array.from(nameInput.dataset.request);
      for (const letter of letters) {
        await pause(duration / letters.length);
        if (id !== runId) return;
        nameInput.value += letter;
      }
    } else {
      await pause(duration);
    }
  }
  if (id !== runId) return;
  nameInput.value = nameInput.dataset.request;
  recorded.set(selected, targets);
  clearDemo();
  finished = { hit };
  demo.classList.add("done");
  trace.forEach((node) => (node.className = "past"));
  showDemo();
}
form.onsubmit = (e) => {
  e.preventDefault();
  run();
};
$("#play").onclick = (e) => {
  e.preventDefault();
  demo.scrollIntoView({ behavior: motion.matches ? "instant" : "smooth", block: "center" });
  run();
};
$("#expand-demo").onclick = () => {
  const open = demo.classList.toggle("large");
  $("#expand-demo").setAttribute("aria-pressed", open);
  updateTitles();
};
function updateTitles() {
  tips.forEach((en, el) => {
    el.title =
      el.id === "expand-demo" && demo.classList.contains("large")
        ? t("Shrink demo", "Demoyu küçült")
        : tr
          ? el.dataset.titleTr
          : en;
    el.setAttribute("aria-label", el.title);
  });
}
function language(turkish) {
  tr = turkish;
  document.documentElement.lang = tr ? "tr" : "en";
  document.title = t(
    "Doppel — Computer use without screenshots",
    "Doppel — Ekran görüntüsü olmadan bilgisayar kontrolü",
  );
  original.forEach((text, el) => (el.textContent = tr ? el.dataset.tr : text));
  $("#lang span").textContent = t("TR", "EN");
  $("#lang").setAttribute("aria-label", t("TR · Türkçe", "EN · English"));
  $("#toggle").setAttribute("aria-label", t("Menu", "Menü"));
  $("#links").setAttribute("aria-label", t("Navigation", "Gezinme"));
  $(".steps").setAttribute("aria-label", t("Workflow", "İş akışı"));
  $(".switch").setAttribute("aria-label", t("Commands", "Komutlar"));
  all("[data-doc]").forEach(
    (el) => (el.href = "https://github.com/Orvii/doppel" + t("#readme", "/blob/master/README.tr.md")),
  );
  updateTitles();
  showStep(step);
  showCommand(command);
  showDemo();
}
$("#lang").onclick = () => {
  language(!tr);
  if (requested) {
    const url = new URL(location.href);
    url.searchParams.set("lang", tr ? "tr" : "en");
    history.replaceState(null, "", url);
  }
  try {
    localStorage.setItem("doppel-lang", tr ? "tr" : "en");
  } catch {}
};
function menu(open) {
  $("#links").classList.toggle("open", open);
  $("#toggle").setAttribute("aria-expanded", open);
}
$("#toggle").onclick = () => menu(!$("#links").classList.contains("open"));
document.addEventListener("click", (e) => {
  if (!e.target.closest("#toggle")) menu(false);
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    menu(false);
    if (demo.classList.contains("large")) $("#expand-demo").click();
  }
});
const requested = new URLSearchParams(location.search).get("lang");
let preference;
try {
  preference = localStorage.getItem("doppel-lang");
} catch {}
if (["tr", "en"].includes(requested)) preference = requested;
language(preference ? preference === "tr" : navigator.language.toLowerCase().startsWith("tr"));
