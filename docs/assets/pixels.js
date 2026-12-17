// Küçük bir piksel ızgarasında çizip ekranın çözünürlüğüne göre ölçekle.
const pixelArt = (() => {
  const path = (d, fill) => `<path d="${d}" fill="${fill}"/>`;
  const rect = (x, y, w, h, fill, cls = "") =>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" class="${cls}"/>`;
  const repeat = (n, draw) => Array.from({ length: n }, (_, i) => draw(i)).join("");
  const svg = (w, h, inside) =>
    `<svg xmlns="http://www.w3.org/2000/svg" class="pixels" aria-hidden="true" viewBox="0 0 ${w} ${h}">${inside}</svg>`;
  const group = (x, y, inside, cls = "") =>
    `<g transform="translate(${x} ${y})"><g class="${cls}">${inside}</g></g>`;
  const black = "#09091b",
    ink = "#251f3f",
    purple = "#73639a",
    purple2 = "#9588b3",
    shadow = "#b8abbd",
    cream = "#ffefd1",
    paper = "#fffcdc",
    white = "#fff",
    green = "#c2ff57",
    teal = "#4ee1be";
  const star = (x, y, c, s = 1) =>
    group(
      x,
      y,
      `<g transform="scale(${s})">${path("M-1 -6h2v4h1v1h4v2H2v1H1v4h-2V2h-1V1h-4v-2h4v-1h1z", c)}</g>`,
      "twinkle",
    );
  function windowIcon() {
    return (
      path("M2 1h35v2h2v25h-2v2H2v-2H0V3h2z", black) +
      rect(2, 3, 35, 25, "#9383dd") +
      rect(3, 3, 33, 23, "#c5b9ff") +
      rect(3, 3, 33, 5, "#ac8fff") +
      rect(4, 3, 31, 1, "#f3e6ff") +
      rect(4, 9, 31, 16, "#262246") +
      repeat(3, (i) => rect(6 + i * 4, 5, 2, 2, ink)) +
      path("M8 12h3v2h2v2h2v2h-2v2h-2v2H8v-3h2v-1h2v-2h-2v-1H8z", green) +
      rect(17, 20, 9, 2, white, "pulse")
    );
  }
  function disk() {
    return (
      path("M1 1h26v2h2v2h2v25H1z", black) +
      path("M3 3h23v2h2v2h1v21H3z", "#6a64bf") +
      path("M3 3h22v2h2v21H3z", "#b39bff") +
      rect(4, 4, 2, 20, "#ead9ff") +
      rect(9, 3, 14, 10, "#4b416e") +
      rect(11, 3, 10, 9, "#e3daff") +
      rect(14, 4, 4, 7, "#7268a9") +
      rect(8, 16, 17, 12, ink) +
      rect(9, 17, 15, 11, "#eeecff") +
      rect(9, 17, 15, 3, "#80ecbb") +
      rect(11, 22, 10, 1, purple) +
      rect(11, 25, 8, 1, purple) +
      rect(26, 24, 2, 2, ink)
    );
  }
  function folder() {
    return (
      path("M0 5h13v3h19v18H0z", black) +
      path("M2 7h10v3h18v14H2z", "#ff9546") +
      path("M1 12h32v5h-1v5h-1v5H0v-8h1z", black) +
      path("M3 13h28v4h-1v5h-1v3H2v-6h1z", "#ffd776") +
      rect(3, 14, 27, 2, "#fff5b4") +
      rect(3, 23, 26, 2, "#ffb54d") +
      rect(21, 19, 6, 2, "#fff9ce")
    );
  }
  function cursor(c) {
    return (
      path("M0 0h4v3h3v3h3v3h3v3h3v3h3v4h-7v3h2v4H8v-4H6v-4H5v2H3v2H0z", black) +
      path("M2 3h1v2h3v3h3v3h3v3h3v2h2v1H9v3h2v4H9v-4H7v-4H5v1H3v2H2z", c) +
      rect(2, 4, 1, 12, white)
    );
  }
  function monitor() {
    // Döşeli kasa, yandaki hava kanalları ve piksel gölgeleri.
    const shell =
      path(
        "M60 37h3v-4h6v-2h5v-2h5v-2h6v-2h5v-2h6v-2h7v-2h76v2h6v3h4v5h3v83h-2v6h-4v3h-6v3h-6v3h-6v3h-6v3h-5v5h-5v3H65v-3h-5v-4h-3V42h3z",
        black,
      ) +
      path(
        "M62 37h4v-2h5v-2h5v-2h5v-2h6v-2h5v-2h6v-2h6v-2h73v2h6v3h4v5h2v80h-2v5h-4v3h-6v3h-6v3h-6v3h-6v3h-6v-94z",
        purple,
      ) +
      path(
        "M64 36h5v-2h6v-2h5v-2h5v-2h6v-2h6v-2h6v-2h74v2h5v2h3v3h-5v2h-6v2h-5v2h-6v2h-6v2H64z",
        "#e6d7c9",
      ) +
      path("M76 34h5v-2h6v-2h5v-2h6v-2h6v-2h66v2h-6v2h-6v2h-6v2h-6v2z", "#fcf0d8") +
      path("M151 37h7v-2h6v-2h6v-2h6v-2h6v-2h4v5h2v77h-2v5h-4v3h-6v3h-6v3h-6v3h-6v3h-7z", purple2) +
      path("M153 38h5v-2h6v-2h6v-2h6v-2h6v-2h3v4h1v72h-6v3h-7v3h-6v3h-8v3h-6z", "#baaec3") +
      path("M158 38h4v-2h6v-2h6v-2h6v-2h4v14h-6v5h-6v6h-6v6h-8z", "#dbced0") +
      repeat(
        6,
        (i) =>
          rect(163 + i * 4, 54 - i * 2, 2, 21, shadow) +
          rect(163 + i * 4, 54 - i * 2, 2, 19, "#625882") +
          rect(163 + i * 4, 54 - i * 2, 1, 18, ink),
      ) +
      repeat(
        6,
        (i) =>
          rect(162 + i * 4, 102 - i * 2, 2, 15, "#dfd3d4") +
          rect(162 + i * 4, 102 - i * 2, 2, 13, "#584b79"),
      ) +
      repeat(8, (i) => rect(184, 33 + i * 9, 2, 5, "#e1fcb6")) +
      path("M65 35h84v2h5v3h3v89h-2v5h-4v3H65v-2h-4v-4h-2V42h2v-4h4z", "#d2c2bd") +
      path("M66 35h82v2h4v3h2v86h-2v4h-4v2H65v-2h-3V43h2v-5h2z", cream) +
      rect(66, 35, 82, 2, white) +
      rect(62, 41, 2, 81, paper) +
      path("M63 114h60v-4h16v-5h14v23h-3v3H65v-2h-2z", "#f0ddc2") +
      rect(66, 131, 83, 2, "#ecd4bc") +
      rect(66, 135, 85, 2, purple2) +
      path("M70 44h73v2h4v4h2v51h-2v5h-4v3H71v-2h-4v-5h-1V51h2v-4h2z", white) +
      path("M71 43h72v2h4v5h1v50h-2v5h-4v2H71v-2h-4v-4h-1V50h2v-4h3z", "#978895") +
      path("M74 46h66v2h4v4h2v45h-2v5h-4v2H73v-2h-4v-6h-1V53h2v-4h4z", ink) +
      path("M75 48h64v2h4v4h1v41h-2v5h-4v2H75v-2h-4v-5h-1V54h2v-4h3z", "#070e1b") +
      rect(103, 115, 42, 7, paper) +
      rect(103, 114, 42, 6, "#b1a1a6") +
      rect(104, 115, 40, 4, ink) +
      rect(105, 115, 38, 2, black) +
      rect(135, 122, 9, 2, purple2) +
      rect(69, 115, 11, 6, shadow) +
      rect(70, 116, 9, 4, ink) +
      rect(71, 116, 7, 3, green, "power") +
      repeat(3, (i) => rect(84 + i * 4, 116, 2, 4, "#c6b4ac")) +
      path("M67 137h82v5h-5v3H71v-2h-4z", black) +
      rect(71, 137, 74, 4, purple) +
      rect(73, 137, 70, 2, shadow);
    const screen =
      `<defs><radialGradient id="glass"><stop stop-color="#204833"/><stop offset=".73" stop-color="#133528"/><stop offset="1" stop-color="#102224"/></radialGradient></defs>` +
      path("M78 50h58v2h5v4h1v37h-2v5h-5v2H78v-2h-5v-4h-1V56h2v-4h4z", "url(#glass)") +
      path("M77 53h21v2H88v2h-7v6h-4v7h-2V57h2z", "#55897a77") +
      rect(79, 54, 6, 2, "#c4ffec99") +
      rect(76, 58, 2, 4, "#92ecb780") +
      path("M139 83h1v10h-2v3h-6v-2h4v-3h3z", "#448d6e88") +
      group(0, 0, rect(75, 52, 64, 2, "#bdff9f1f"), "scan") +
      `<g class="face"><g class="look"><g class="eyes">${[89, 116].map((x) => rect(x, 64, 9, 15, green) + rect(x + 2, 62, 5, 19, green) + rect(x + 1, 65, 3, 4, "#fcffb4")).join("")}</g>
 <g class="hearts">${[85, 112].map((x) => group(x, 64, path("M2 0h5v2h3V0h5v2h2v6h-2v2h-2v2h-2v2H9v2H8v-2H6v-2H4v-2H2V8H0V2h2z", "#ffaaec"))).join("")}</g>
 ${path("M99 81h3v3h3v1h4v-1h3v-3h3v4h-2v2h-3v1h-6v-1h-3v-2h-2z", green) + rect(82, 80, 7, 2, "#ff96c6") + rect(125, 80, 7, 2, "#ff96c6")}</g></g>
 <g class="codeface">${path("M89 63h5v4h4v3h4v4h-4v3h-4v4h-5v-5h4v-3h3v-2h-3v-3h-4z", green) + rect(107, 78, 18, 4, green, "pulse")}</g>` +
      repeat(23, (i) => rect(73, 53 + i * 2, 68, 1, "#08182520"));
    return shell + screen;
  }
  function keys() {
    return (
      path("M55 142h98v3h3v8h2v7h2v12h-2v3H34v-3h-2v-8h3v-4h4v-4h4v-4h4v-4h4v-4h4z", black) +
      path("M56 144h96v4h2v8h2v6h2v9H35v-6h3v-4h4v-4h4v-4h4v-4h4v-3h2z", shadow) +
      rect(36, 166, 121, 5, purple2) +
      rect(36, 166, 121, 3, cream) +
      path("M56 144h95v4h2v8h2v6h2v4H37v-3h4v-4h4v-4h4v-4h4v-4h3z", cream) +
      repeat(4, (r) =>
        repeat(12, (c) => {
          const x = 56 - r * 4 + c * (8 + r * 0.4),
            y = 146 + r * 5;
          if (r === 3 && c > 2 && c < 8) return "";
          const w = c === 2 && r === 3 ? 54 : 7 + r * 0.4;
          return group(
            Math.round(x),
            y,
            rect(0, 0, w, 4, ink) +
              rect(0, 0, w - 1, 3, purple2) +
              rect(
                1,
                0,
                w - 2,
                2,
                (c === 0 || c === 11) && r !== 3 ? (r === 2 ? green : "#aa98fa") : paper,
              ),
            (r + c) % 4 === 0 ? "key key" + r : "",
          );
        }),
      )
    );
  }
  function mouse() {
    return (
      path(
        "M179 114h20v2h7v3h4v4h2v8h-2v4h-4v3h-9v2h-9v2h-4v4h-4v-7h4v-2h8v-2h11v-3h4v-9h-3v-3h-6v-2h-19z",
        purple2,
      ) +
      path("M176 143h13v2h4v5h2v13h-3v4h-20v-2h-3v-11h2v-6h3v-3h2z", black) +
      path("M177 145h11v2h3v6h2v9h-3v2h-17v-2h-2v-7h2v-6h2v-2h2z", purple2) +
      path("M177 145h11v2h2v6h1v5h-3v3h-15v-7h2v-5h2z", cream) +
      rect(175, 152, 15, 2, "#b1a3b9") +
      rect(182, 145, 2, 8, purple) +
      rect(181, 147, 3, 4, green) +
      rect(175, 155, 2, 5, white)
    );
  }
  function machine() {
    return svg(
      256,
      192,
      `
 <defs><radialGradient id="aura"><stop stop-color="#9583ff" stop-opacity=".33"/><stop offset="1" stop-color="#704aff" stop-opacity="0"/></radialGradient></defs>
 <ellipse cx="123" cy="137" rx="122" ry="54" fill="url(#aura)"/>
 <ellipse cx="125" cy="146" rx="91" ry="14" fill="#070718" opacity=".7"/>
 ${group(10, 43, windowIcon(), "float termlet") + group(205, 24, disk(), "float cassette") + group(218, 110, folder(), "float files")}
 ${monitor() + mouse() + keys()}
 ${group(144, 88, cursor(green), "pointer-fly")}
 ${star(43, 25, white, 0.8) + star(12, 111, green, 0.8) + star(217, 81, "#d9afff", 1) + star(187, 10, green, 0.55) + star(245, 61, white, 0.6) + star(24, 150, white, 0.5) + star(73, 8, "#b6a0ff", 0.6)}
 `,
    );
  }
  return { machine, svg, group, star, cursor, folder, disk, windowIcon, rect, path, repeat };
})();

