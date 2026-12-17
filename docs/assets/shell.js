"use strict";
document.querySelector("#shell").innerHTML =
  `<svg aria-hidden="true" class="icons" xmlns="http://www.w3.org/2000/svg">
      <symbol id="mark" viewBox="0 0 32 32" stroke="none">
<path fill="#eeeaff" d="M1 1h3v3h3v3h3v3h3v3h3v3h3v3h-9v-2h5v-1h-2v-2h-3v-3H7V8H4v12h2v-2h2v4H5v3H1z"/>
<path fill="#baff51" d="M10 8h3v3h3v3h3v3h3v3h3v3h3v3h-9v2h-3v2h-3v2h-3z"/>
</symbol><symbol id="pause" viewBox="0 0 24 24"><path fill="currentColor" stroke="none" d="M5 4h5v16H5zM14 4h5v16h-5z"/></symbol><symbol id="prev" viewBox="0 0 24 24"><path d="M20 12H4l7-7m-7 7 7 7"/></symbol>
      <symbol id="github" viewBox="0 0 24 24">
        <path
          stroke="none"
          fill="currentColor"
          d="M12 .6C5.6.6.5 5.8.5 12.1c0 5.1 3.3 9.4 7.9 11 .6.1.8-.2.8-.5v-2.2c-3.2.7-3.9-1.4-3.9-1.4-.5-1.3-1.3-1.7-1.3-1.7-1.1-.7.1-.7.1-.7 1.2.1 1.8 1.2 1.8 1.2 1 1.8 2.7 1.3 3.4 1 .1-.7.4-1.3.7-1.5-2.5-.3-5.2-1.3-5.2-5.7 0-1.3.5-2.3 1.2-3.1-.1-.3-.5-1.5.1-3.1 0 0 1-.3 3.2 1.2a11.8 11.8 0 0 1 5.8 0c2.2-1.5 3.2-1.2 3.2-1.2.6 1.6.2 2.8.1 3.1.8.8 1.2 1.8 1.2 3.1 0 4.4-2.7 5.4-5.3 5.7.5.4.8 1.1.8 2.1v3.2c0 .3.2.6.8.5 4.6-1.6 7.9-5.9 7.9-11C23.8 5.8 18.5.6 12 .6Z"
        />
      </symbol>
      <symbol id="arrow" viewBox="0 0 24 24"><path d="M4 12h16m-7-7 7 7-7 7" /></symbol>
      <symbol id="out" viewBox="0 0 24 24"><path d="M6 18 18 6M6 6h12v12" /></symbol>
      <symbol id="play-icon" viewBox="0 0 24 24">
        <path
          fill="currentColor"
          stroke-width="1.5"
          d="M5.5 4.5q0-2 2-.8L20 11q1.7 1 0 2L7.5 20.3q-2 1.2-2-.8Z"
        />
      </symbol>
      <symbol id="reset-icon" viewBox="0 0 24 24"><path d="M3 4v6h6M3.7 9a8.7 8.7 0 1 1 .9 8" /></symbol>
      <symbol id="globe" viewBox="0 0 24 24">
        <circle cx="12" cy="12" r="9.5" />
        <ellipse cx="12" cy="12" rx="4" ry="9.5" />
        <path d="M2.5 12h19" />
      </symbol>
      <symbol id="check" viewBox="0 0 24 24"><path d="m4 12 5 5L20 6" /></symbol>
      <symbol id="copy-icon" viewBox="0 0 24 24">
        <rect x="8" y="8" width="13" height="13" rx="3" />
        <path d="M15 4.8A2 2 0 0 0 13 3H5a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2" />
      </symbol>

      <symbol id="term" viewBox="0 0 24 24"><path d="m4 5 7 7-7 7m9-1h7" /></symbol>
      <symbol id="cursor" viewBox="0 0 24 24">
        <path d="m4 3 16 12-8 .5-5.5 5Z" fill="currentColor" stroke="#101210" stroke-width="1.3" />
      </symbol>
      <symbol id="menu" viewBox="0 0 24 24"><path d="M3 8h18M3 16h18" /></symbol>
      <symbol id="expand" viewBox="0 0 24 24"><path d="M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5" /></symbol>
      <symbol id="window" viewBox="0 0 24 24">
        <rect x="2" y="4" width="20" height="16" rx="2" />
        <path d="M2 9h20M6 6.5h.1" />
      </symbol>
      <symbol id="down" viewBox="0 0 24 24"><path d="m6 9 6 6 6-6" /></symbol>
      <symbol id="info" viewBox="0 0 24 24">
        <circle cx="12" cy="12" r="9" />
        <path d="M12 16v-5m0-3v.1" />
      </symbol>
      <symbol id="pad" viewBox="0 0 24 24">
        <path
          fill-rule="evenodd"
          fill="currentColor"
          stroke="none"
          d="M4 5h16v2h2v4h2v9h-5v-2h-2v-2H7v2H5v2H0v-9h2V7h2zm1 3v2H3v2h2v2h2v-2h2v-2H7V8zm13 0v2h2V8zm-3 3v2h2v-2z"
        />
      </symbol>
      <symbol id="read" viewBox="0 0 24 24">
        <path d="M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6M7 9h10M7 13h8m-8 4h4" />
      </symbol>
      <symbol id="approve" viewBox="0 0 24 24">
        <path d="m12 2 8 3v6q0 7-8 11-8-4-8-11V5zm-4 9 3 3 5-6" />
      </symbol>
      <symbol id="repeat" viewBox="0 0 24 24">
        <path d="M20 8a9 9 0 1 0 1 7M20 3v6h-6m-4 0 5 3-5 3z" />
      </symbol>
    </svg>
    <a class="skip" href="#main" data-tr="İçeriğe geç">Skip to content</a>
    <header id="top">
      <div class="wrap bar">
        <a class="brand" href="./"><svg aria-hidden="true"><use href="#mark"/></svg>Doppel</a><nav id="links" aria-label="Navigation">
<a href="./" data-tr="Ana sayfa">Home</a>
<a href="how.html" data-tr="Nasıl çalışır?">How it works</a>
<a href="demo.html">Demo</a>
<a href="animations.html" data-tr="Animasyonlar">Animations</a>
<a href="mcp.html">MCP</a>
<a href="install.html" data-tr="Kurulum">Quickstart</a>
<a href="faq.html" data-tr="SSS">FAQ</a></nav>
        <div class="actions">
          <button id="motion" type="button" title="Pause animations" aria-label="Pause animations"><svg aria-hidden="true"><use href="#pause"/></svg></button><button id="lang" aria-label="TR · Türkçe">
            <svg aria-hidden="true"><use href="#globe" /></svg><span>TR</span>
          </button>
          <a class="gh" href="https://github.com/Orvii/doppel"
            ><svg aria-hidden="true"><use href="#github" /></svg>GitHub<svg
              aria-hidden="true"
              class="out"
            >
              <use href="#out" /></svg
          ></a>
          <button id="toggle" aria-label="Menu" aria-expanded="false" aria-controls="links">
            <svg aria-hidden="true"><use href="#menu" /></svg>
          </button>
        </div>
      </div>
    </header>
    `;
document.querySelector("footer").innerHTML =
  `<div class="wrap foot"><a class="brand" href="./"><svg aria-hidden="true"><use href="#mark"/></svg>Doppel</a><span data-tr="Orvii tarafından geliştirildi">Built by Orvii</span><a href="faq.html" data-tr="SSS">FAQ</a><a data-doc href="https://github.com/Orvii/doppel#readme"><span data-tr="Belgeler">Docs</span> <svg aria-hidden="true"><use href="#out"/></svg></a><a href="https://github.com/Orvii/doppel/blob/master/LICENSE">MIT</a><a href="https://github.com/Orvii/doppel">GitHub <svg aria-hidden="true"><use href="#out"/></svg></a></div>`;
