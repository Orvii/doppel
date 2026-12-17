"use strict";
// Bu örnekler yalnızca tarayıcıda gösterilir. Masaüstüne istek gitmez.
(() => {
  const tasks = [
    {
      prompt: ["Open Calculator and multiply 42 by 17.", "Hesap makinesini aç ve 42 × 17 hesapla."],
      app: ["Calculator", "Hesap makinesi"],
      steps: [["Open", "Aç"], ["Calculate", "Hesapla"], ["Verify", "Doğrula"]],
      result: ["714", "714"],
      detail: ["42 × 17", "42 × 17"],
      pose: "dusun",
    },
    {
      prompt: ["Start a new note and type “Hello from Doppel”.", "Yeni bir not aç ve “Merhaba Orvii” yaz."],
      app: ["Text editor", "Metin düzenleyici"],
      steps: [["Open", "Aç"], ["Type", "Yaz"], ["Verify", "Doğrula"]],
      result: ["Hello from Doppel", "Merhaba Orvii"],
      detail: ["Untitled", "Adsız"],
      pose: "is",
    },
    {
      prompt: ["Enter Orvii, select green and save the form.", "Ad alanına Orvii yaz, yeşili seç ve kaydet."],
      app: ["Preferences", "Tercihler"],
      steps: [["Type", "Yaz"], ["Select", "Seç"], ["Save", "Kaydet"]],
      result: ["Orvii · Green", "Orvii · Yeşil"],
      detail: ["Saved", "Kaydedildi"],
      pose: "bitti",
    },
  ];
  const root = document.querySelector(".examples");
  const buttons = [...root.querySelectorAll("button")];
  let selected = 0;
  function render() {
    const task = tasks[selected];
    const lang = document.documentElement.lang === "tr" ? 1 : 0;
    buttons.forEach((button, i) => button.setAttribute("aria-pressed", String(i === selected)));
    root.dataset.task = selected;
    root.querySelector(".request p").textContent = task.prompt[lang];
    root.querySelector(".request img").src = "assets/agents/poz-" + task.pose + ".svg";
    root.querySelector(".task-steps").replaceChildren(...task.steps.map((step) => {
      const span = document.createElement("span");
      span.textContent = step[lang];
      return span;
    }));
    root.querySelector(".mini-title span").textContent = task.app[lang];
    const detail = document.createElement("small");
    detail.textContent = task.detail[lang];
    root.querySelector(".mini-result").replaceChildren(detail, task.result[lang]);
  }
  buttons.forEach((button, i) => button.addEventListener("click", () => {
    selected = i;
    render();
  }));
  document.addEventListener("languagechange", render);
  render();
})();
