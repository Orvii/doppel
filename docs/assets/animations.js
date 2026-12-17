"use strict";
// Adres çubuğundaki değer yalnızca bu sabit listeden bir sahne seçebilir.
const films = [
  [
    "text-only",
    "Text-only control",
    "Metinle kontrol",
    "A text model sees numbered controls. Watch each field light up as the agent acts.",
    "Metin modeli alanları numaralarıyla tanır. Ajan işlem yaparken eşleşen alanları izle.",
  ],
  [
    "action-cache",
    "Action cache",
    "İşlem önbelleği",
    "Compare the first plan with a matching replay. The timings illustrate the flow.",
    "İlk planı ve kayıtlı adımların tekrarını karşılaştır. Süreler örnek amaçlıdır.",
  ],
  [
    "workflow-replay",
    "Workflow replay",
    "Akışı tekrarla",
    "The same steps work with a new name when the initial window state matches.",
    "Pencerenin başlangıç durumu eşleşirse aynı adımlar yeni bir adla uygulanabilir.",
  ],
  [
    "safety",
    "Safety checks",
    "Güvenlik kontrolleri",
    "A changed target stops the remaining actions. Earlier changes stay in place.",
    "Hedef değişirse kalan adımlar durur. Önceki değişiklikler korunur.",
  ],
  [
    "agent-harness",
    "Agent architecture",
    "Ajan mimarisi",
    "Follow a request through the desktop app or MCP server to the shared Rust engine.",
    "Masaüstünden veya MCP sunucusundan gelen bir isteğin ortak Rust motoruna nasıl ulaştığını izle.",
  ],
  [
    "installation",
    "Installation",
    "Kurulum",
    "See the build, tests and offline example. Open Quickstart to copy the current commands.",
    "Derlemeyi, testleri ve çevrimdışı örneği izle. Güncel komutları Kurulum sayfasından kopyalayabilirsin.",
  ],
  [
    "footer",
    "Execution loop",
    "İşlem döngüsü",
    "Observe, plan, act and verify the result.",
    "Pencereyi oku, planla, uygula ve sonucu doğrula.",
  ],
  [
    "perception",
    "Perception",
    "Algılama",
    "Explores different inputs. The current driver reads accessibility text only.",
    "Farklı girdi türleri için tasarım çalışması. Mevcut sürücü yalnızca erişilebilirlik metnini okur.",
    true,
  ],
  [
    "prompt-demo",
    "Prompt ideas",
    "Komut fikirleri",
    "Ideas for future workflows. These examples are illustrative.",
    "Olası iş akışları için fikirler. Bu örnekler gelecek sürümlere yönelik.",
    true,
  ],
  [
    "hero",
    "Document sorting",
    "Belge düzenleme",
    "A design study for organizing files across a desktop.",
    "Masaüstündeki dosyaları düzenlemeye yönelik bir tasarım çalışması.",
    true,
  ],
  [
    "parallel-desktops",
    "Parallel desktops",
    "Paralel masaüstleri",
    "A concept for independent workspaces. Doppel currently targets one Linux window.",
    "Bağımsız çalışma alanları fikri. Doppel şu anda tek bir Linux penceresiyle çalışır.",
    true,
  ],
];
const actors = [
  ["poz-bosta", "Idle", "Bekliyor"],
  ["poz-bosta-b", "Looking", "Bakıyor"],
  ["poz-dusun", "Thinking", "Düşünüyor"],
  ["poz-dusun-b", "Curious", "Meraklı"],
  ["poz-is", "Working", "Çalışıyor"],
  ["poz-is-b", "Focused", "Odaklandı"],
  ["poz-ofis", "Office", "Ofiste"],
  ["poz-ofis-b", "Reading", "Okuyor"],
  ["poz-bitti", "Done", "Bitti"],
  ["poz-hata", "Error", "Hata"],
  ["gozler", "Eyes", "Gözler"],
  ["bloub", "Silhouette", "Siluet"],
];
const screenRoot = $("#screen").attachShadow({ mode: "open" });
const timeline = $("#timeline"),
  toggleFilm = $("#pause-film"),
  player = $(".player");
let scene = Math.max(
  0,
  films.findIndex((row) => row[0] === query.get("scene")),
);
let animations = [],
  playingFilm = !noMotion(),
  timer,
  generation = 0;
