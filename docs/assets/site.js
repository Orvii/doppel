"use strict";
const $ = (selector) => document.querySelector(selector);
const all = (selector) => [...document.querySelectorAll(selector)];
const motion = matchMedia("(prefers-reduced-motion: reduce)");
let tr = false;
const t = (english, turkish) => (tr ? turkish : english);
const original = new Map(all("[data-tr]").map((node) => [node, node.textContent]));
const tips = new Map(all("[data-title-tr]").map((node) => [node, node.title]));
const page = document.body.dataset.page;
const query = new URLSearchParams(location.search);
let preference,
  paused = false;
try {
  preference = localStorage.getItem("doppel-lang");
  paused = localStorage.getItem("doppel-motion") === "pause";
} catch {}
if (["tr", "en"].includes(query.get("lang"))) preference = query.get("lang");
const noMotion = () => paused || motion.matches;
const oldSections = ["demo", "how", "mcp", "install", "faq"];
const legacy = location.hash.slice(1);
if (page === "index" && oldSections.includes(legacy))
  location.replace(legacy + ".html" + location.search);
all("nav a").forEach((link) => {
  if (link.getAttribute("href") === (page === "index" ? "./" : page + ".html"))
    link.setAttribute("aria-current", "page");
});
all("[data-art]").forEach((el) => (el.innerHTML = drawIcon(el.dataset.art)));
if (page === "index") setupSky();
if (page === "animations") $(".marks [data-art]").innerHTML = pixelArt.machine();
let step = 0,
  command = query.get("tab") === "mcp" ? 2 : query.get("tab") === "desktop" ? 1 : 0;