// Sayfaların küçük çizimleri aynı paleti ve ortak parçaları kullanır.
function drawIcon(type) {
  const { path, rect, group, star, svg, cursor, windowIcon, disk, folder } = pixelArt;
  const lime = "#baff51",
    lilac = "#bb9cff",
    ink = "#171329";
  const figures = {
    read:
      group(14, 11, windowIcon(), "float") +
      group(
        43,
        28,
        rect(0, 0, 20, 14, ink) +
          rect(1, 1, 18, 12, lime) +
          rect(4, 4, 11, 2, ink) +
          rect(4, 8, 7, 2, ink),
        "float files",
      ),
    act:
      group(24, 9, cursor(lilac), "float") +
      group(35, 16, cursor(lime), "tap") +
      group(
        10,
        36,
        rect(0, 0, 23, 8, "#9a83dc") + rect(0, 0, 23, 6, "#e6dcff") + rect(5, 2, 13, 2, ink),
        "power",
      ),
    replay:
      group(18, 10, disk(), "float") +
      group(
        47,
        33,
        path(
          "M-2-10h8v2h4v4h2v8h-3v-7H6v-3H0v4l-8-6 8-6v4zM-9-4v7h3v3H0V2l8 6-8 6v-4h-6V8h-4V4h-2v-8z",
          lime,
        ),
        "spin",
      ),
    install:
      group(17, 15, folder(), "float") +
      group(27, 3, path("M4 0h8v10h4v3h-3v3h-3v3H6v-3H3v-3H0v-3h4z", lime), "float files"),
    help: group(
      17,
      9,
      path("M0 0h36v26H19v3h-4v3h-4v-6H0z", lilac) +
        rect(3, 3, 30, 20, ink) +
        path("M12 6h12v8h-4v3h-4v-5h4V9h-5v2h-3z", lime) +
        rect(16, 18, 4, 3, lime, "pulse"),
      "float",
    ),
    agent: group(
      15,
      7,
      rect(18, 0, 4, 10, lilac) +
        rect(16, 0, 8, 5, lime, "power") +
        rect(0, 14, 40, 12, lilac) +
        rect(4, 8, 32, 25, "#efe2f9") +
        rect(7, 12, 26, 16, ink) +
        group(0, 0, rect(12, 16, 5, 8, lime) + rect(23, 16, 5, 8, lime), "eyes") +
        rect(7, 33, 7, 3, lilac) +
        rect(26, 33, 7, 3, lilac),
      "float",
    ),
    shield: group(
      18,
      7,
      path("M16 0h4v3h8v2h6v17h-3v5h-4v4h-6v4h-8v-4H8v-4H4v-5H1V5h6V3h9z", lime) +
        path("M9 17h4v3h3v-3h3v-3h3v-3h4v6h-3v3h-3v3h-3v3h-5v-3H9z", ink),
      "float",
    ),
  };
  return svg(
    70,
    52,
    star(7, 18, lime, 0.45) + star(58, 8, "#fff9cf", 0.65) + star(63, 40, lilac, 0.4) + figures[type],
  );
}
function setupSky() {
  const { repeat, svg, rect, group, star, machine } = pixelArt;
  const computer = $(".machine");
  computer.innerHTML = machine();
  let seed = 146;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const specks = repeat(310, (i) => {
    const x = random() * 700,
      y = random() * 340,
      k = i % 7 === 0 ? 1 : 0.6;
    const color = ["#bfaaff88", "#f0fff977", "#adf1d277", "#a985f6aa"][i % 4];
    return i % 17 === 0 ? star(x, y, color, 0.48) : rect(x, y, k, k, color);
  });
  $("#sky").innerHTML = svg(
    700,
    340,
    specks +
      repeat(3, (i) =>
        group(
          230 + i * 170,
          28 + i * 21,
          rect(0, 0, 2, 2, "white") + rect(2, 0, 30, 1, "#b899ff80"),
          "meteor",
        ),
      ),
  );
  const look = $(".look");
  const modes = ["smile", "love", "terminal"];
  let mode = 0;
  computer.onclick = () => {
    mode = (mode + 1) % modes.length;
    computer.dataset.mode = modes[mode];
  };
  const hero = $(".hero");
  hero.addEventListener("pointermove", (event) => {
    if (event.pointerType !== "mouse" || noMotion()) return;
    const bounds = computer.getBoundingClientRect();
    const dx = (event.clientX - bounds.left) / bounds.width - 0.42;
    const dy = (event.clientY - bounds.top) / bounds.height - 0.39;
    const clamp = (v) => Math.min(4, Math.max(-4, Math.round(v * 9)));
    look.style.transform = "translate(" + clamp(dx) + "px," + clamp(dy) + "px)";
  });
  hero.onpointerleave = () => (look.style.transform = "");
}