const filmName = (row) => t(row[1], row[2]);
function galleryText() {
  const row = films[scene];
  $("#scene-name").textContent = filmName(row);
  $("#story").textContent = t(row[3], row[4]);
  $("#category").textContent = row[5] ? t("Concept", "Konsept") : t("Walkthrough", "Anlatım");
  $("#scenes").innerHTML = films
    .map(
      (f, i) =>
        `<button data-scene="${i}" aria-pressed="${scene === i}"><b>${String(i + 1).padStart(2, "0")}</b>${filmName(f)}${f[5] ? "<small>" + t("Concept", "Konsept") + "</small>" : ""}</button>`,
    )
    .join("");
  $("#cast").innerHTML = actors
    .map(
      (f) =>
        `<a href="assets/agents/${f[0]}.svg" target="_blank" rel="noopener"><img alt="" width="96" height="96" src="assets/agents/${f[0]}.svg"><span>${filmName(f)}</span></a>`,
    )
    .join("");
  filmButton();
}
function filmButton() {
  toggleFilm.title = playingFilm
    ? t("Pause scene", "Sahneyi duraklat")
    : t("Play scene", "Sahneyi oynat");
  toggleFilm.setAttribute("aria-label", toggleFilm.title);
  toggleFilm.querySelector("use").setAttribute("href", playingFilm ? "#pause" : "#play-icon");
}
function position() {
  if (!animations.length) return;
  const first = animations[0],
    duration = first.effect.getTiming().duration;
  const elapsed = (first.currentTime ?? 0) % duration;
  timeline.value = Math.round((elapsed * 1000) / duration);
  $("#time").textContent = Math.floor(elapsed / 1000) + " / " + duration / 1000 + "s";
}
function playback(play) {
  playingFilm = play;
  clearInterval(timer);
  const visible = play && !document.hidden;
  animations.forEach((anim) => (visible ? anim.play() : anim.pause()));
  if (visible && animations.length) timer = setInterval(position, 100);
  filmButton();
  position();
}
function seek(ratio) {
  animations.forEach((anim) => (anim.currentTime = ratio * (anim.effect.getTiming().duration - 1)));
  position();
}
async function selectFilm(index) {
  const version = ++generation;
  $("#screen").scrollTo(0, 0);
  scene = (index + films.length) % films.length;
  const file = "assets/animations/" + films[scene][0] + ".svg";
  const url = new URL(location.href);
  url.searchParams.set("scene", films[scene][0]);
  history.replaceState(null, "", url);
  $("#open-svg").href = file;
  all("[data-scene]").forEach((button, i) => button.setAttribute("aria-pressed", scene === i));
  const currentButton = $('[data-scene="' + scene + '"]');
  const list = $("#scenes");
  if (
    currentButton.offsetTop < list.scrollTop ||
    currentButton.offsetTop + currentButton.offsetHeight > list.scrollTop + list.clientHeight
  )
    list.scrollTop = currentButton.offsetTop;
  $("#scene-name").textContent = filmName(films[scene]);
  $("#category").textContent = films[scene][5] ? t("Concept", "Konsept") : t("Walkthrough", "Anlatım");
  $("#story").textContent = t(films[scene][3], films[scene][4]);
  animations = [];
  clearInterval(timer);
  timeline.disabled = true;
  try {
    const response = await fetch(file);
    if (!response.ok) throw Error(response.status);
    const xml = await response.text();
    if (version !== generation) return;
    // SVG kurallarını sayfanın dışına taşırma. Hareket tercihini oynatıcı yönetir.
    screenRoot.innerHTML =
      "<style>svg{display:block;width:100%;height:100%}:host(.zoomed) svg{width:max(1100px,160%);height:auto}</style>" +
      xml.replace(/@media\s*\(prefers-reduced-motion:reduce\)\{\*\{animation:none!important\}\}/g, "");
    animations = screenRoot.getAnimations();
    timeline.disabled = !animations.length;
    playback(playingFilm);
    if (!playingFilm) seek(0.3);
  } catch {
    if (version === generation)
      screenRoot.innerHTML =
        '<img src="' + file + '" alt="" style="width:100%;height:100%;object-fit:contain">';
  }
}
$("#scenes").onclick = (e) => {
  const button = e.target.closest("button");
  if (button) selectFilm(Number(button.dataset.scene));
};
$("#back").onclick = () => selectFilm(scene - 1);
$("#next").onclick = () => selectFilm(scene + 1);
toggleFilm.onclick = () => playback(!playingFilm);
timeline.oninput = () => seek(Number(timeline.value) / 1000);
document.addEventListener("visibilitychange", () => playback(playingFilm));
document.addEventListener("languagechange", galleryText);
document.addEventListener("motionchange", () => playback(!noMotion()));
$("#wide").onclick = async () => {
  if (document.fullscreenElement) return document.exitFullscreen();
  try {
    await player.requestFullscreen();
  } catch {
    player.classList.toggle("big");
  }
};
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") player.classList.remove("big");
});
galleryText();
selectFilm(scene);
const frame = $("#screen");
$("#zoom").onclick = () => {
  const zoom = frame.classList.toggle("zoomed");
  $("#zoom").setAttribute("aria-pressed", zoom);
  frame.tabIndex = zoom ? 0 : -1;
};
function previewMotion() {
  $("#animated-brand").src = noMotion() ? "assets/brand/logo.svg" : "assets/brand/logo-animated.svg";
}
document.addEventListener("motionchange", previewMotion);
previewMotion();