const build = $("#commands code")?.textContent;
const commands = [build, "./target/debug/doppel", "./target/debug/doppel --mcp-config"];
const labels = ["doppel_observe", "doppel_record", "doppel_replay"];
const examples = [
  "<i>// Linux · AT-SPI</i>\n\n<b>[0]</b>  entry      Name\n<b>[1]</b>  list item  Blue\n<b>[2]</b>  list item  Green\n<b>[3]</b>  button     Save\n<b>[4]</b>  status     Ready",
  '<i>// actions</i>\n\n[\n  { "op": <b>"type"</b>, "target": 0,\n    "text": "Orvii" },\n  { "op": <b>"select"</b>, "target": 2 },\n  { "op": <b>"click"</b>, "target": 3 }\n]',
  '<i>// Saved Berkay Green</i>\n\n{\n  "cache": <b>"hit"</b>,\n  "actions": 3,\n  "turns": <b>0</b>,\n  "images": <b>0</b>\n}',
];
function showPanel(element) {
  if (!noMotion())
    element.animate(
      [
        { opacity: 0.3, transform: "translateY(7px)" },
        { opacity: 1, transform: "none" },
      ],
      { duration: 310, easing: "ease-out" },
    );
}
function showStep(index) {
  showPanel($("#example-code"));
  step = index;
  all("[data-step]").forEach((el, i) => el.setAttribute("aria-pressed", i === step));
  $("#tool-name").textContent = labels[step];
  $("#example-code").innerHTML = examples[step];
  $("#explain").textContent = [
    t(
      "The name field is target 0. The Save button is target 3.",
      "Ad alanının numarası 0, Kaydet düğmesinin numarası 3.",
    ),
    t(
      "Doppel records these three actions only after checking the final status.",
      "Doppel bu üç adımı kaydetmeden önce son durumu doğrular.",
    ),
    t(
      "The same steps saved Berkay in place of Orvii. The zero counts refer to Doppel’s planner and screenshots.",
      "Aynı adımlarla Orvii yerine Berkay kaydedildi. Doppel planlayıcıyı çağırmadı ve ekran görüntüsü almadı.",
    ),
  ][step];
}
function showCommand(index) {
  showPanel($("#commands code"));
  command = index;

  all("[data-cmd]").forEach((el, i) => el.setAttribute("aria-pressed", i === index));
  $("#commands code").textContent = commands[index];
  restoreCommand();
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
function setupCopy(button, content) {
  let timer;
  const label = button.querySelector("span");
  const icon = button.querySelector("use");
  function restore() {
    clearTimeout(timer);
    label.textContent = tr ? label.dataset.tr : original.get(label);
    icon.setAttribute("href", "#copy-icon");
  }
  button.onclick = async () => {
    const value = content.textContent;
    try {
      await navigator.clipboard.writeText(value);
      if (content.textContent !== value) return;
      label.textContent = t("Copied", "Kopyalandı");
      icon.setAttribute("href", "#check");
    } catch {
      window.getSelection().selectAllChildren(content);
      label.textContent = t("Selected", "Seçildi");
    }
    clearTimeout(timer);
    timer = setTimeout(restore, 2200);
  };
  return restore;
}
const restoreCommand = $("#copy") && setupCopy($("#copy"), $("#commands code"));
const restoreSample = $("#copy-sample") && setupCopy($("#copy-sample"), $("#sample"));
function updateTitles() {
  tips.forEach((en, el) => {
    el.title =
      el.id === "expand-demo" && $("#demo").classList.contains("large")
        ? t("Shrink demo", "Demoyu küçült")
        : tr
          ? el.dataset.titleTr
          : en;
    el.setAttribute("aria-label", el.title);
  });
  const machine = $(".machine");
  if (machine) {
    machine.title = t("Change expression", "İfadeyi değiştir");
    machine.setAttribute("aria-label", machine.title);
  }
}
let lastMotion;
function showMotion() {
  const button = $("#motion");
  document.documentElement.classList.toggle("still", noMotion());
  button.hidden = motion.matches;
  button.title = noMotion()
    ? t("Resume animations", "Animasyonları sürdür")
    : t("Pause animations", "Animasyonları duraklat");
  button.setAttribute("aria-label", button.title);
  button.querySelector("use").setAttribute("href", noMotion() ? "#play-icon" : "#pause");
  if (noMotion() !== lastMotion) {
    lastMotion = noMotion();
    document.dispatchEvent(new Event("motionchange"));
  }
}
$("#motion").onclick = () => {
  paused = !paused;
  try {
    localStorage.setItem("doppel-motion", paused ? "pause" : "play");
  } catch {}
  showMotion();
};
motion.addEventListener("change", showMotion);
function language(turkish) {
  tr = turkish;
  document.documentElement.lang = tr ? "tr" : "en";
  original.forEach((text, el) => (el.textContent = tr ? el.dataset.tr : text));
  $("#lang span").textContent = t("TR", "EN");
  $("#lang").setAttribute("aria-label", t("TR · Türkçe", "EN · English"));
  $("#toggle").setAttribute("aria-label", t("Menu", "Menü"));
  $("#links").setAttribute("aria-label", t("Navigation", "Gezinme"));
  $(".steps")?.setAttribute("aria-label", t("Workflow", "İş akışı"));
  $(".switch")?.setAttribute("aria-label", t("Commands", "Komutlar"));
  all("[data-doc]").forEach(
    (el) => (el.href = "https://github.com/Orvii/doppel" + t("#readme", "/blob/master/README.tr.md")),
  );
  all('a[href]:not([href^="#"])').forEach((el) => {
    const url = new URL(el.href);
    if (url.origin !== location.origin || url.pathname.endsWith(".svg")) return;
    url.searchParams.set("lang", document.documentElement.lang);
    el.href = url.href;
  });
  updateTitles();
  showMotion();
  if (restoreSample) restoreSample();
  if ($("#example")) showStep(step);
  if ($("#commands")) showCommand(command);
  document.dispatchEvent(new Event("languagechange"));
}
$("#lang").onclick = () => {
  language(!tr);
  const url = new URL(location.href);
  url.searchParams.set("lang", tr ? "tr" : "en");
  history.replaceState(null, "", url);
  try {
    localStorage.setItem("doppel-lang", tr ? "tr" : "en");
  } catch {}
};
// Dar ekranda ikinci plandaki denetimleri açılır menüye taşı.
const compact = matchMedia("(max-width: 740px)");
const githubLink = $(".actions .gh");
function compactNav() {
  menu(false);
  if (compact.matches) {
    $("#links").append(githubLink, $("#motion"));
  } else {
    $("#lang").before($("#motion"));
    $("#toggle").before(githubLink);
  }
}
compact.addEventListener("change", compactNav);
compactNav();
function menu(open) {
  $("#links").classList.toggle("open", open);
  $("#toggle").setAttribute("aria-expanded", open);
}
$("#toggle").onclick = () => menu(!$("#links").classList.contains("open"));
document.addEventListener("click", (e) => {
  if (!e.target.closest("#toggle, #motion")) menu(false);
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    if ($("#links").classList.contains("open")) $("#toggle").focus();
    menu(false);
    if ($("#demo")?.classList.contains("large")) $("#expand-demo").click();
  }
});
language(preference ? preference === "tr" : navigator.language.toLowerCase().startsWith("tr"));
const onScreen = new IntersectionObserver((entries) => {
  entries.forEach(({ target, isIntersecting }) => target.classList.toggle("offscreen", !isIntersecting));
});
all(".hero,.art,.figure,.flow").forEach((el) => onScreen.observe(el));
window.addEventListener("pageshow", (e) => {
  if (!e.persisted) return;
  try {
    paused = localStorage.getItem("doppel-motion") === "pause";
    showMotion();
  } catch {}
});
