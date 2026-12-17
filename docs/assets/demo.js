const form = $("#workflow"),
  demo = $("#demo"),
  nameInput = $("#name"),
  result = $("#result");
// Sekme açık kaldığı sürece yalnızca hedefleri sakla. Ad her çalıştırmada formdan alınır.
const recorded = new Map();
let playing = false,
  runId = 0,
  finished = null;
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
  const duration = noMotion() ? 90 : hit ? 610 : 970;
  for (const [i, target] of [0, ...targets].entries()) {
    if (id !== runId) return;
    demo.dataset.active = i;
    highlight(target);
    showDemo();
    if (i === 1 && !noMotion()) {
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
$("#expand-demo").onclick = () => {
  const open = demo.classList.toggle("large");
  $("#expand-demo").setAttribute("aria-pressed", open);
  updateTitles();
};
document.addEventListener("languagechange", showDemo);
prepare();
if (query.get("run") === "1") {
  const url = new URL(location.href);
  url.searchParams.delete("run");
  history.replaceState(null, "", url);
  document.fonts.ready.then(() => {
    if (demo.getBoundingClientRect().bottom > innerHeight)
      demo.scrollIntoView({ block: "start", behavior: "instant" });
    run();
  });
}
