"use strict";
const $ = (selector) => document.querySelector(selector);
const all = (selector) => [...document.querySelectorAll(selector)];
const motion = matchMedia("(prefers-reduced-motion: reduce)");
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
  finished = null;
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
const restoreCommand = setupCopy($("#copy"), $("#commands code"));
const restoreSample = setupCopy($("#copy-sample"), $("#sample"));
$("#config").onclick = () => showCommand(2);
const color = () => form.elements.color.value;
const colorLabel = () => (color() === "Green" ? t("Green", "Yeşil") : t("Blue", "Mavi"));
const mock = $(".mock");
const recordedSteps = () => recorded.get(color());
const field = (id) => mock.querySelector('[data-target="' + id + '"]');
const output = { text: "", selected: null, saved: false };
let current = 0;

function highlight(id) {
  current = id;
  all("[data-target]").forEach((el) => el.classList.toggle("active", Number(el.dataset.target) === id));
  const dest = field(id).getBoundingClientRect(),
    box = mock.getBoundingClientRect();
  const x = Math.min(box.width - 78, dest.x - box.x + dest.width * (id === 0 ? 0.72 : 0.62));
  const y = Math.min(box.height - 52, dest.y - box.y + dest.height * 0.46);
  $("#pointer").style.transform = "translate(" + x + "px," + y + "px)";
}
new ResizeObserver(() => highlight(current)).observe(mock);
all("[data-target]").forEach((el) => {
  el.onpointerenter = () => {
    if (!playing) highlight(Number(el.dataset.target));
  };
});

function renderWindow() {
  $("#typed").textContent = output.text;
  $("#arg").textContent = t("Name", "Ad") + ' "' + output.text + '"';
  for (const i of [1, 2]) {
    const selected = output.selected === i;
    field(i).classList.toggle("chosen", selected);
    $('.tree [data-target="' + i + '"] span').textContent =
      (i === 1 ? t("Blue", "Mavi") : t("Green", "Yeşil")) + (selected ? " ✓" : "");
  }
  const status = output.saved
    ? t("Saved ", "Kaydedildi · ") + output.text + " · " + colorLabel()
    : t("Ready", "Hazır");
  $("#status").textContent = status;
  $("#evidence").textContent = status;
}

const nextName = () => (nameInput.value.trim() === "Berkay" ? "Orvii" : "Berkay");
$("#again").onclick = () => {
  nameInput.value = nextName();
  run();
};
function showDemo() {
  $("#again").hidden = !finished;
  $("#again span").textContent = t("Try " + nextName(), nextName() + " ile dene");
  const hit = recordedSteps();
  const name = nameInput.value.trim();
  $("#phase").textContent = playing
    ? t("Running", "Çalışıyor")
    : finished
      ? finished.hit
        ? t("Replayed", "Tekrarlandı")
        : t("Recorded", "Kaydedildi")
      : t("Preview", "Önizleme");
  $("#run span").textContent = playing
    ? t("Running…", "Çalışıyor…")
    : hit
      ? t("Replay", "Tekrarla")
      : t("Run", "Çalıştır");
  result.textContent = playing
    ? [
        t(
          "Reading the numbered controls in Preferences.",
          "Tercihler penceresindeki numaralı alanlar okunuyor.",
        ),
        t("Typing the name in field [0].", "Ad [0] numaralı alana yazılıyor."),
        t("Selecting ", "Renk seçiliyor · ") +
          colorLabel() +
          " [" +
          (color() === "Green" ? 2 : 1) +
          "].",
        t(
          "Clicking Save [3] and checking the status [4].",
          "Kaydet düğmesine [3] basılıyor ve sonuç [4] doğrulanıyor.",
        ),
      ][Number(demo.dataset.active)]
    : finished
      ? finished.hit
        ? t(
            "Saved " + name + " in " + colorLabel() + " using the same three steps. No new plan needed.",
            name +
              " · " +
              colorLabel() +
              " kaydedildi. Aynı üç adım yeni bir plan oluşturmadan uygulandı.",
          )
        : t(
            "Three steps recorded. Change the name and replay to reuse them.",
            "Üç adım kaydedildi. Aynı adımları kullanmak için adı değiştirip Tekrarla’ya bas.",
          )
      : hit
        ? t(
            "This color has a saved workflow. Replay it with a new name.",
            "Bu renk için kayıtlı bir akış var. Yeni bir adla tekrarlayabilirsin.",
          )
        : t(
            "Choose a name and color, then run the task. The numbers connect each control to the text your agent reads.",
            "Ad ve renk seçip çalıştır. Her numara, penceredeki bir öğeyi ajanın okuduğu metinle eşleştirir.",
          );
  renderWindow();
}

function prepare() {
  runId++;
  playing = false;
  finished = null;
  demo.classList.remove("running", "done");
  delete demo.dataset.active;
  form.querySelectorAll("input,select,button").forEach((el) => (el.disabled = false));
  output.text = nameInput.value.trim();
  output.selected = color() === "Green" ? 2 : 1;
  output.saved = false;
  highlight(0);
  showDemo();
}
form.addEventListener("input", prepare);
$("#reset").onclick = () => {
  form.reset();
  recorded.clear();
  prepare();
};

async function run() {
  if (playing || !form.reportValidity()) return;
  prepare();
  const id = runId;
  const hit = !!recordedSteps();
  const targets = recordedSteps() ?? [0, color() === "Green" ? 2 : 1, 3];
  const name = nameInput.value.trim();
  playing = true;
  form.querySelectorAll("input,select,button").forEach((el) => (el.disabled = true));
  demo.classList.add("running");
  output.text = "";
  output.selected = null;
  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  const duration = motion.matches ? 90 : hit ? 610 : 970;
  for (const [i, target] of [0, ...targets].entries()) {
    if (id !== runId) return;
    demo.dataset.active = i;
    highlight(target);
    showDemo();
    if (i === 1 && !motion.matches) {
      const letters = Array.from(name);
      for (const letter of letters) {
        await wait(duration / letters.length);
        if (id !== runId) return;
        output.text += letter;
        renderWindow();
      }
    } else {
      await wait(duration);
      if (id !== runId) return;
      if (i === 1) output.text = name;
      if (i === 2) output.selected = target;
      if (i === 3) output.saved = true;
    }
  }
  recorded.set(color(), targets);
  playing = false;
  finished = { hit };
  demo.classList.remove("running");
  demo.classList.add("done");
  form.querySelectorAll("input,select,button").forEach((el) => (el.disabled = false));
  highlight(4);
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
    "Doppel — Control Linux apps with text",
    "Doppel — Linux uygulamalarını metinle yönet",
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
  restoreSample();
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
prepare();
