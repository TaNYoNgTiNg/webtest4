/* ==========================================================================
   《與脈》— The Boat Inspired Interactive Engine
   Consumes SITE_DATA from data.js and orchestrates:
   - Preloader gate + Procedural Web Audio rain/wind ambience
   - Slanted sumi-e rain canvas + Hero parallax
   - Dual-polarity theme switching (storm <-> paper) & right chapter rail sync
   - Auto-scroll & Fullscreen controls
   - Story spreads (15 dragon-scale scenes with custom ink-wash SVGs)
   - Five Mountain Guardians dossier, Elevation Gene Bank, Eco-Engineering, Dragon-Scale Deck
   ========================================================================== */

(function () {
  "use strict";

  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ------------------------------------------------------------------------
     1. CUSTOM INK-WASH SVG SCENE ILLUSTRATIONS (For the 15 Dragon-Scale Scenes)
     ------------------------------------------------------------------------ */
  function createSceneSVG(motif, isDark) {
    const bg = isDark ? "#0d1413" : "#f5f1e8";
    const ink = isDark ? "#faf8f5" : "#151918";
    const mid = isDark ? "#2b4b48" : "#3e7d7a";
    const accent = "#a44b3b";
    const gold = "#e8a331";

    const motifs = {
      uplift: `
        <rect width="400" height="300" fill="${bg}"/>
        <circle cx="310" cy="70" r="42" fill="${mid}" opacity="0.35"/>
        <path d="M0 240 L90 135 L165 185 L245 80 L330 165 L400 120 L400 300 L0 300 Z" fill="${mid}" opacity="0.55"/>
        <path d="M0 265 L120 175 L210 210 L295 135 L400 220 L400 300 L0 300 Z" fill="${ink}" opacity="0.82"/>
        <path d="M60 250 Q200 215 340 250" stroke="${accent}" stroke-width="2.5" fill="none" stroke-dasharray="6 5"/>
      `,
      shield: `
        <rect width="400" height="300" fill="${bg}"/>
        <path d="M20 40 L90 110 M60 20 L140 100 M120 15 L190 85" stroke="${ink}" stroke-width="2" opacity="0.45"/>
        <path d="M55 280 Q200 70 345 280 Z" fill="${mid}" opacity="0.65"/>
        <path d="M120 280 L200 115 L280 280 Z" fill="${ink}" opacity="0.88"/>
        <path d="M180 175 L205 205 L190 230 L218 255" stroke="${accent}" stroke-width="3.2" fill="none"/>
      `,
      storm: `
        <rect width="400" height="300" fill="${bg}"/>
        <ellipse cx="200" cy="60" rx="190" ry="52" fill="${mid}" opacity="0.55"/>
        <path d="M60 80 L35 160 M130 70 L100 170 M210 65 L175 180 M290 75 L260 175 M350 85 L325 165" stroke="${ink}" stroke-width="1.8" opacity="0.5"/>
        <path d="M0 245 Q110 190 215 240 T400 225 L400 300 L0 300 Z" fill="${ink}" opacity="0.85"/>
        <path d="M265 245 Q300 185 335 245 Z" fill="${bg}" stroke="${ink}" stroke-width="2.5"/>
      `,
      fissure: `
        <rect width="400" height="300" fill="${bg}"/>
        <path d="M40 20 L115 110 L95 165 L155 275" stroke="${accent}" stroke-width="4" fill="none"/>
        <path d="M210 10 L195 95 L235 155 L200 285" stroke="${accent}" stroke-width="5" fill="none"/>
        <path d="M340 25 L295 120 L325 185 L285 270" stroke="${gold}" stroke-width="2.5" fill="none" opacity="0.8"/>
        <path d="M0 265 Q200 230 400 265 L400 300 L0 300 Z" fill="${mid}" opacity="0.45"/>
      `,
      corridor: `
        <rect width="400" height="300" fill="${bg}"/>
        <circle cx="200" cy="150" r="118" stroke="${mid}" stroke-width="2" fill="none" opacity="0.5"/>
        <circle cx="200" cy="150" r="82" stroke="${gold}" stroke-width="2" fill="none" opacity="0.7" stroke-dasharray="10 6"/>
        <circle cx="200" cy="150" r="44" fill="${accent}" opacity="0.35"/>
        <path d="M40 260 L165 165 M360 260 L235 165 M40 40 L165 135 M360 40 L235 135" stroke="${ink}" stroke-width="1.6" opacity="0.45"/>
      `,
      ridge: `
        <rect width="400" height="300" fill="${bg}"/>
        <path d="M0 240 L105 90 L195 170 L285 65 L400 215 L400 300 L0 300 Z" fill="${mid}" opacity="0.72"/>
        <path d="M105 90 L125 145 L105 190 M285 65 L268 130 L292 178" stroke="${accent}" stroke-width="3.5" fill="none"/>
        <path d="M35 85 Q120 55 200 80 T365 65" stroke="${ink}" stroke-width="2" fill="none" opacity="0.6"/>
      `,
      erosion: `
        <rect width="400" height="300" fill="${bg}"/>
        <path d="M0 110 L160 155 L220 265 L0 265 Z" fill="${mid}" opacity="0.65"/>
        <path d="M150 150 L245 255 M175 160 L270 255 M135 175 L215 260" stroke="${accent}" stroke-width="3" opacity="0.85"/>
        <path d="M235 235 Q285 205 335 235 T400 235 L400 300 L220 300 Z" fill="${ink}" opacity="0.78"/>
      `,
      sanctuary: `
        <rect width="400" height="300" fill="${bg}"/>
        <circle cx="200" cy="145" r="88" fill="${mid}" opacity="0.16"/>
        <circle cx="200" cy="145" r="52" fill="${gold}" opacity="0.18"/>
        <path d="M60 235 Q200 185 340 235" stroke="${ink}" stroke-width="2" fill="none" opacity="0.55"/>
        <path d="M120 250 Q200 220 280 250" stroke="${mid}" stroke-width="1.8" fill="none" opacity="0.7"/>
      `,
      talisman: `
        <rect width="400" height="300" fill="${bg}"/>
        <polygon points="200,52 275,112 246,210 154,210 125,112" fill="${mid}" opacity="0.18" stroke="${accent}" stroke-width="3.5"/>
        <polygon points="200,76 252,118 232,190 168,190 148,118" fill="none" stroke="${ink}" stroke-width="1.8"/>
        <circle cx="200" cy="142" r="14" fill="${gold}" opacity="0.75"/>
        <line x1="200" y1="210" x2="200" y2="268" stroke="${accent}" stroke-width="3"/>
      `,
      dawn: `
        <rect width="400" height="300" fill="${bg}"/>
        <circle cx="200" cy="165" r="54" fill="${accent}" opacity="0.22"/>
        <path d="M0 225 Q110 165 205 205 T400 190 L400 300 L0 300 Z" fill="${mid}" opacity="0.45"/>
        <path d="M0 255 Q150 210 290 245 T400 235 L400 300 L0 300 Z" fill="${ink}" opacity="0.78"/>
      `,
      wisdom: `
        <rect width="400" height="300" fill="${bg}"/>
        <rect x="65" y="45" width="270" height="210" fill="none" stroke="${ink}" stroke-width="2.4"/>
        <path d="M95 190 Q150 130 205 165 T305 125" stroke="${mid}" stroke-width="3" fill="none"/>
        <path d="M115 215 L155 185 L195 215 L245 170 L285 215" stroke="${accent}" stroke-width="2.2" fill="none"/>
        <line x1="100" y1="88" x2="220" y2="88" stroke="${ink}" stroke-width="2" opacity="0.5"/>
        <line x1="100" y1="106" x2="180" y2="106" stroke="${ink}" stroke-width="2" opacity="0.35"/>
      `,
      campfire: `
        <rect width="400" height="300" fill="${bg}"/>
        <circle cx="200" cy="180" r="85" fill="${accent}" opacity="0.18"/>
        <path d="M200 118 Q232 165 216 212 Q200 225 184 212 Q168 165 200 118 Z" fill="${accent}" opacity="0.78"/>
        <path d="M200 148 Q214 176 206 204 Q194 204 190 176 Z" fill="${gold}" opacity="0.9"/>
        <path d="M145 225 L255 215 M150 212 L250 228" stroke="${ink}" stroke-width="4"/>
      `,
      restoration: `
        <rect width="400" height="300" fill="${bg}"/>
        <path d="M0 245 Q130 175 260 215 T400 190 L400 300 L0 300 Z" fill="${mid}" opacity="0.32"/>
        <path d="M85 220 L85 150 M85 170 Q65 155 60 135 M85 165 Q105 148 112 130" stroke="${ink}" stroke-width="3" fill="none"/>
        <path d="M210 212 L210 128 M210 155 Q188 135 182 115 M210 148 Q232 128 240 110" stroke="${mid}" stroke-width="3.2" fill="none"/>
        <path d="M315 210 L315 148 M315 168 Q295 150 290 134" stroke="${ink}" stroke-width="2.6" fill="none"/>
      `,
      symbiosis: `
        <rect width="400" height="300" fill="${bg}"/>
        <circle cx="200" cy="135" r="95" fill="${mid}" opacity="0.16"/>
        <path d="M0 245 L80 145 L155 190 L225 105 L310 185 L400 130 L400 300 L0 300 Z" fill="${mid}" opacity="0.42"/>
        <path d="M0 265 Q120 215 240 245 T400 225 L400 300 L0 300 Z" fill="${ink}" opacity="0.72"/>
        <circle cx="115" cy="95" r="10" fill="${accent}" opacity="0.55"/>
        <circle cx="285" cy="85" r="8" fill="${gold}" opacity="0.65"/>
      `,
      legacy: `
        <rect width="400" height="300" fill="${bg}"/>
        <ellipse cx="200" cy="230" rx="145" ry="34" fill="${mid}" opacity="0.3"/>
        <polygon points="155,155 195,180 180,225 130,225 115,180" fill="${accent}" opacity="0.82"/>
        <path d="M240 225 L240 150" stroke="${mid}" stroke-width="3.5"/>
        <path d="M240 170 Q210 145 215 120 Q238 135 240 165 Z" fill="${mid}"/>
        <path d="M240 162 Q272 135 270 110 Q245 128 240 158 Z" fill="${ink}" opacity="0.85"/>
      `
    };

    const inner = motifs[motif] || motifs.uplift;
    return `<svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${inner}</svg>`;
  }

  /* ------------------------------------------------------------------------
     2. RENDER STORY CHAPTERS (1, 2, 3) FROM SITE_DATA.storyActs
     ------------------------------------------------------------------------ */
  function createPanelHTML(scene, isDark, tiltDeg) {
    return `
      <article class="ink-panel-card reveal-up">
        <div class="ink-frame" style="--tilt: ${tiltDeg}deg">
          ${createSceneSVG(scene.motif, isDark)}
          <span class="scene-page-badge">鱗頁 ${scene.page}</span>
        </div>
        <div class="scene-copy">
          <h3 class="scene-title">${scene.title}</h3>
          <p class="scene-plot">${scene.plot}</p>
          <div class="science-note">
            <strong>科學考據｜${scene.scienceTag}</strong>
            ${scene.scienceDetail}
          </div>
        </div>
      </article>
    `;
  }

  function renderStoryChapters() {
    if (typeof SITE_DATA === "undefined") return;

    const act1 = SITE_DATA.storyActs[0]; // Scenes 01–02
    const act2 = SITE_DATA.storyActs[1]; // Scenes 03–07
    const act3 = SITE_DATA.storyActs[2]; // Scenes 08–11
    const act4 = SITE_DATA.storyActs[3]; // Scenes 12–15

    // Chapter 1: Narrative & Geological Cards beneath the real scene/scene-1/ layered stage
    const ch1El = document.getElementById("ch1-scenes");
    if (ch1El && act1) {
      ch1El.innerHTML = `
        <div class="spread-2col">
          ${act1.scenes
            .map(
              (scene) => `
            <article class="act1-beat-card reveal-up">
              <span class="stamp-tag">${act1.roman}・鱗頁 ${scene.page}</span>
              <h3 class="text-md" style="margin:0.2rem 0 0">${scene.title}</h3>
              <p class="scene-plot">${scene.plot}</p>
              <div class="science-note" style="margin-top:auto">
                <strong>地質考據｜${scene.scienceTag}</strong>
                ${scene.scienceDetail}
              </div>
            </article>
          `
            )
            .join("")}
        </div>
      `;
    }

    // Chapter 2: Disaster Flashback (3-Column Spread + 2-Panel Panoramic Finale)
    const ch2El = document.getElementById("ch2-scenes");
    if (ch2El && act2) {
      const firstThree = act2.scenes.slice(0, 3);
      const lastTwo = act2.scenes.slice(3, 5);
      ch2El.innerHTML = `
        <div class="spread-3col">
          ${firstThree.map((s, i) => createPanelHTML(s, true, i === 0 ? -1.2 : i === 2 ? 1.2 : 0.4)).join("")}
        </div>
        <div class="narrative-beat reveal-up" style="margin-bottom:0">
          <p class="text-md">岩壁紋路化作時空走馬燈，重現五大山脈抵禦強颱、強震與豪雨的百年傷痕。</p>
        </div>
        ${lastTwo
          .map(
            (scene, idx) => `
          <div class="spread-panoramic ${idx === 1 ? "is-reversed" : ""}">
            <div class="ink-panel-card reveal-up">
              <div class="ink-frame" style="--tilt: ${idx === 0 ? -0.9 : 1.1}deg">
                ${createSceneSVG(scene.motif, true)}
                <span class="scene-page-badge">鱗頁 ${scene.page}</span>
              </div>
            </div>
            <div class="scene-copy reveal-up">
              <h3 class="text-md" style="margin:0 0 0.3rem">${scene.title}</h3>
              <p class="text-sm">${scene.plot}</p>
              <div class="science-note">
                <strong>災害考據｜${scene.scienceTag}</strong>
                ${scene.scienceDetail}
              </div>
            </div>
          </div>
        `
          )
          .join("")}
      `;
    }

    // Chapter 3: Paper Sanctuary & Symbiosis (Act 3 + Act 4 combined into paper spreads)
    const ch3El = document.getElementById("ch3-scenes");
    if (ch3El && act3 && act4) {
      const s3 = act3.scenes; // 08..11
      const s4 = act4.scenes; // 12..15
      ch3El.innerHTML = `
        <div class="spread-3col">
          ${s3.slice(0, 3).map((s, i) => createPanelHTML(s, false, i === 1 ? -0.8 : 0.8)).join("")}
        </div>
        <div class="spread-panoramic reveal-up">
          <div class="ink-panel-card">
            <div class="ink-frame" style="--tilt: -0.8deg">
              ${createSceneSVG(s3[3].motif, false)}
              <span class="scene-page-badge">鱗頁 ${s3[3].page}</span>
            </div>
          </div>
          <div class="scene-copy">
            <span class="stamp-tag">修復智慧</span>
            <h3 class="text-md" style="margin:0.4rem 0 0.3rem">${s3[3].title}</h3>
            <p class="text-sm">${s3[3].plot}</p>
            <div class="science-note">
              <strong>近自然工法｜${s3[3].scienceTag}</strong>
              ${s3[3].scienceDetail}
            </div>
          </div>
        </div>
        <div class="narrative-beat reveal-up" style="margin-bottom:0">
          <p class="text-md">獵人帶著護身符回到村落，在營火旁喚醒人與山的共生契約。</p>
        </div>
        <div class="spread-3col">
          ${s4.slice(0, 3).map((s, i) => createPanelHTML(s, false, i === 0 ? -1 : i === 2 ? 1 : 0)).join("")}
        </div>
        <div class="spread-panoramic is-reversed reveal-up">
          <div class="ink-panel-card">
            <div class="ink-frame" style="--tilt: 0.9deg">
              ${createSceneSVG(s4[3].motif, false)}
              <span class="scene-page-badge">鱗頁 ${s4[3].page}</span>
            </div>
          </div>
          <div class="scene-copy">
            <span class="stamp-tag">終章・代間倫理</span>
            <h3 class="text-md" style="margin:0.4rem 0 0.3rem">${s4[3].title}</h3>
            <p class="text-sm">${s4[3].plot}</p>
            <div class="science-note">
              <strong>永續願景｜${s4[3].scienceTag}</strong>
              ${s4[3].scienceDetail}
            </div>
          </div>
        </div>
      `;
    }
  }

  /* ------------------------------------------------------------------------
     3. RENDER CHAPTER 4: FIVE MOUNTAIN GUARDIANS (Real character/1-1..1-5.png)
     ------------------------------------------------------------------------ */
  function renderGuardians() {
    const tabsEl = document.getElementById("guardian-tabs");
    const dossierEl = document.getElementById("guardian-dossier");
    const stripEl = document.getElementById("guardian-strip");
    if (!tabsEl || !dossierEl || !stripEl || typeof SITE_DATA === "undefined") return;

    const chars = SITE_DATA.characters;
    let activeIdx = 0;

    function updateDossier(index) {
      activeIdx = index;
      const c = chars[index];

      tabsEl.querySelectorAll(".guardian-tab").forEach((btn, i) => {
        btn.classList.toggle("is-active", i === index);
        btn.setAttribute("aria-selected", i === index ? "true" : "false");
      });

      stripEl.querySelectorAll(".guardian-mini-card").forEach((card, i) => {
        card.classList.toggle("is-active", i === index);
      });

      dossierEl.innerHTML = `
        <div class="guardian-portrait-frame">
          <img src="${c.image}" alt="${c.name}擬人守護神立繪" />
          <span class="guardian-seal">${c.seal}</span>
        </div>
        <div class="guardian-info">
          <span class="stamp-tag">${c.title}</span>
          <h3 class="text-lg brush-text" style="margin:0.45rem 0 0.2rem">${c.name}</h3>
          <div class="guardian-meta-row">
            <span>性別：${c.gender}</span>
            <span>地質年代：${c.age}</span>
            <span>身高／海拔：${c.heightLabel}</span>
          </div>
          <div class="guardian-pills">
            ${c.personality.map((p) => `<span class="guardian-pill">${p}</span>`).join("")}
          </div>
          <p class="text-sm" style="margin:0 0 0.85rem">${c.summary}</p>
          <div class="guardian-detail-list">
            <div class="guardian-detail-item">
              <strong>外觀特徵與特有物種</strong>
              <p>${c.appearance}（代表生態：${c.species.join("、")}）</p>
            </div>
            <div class="guardian-detail-item">
              <strong>擬人化轉化依據</strong>
              <p>${c.personification}</p>
            </div>
          </div>
        </div>
      `;
    }

    tabsEl.innerHTML = chars
      .map(
        (c, i) => `
      <button class="guardian-tab ${i === 0 ? "is-active" : ""}" type="button" role="tab" aria-selected="${i === 0}" data-idx="${i}">
        ${c.name}
      </button>
    `
      )
      .join("");

    stripEl.innerHTML = chars
      .map(
        (c, i) => `
      <button class="guardian-mini-card ${i === 0 ? "is-active" : ""}" type="button" data-idx="${i}">
        <img src="${c.image}" alt="${c.name}" loading="lazy" />
        <h4>${c.name}</h4>
        <span>${c.heightLabel}</span>
      </button>
    `
      )
      .join("");

    tabsEl.addEventListener("click", (e) => {
      const btn = e.target.closest(".guardian-tab");
      if (btn) updateDossier(Number(btn.dataset.idx));
    });

    stripEl.addEventListener("click", (e) => {
      const card = e.target.closest(".guardian-mini-card");
      if (card) {
        updateDossier(Number(card.dataset.idx));
        dossierEl.scrollIntoView({ behavior: "smooth", block: "nearest" });
      }
    });

    updateDossier(0);
  }

  /* ------------------------------------------------------------------------
     4. RENDER CHAPTER 5: GENE BANK (ELEVATION CHART + ECO-ENGINEERING)
     ------------------------------------------------------------------------ */
  function renderKnowledgeBank() {
    const barsEl = document.getElementById("elevation-bars");
    const detailEl = document.getElementById("geology-detail");
    const ecoEl = document.getElementById("eco-cases-grid");
    if (!barsEl || !detailEl || !ecoEl || typeof SITE_DATA === "undefined") return;

    const chars = SITE_DATA.characters;
    const maxHeight = 4000;

    function showGeo(index) {
      const c = chars[index];
      barsEl.querySelectorAll(".elev-col").forEach((col, i) => {
        col.classList.toggle("is-active", i === index);
        col.setAttribute("aria-selected", i === index ? "true" : "false");
      });
      detailEl.innerHTML = `
        <h4>${c.name} <span>海拔 ${c.heightLabel}</span></h4>
        <div class="geo-row">
          <strong>地質年代</strong>
          <p>${c.age}（${c.ageNote}）</p>
        </div>
        <div class="geo-row">
          <strong>形成與岩層結構</strong>
          <p>${c.geology}</p>
        </div>
        <div class="geo-row">
          <strong>氣候帶與垂直植群</strong>
          <p>${c.climate}</p>
        </div>
      `;
    }

    barsEl.innerHTML = chars
      .map((c, i) => {
        const pct = Math.max(28, Math.round((c.height / maxHeight) * 100));
        return `
          <button class="elev-col ${i === 3 ? "is-active" : ""}" type="button" role="tab" data-idx="${i}">
            <span class="elev-meter">${c.height}m</span>
            <span class="elev-bar-track">
              <span class="elev-bar-fill" style="height: ${pct}%"></span>
            </span>
            <span class="elev-name">${c.name.replace("山脈", "")}</span>
          </button>
        `;
      })
      .join("");

    barsEl.addEventListener("click", (e) => {
      const col = e.target.closest(".elev-col");
      if (col) showGeo(Number(col.dataset.idx));
    });

    // Default to 玉山山脈 (highest peak)
    showGeo(3);

    ecoEl.innerHTML = SITE_DATA.ecoCases
      .map(
        (item) => `
      <article class="eco-card">
        <div class="eco-card-top">
          <h4 class="eco-mtn">${item.mountain}</h4>
          <span class="eco-event">${item.event}</span>
        </div>
        <p class="eco-impact">${item.impact}</p>
        <div class="eco-solution-box">
          <strong>修復工法｜${item.method}</strong>
          <p>${item.solution}</p>
        </div>
      </article>
    `
      )
      .join("");
  }

  /* ------------------------------------------------------------------------
     5. RENDER CHAPTER 6: DRAGON-SCALE SCROLL, MERCHANDISE & PALETTE
     ------------------------------------------------------------------------ */
  function renderWorksAndPalette() {
    const deckEl = document.getElementById("dragon-scale-deck");
    const captionEl = document.getElementById("dragon-scale-caption");
    const toggleBtn = document.getElementById("btn-toggle-scroll");
    const merchEl = document.getElementById("merch-showcase");
    const paletteEl = document.getElementById("palette-grid");
    if (typeof SITE_DATA === "undefined") return;

    // Flatten all 15 dragon-scale scenes
    const allScenes = SITE_DATA.storyActs.flatMap((a) => a.scenes);
    if (deckEl && captionEl) {
      deckEl.innerHTML = allScenes
        .map(
          (s, i) => `
        <button class="scale-leaf ${i === 0 ? "is-selected" : ""}" type="button" data-idx="${i}">
          <span class="scale-leaf-num">鱗頁 ${s.page}</span>
          <span class="scale-leaf-title">${s.title}</span>
          <span class="scale-leaf-num">${s.scienceTag}</span>
        </button>
      `
        )
        .join("");

      deckEl.addEventListener("click", (e) => {
        const leaf = e.target.closest(".scale-leaf");
        if (!leaf) return;
        const idx = Number(leaf.dataset.idx);
        const s = allScenes[idx];
        deckEl.querySelectorAll(".scale-leaf").forEach((el, i) => el.classList.toggle("is-selected", i === idx));
        captionEl.innerHTML = `<strong>鱗頁 ${s.page}・${s.title}：</strong>${s.plot}（考據：${s.scienceTag}）`;
      });

      if (toggleBtn) {
        toggleBtn.addEventListener("click", () => {
          const expanded = deckEl.classList.toggle("is-expanded");
          toggleBtn.textContent = expanded ? "收合為錯位鱗卷" : "展開全景鱗頁";
        });
      }
    }

    if (merchEl) {
      const [talisman, bookmark] = SITE_DATA.works.merchandise;
      const chars = SITE_DATA.characters;

      merchEl.innerHTML = `
        <article class="merch-card">
          <div>
            <span class="stamp-tag">衍生文創 01</span>
            <h3 class="text-md" style="margin:0.4rem 0 0.2rem">${talisman.name}</h3>
            <p class="text-xs muted-ink" style="margin:0">${talisman.tagline}</p>
          </div>
          <div class="merch-visual">
            ${chars
              .slice(0, 3)
              .map((c) => `<div class="talisman-mock" title="${c.name}護身符"><img src="${c.image}" alt="${c.name}護身符" loading="lazy" /></div>`)
              .join("")}
          </div>
          <p class="text-xs" style="margin:0">${talisman.concept}</p>
          <ul class="merch-specs">
            ${talisman.specs.map((sp) => `<li><strong>${sp.label}</strong>${sp.value}</li>`).join("")}
          </ul>
        </article>

        <article class="merch-card">
          <div>
            <span class="stamp-tag">衍生文創 02</span>
            <h3 class="text-md" style="margin:0.4rem 0 0.2rem">${bookmark.name}</h3>
            <p class="text-xs muted-ink" style="margin:0">${bookmark.tagline}</p>
          </div>
          <div class="merch-visual">
            ${chars
              .map(
                (c) => `
              <div class="bookmark-mock" title="${c.name}書籤">
                <img src="${c.image}" alt="${c.name}書籤" loading="lazy" />
                <span>${c.name.replace("山脈", "")}</span>
              </div>
            `
              )
              .join("")}
          </div>
          <p class="text-xs" style="margin:0">${bookmark.concept}</p>
          <ul class="merch-specs">
            ${bookmark.specs.map((sp) => `<li><strong>${sp.label}</strong>${sp.value}</li>`).join("")}
          </ul>
        </article>
      `;
    }

    if (paletteEl) {
      paletteEl.innerHTML = SITE_DATA.project.palette
        .map(
          (sw) => `
        <div class="swatch-card">
          <div class="swatch-color" style="background-color: ${sw.hex}"></div>
          <div class="swatch-info">
            <strong>${sw.name} <code>${sw.hex}</code></strong>
            <p>${sw.desc}</p>
          </div>
        </div>
      `
        )
        .join("");
    }
  }

  /* ------------------------------------------------------------------------
     6. SLANTED SUMI-E RAIN CANVAS (Mirrors The Boat Storm & Preloader)
     ------------------------------------------------------------------------ */
  function initRainCanvas() {
    const canvas = document.getElementById("rain-canvas");
    if (!canvas || prefersReducedMotion) return;
    const ctx = canvas.getContext("2d");
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const dropCount = Math.min(130, Math.floor(width / 10));
    const drops = Array.from({ length: dropCount }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      len: 14 + Math.random() * 24,
      speed: 5 + Math.random() * 7,
      opacity: 0.14 + Math.random() * 0.34
    }));

    window.addEventListener("resize", () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    });

    function tick() {
      ctx.clearRect(0, 0, width, height);
      ctx.strokeStyle = "#faf8f5";
      ctx.lineWidth = 1.1;

      for (const d of drops) {
        ctx.globalAlpha = d.opacity;
        ctx.beginPath();
        ctx.moveTo(d.x, d.y);
        ctx.lineTo(d.x - d.len * 0.28, d.y + d.len);
        ctx.stroke();

        d.x -= d.speed * 0.28;
        d.y += d.speed;

        if (d.y > height + 30) {
          d.y = -30;
          d.x = Math.random() * (width + 200);
        }
      }
      requestAnimationFrame(tick);
    }

    requestAnimationFrame(tick);
  }

  /* ------------------------------------------------------------------------
     7. PROCEDURAL WEB AUDIO AMBIENT RAIN / MOUNTAIN WIND
     ------------------------------------------------------------------------ */
  const ambientAudio = {
    ctx: null,
    gain: null,
    isPlaying: false,
    start() {
      try {
        if (!this.ctx) {
          const AudioCtx = window.AudioContext || window.webkitAudioContext;
          if (!AudioCtx) return;
          this.ctx = new AudioCtx();
          const bufferSize = this.ctx.sampleRate * 2;
          const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
          const data = buffer.getChannelData(0);
          let lastOut = 0;
          for (let i = 0; i < bufferSize; i++) {
            const white = Math.random() * 2 - 1;
            data[i] = (lastOut + 0.025 * white) / 1.025;
            lastOut = data[i];
            data[i] *= 2.4;
          }
          const noise = this.ctx.createBufferSource();
          noise.buffer = buffer;
          noise.loop = true;

          const filter = this.ctx.createBiquadFilter();
          filter.type = "bandpass";
          filter.frequency.value = 520;
          filter.Q.value = 0.7;

          this.gain = this.ctx.createGain();
          this.gain.gain.value = 0.0001;

          noise.connect(filter);
          filter.connect(this.gain);
          this.gain.connect(this.ctx.destination);
          noise.start();
        }
        if (this.ctx.state === "suspended") this.ctx.resume();
        this.gain.gain.exponentialRampToValueAtTime(0.08, this.ctx.currentTime + 0.8);
        this.isPlaying = true;
      } catch (_) {
        // Ignore browser autoplay restrictions silently
      }
    },
    stop() {
      if (this.ctx && this.gain) {
        this.gain.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + 0.5);
      }
      this.isPlaying = false;
    }
  };

  /* ------------------------------------------------------------------------
     8. PRELOADER, THEME OBSERVER, CHAPTER RAIL, PARALLAX & CONTROLS
     ------------------------------------------------------------------------ */
  function initInteractions() {
    const preloader = document.getElementById("preloader");
    const enterBtn = document.getElementById("btn-enter");
    const soundToggle = document.getElementById("toggle-sound");
    const autoScrollToggle = document.getElementById("toggle-autoscroll");
    const fullscreenToggle = document.getElementById("toggle-fullscreen");

    // Preloader dismissal
    if (enterBtn && preloader) {
      enterBtn.addEventListener("click", () => {
        preloader.classList.add("is-hidden");
        document.body.classList.remove("is-preloading");
        ambientAudio.start();
        if (soundToggle) soundToggle.checked = true;
      });
    }

    // Sound toggle
    if (soundToggle) {
      soundToggle.addEventListener("change", () => {
        if (soundToggle.checked) ambientAudio.start();
        else ambientAudio.stop();
      });
    }

    // Auto-scroll toggle
    let autoScrollRaf = null;
    function stopAutoScroll() {
      if (autoScrollRaf) {
        cancelAnimationFrame(autoScrollRaf);
        autoScrollRaf = null;
      }
      if (autoScrollToggle) autoScrollToggle.checked = false;
    }

    function runAutoScroll() {
      if (!autoScrollToggle || !autoScrollToggle.checked) return;
      const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
      if (atBottom) {
        stopAutoScroll();
        return;
      }
      window.scrollBy(0, 1.15);
      autoScrollRaf = requestAnimationFrame(runAutoScroll);
    }

    if (autoScrollToggle) {
      autoScrollToggle.addEventListener("change", () => {
        if (autoScrollToggle.checked) {
          autoScrollRaf = requestAnimationFrame(runAutoScroll);
        } else {
          stopAutoScroll();
        }
      });
      window.addEventListener("wheel", stopAutoScroll, { passive: true });
      window.addEventListener("touchstart", stopAutoScroll, { passive: true });
    }

    // Fullscreen toggle
    if (fullscreenToggle) {
      fullscreenToggle.addEventListener("change", () => {
        if (fullscreenToggle.checked && !document.fullscreenElement) {
          document.documentElement.requestFullscreen?.().catch(() => {
            fullscreenToggle.checked = false;
          });
        } else if (!fullscreenToggle.checked && document.fullscreenElement) {
          document.exitFullscreen?.();
        }
      });
      document.addEventListener("fullscreenchange", () => {
        fullscreenToggle.checked = Boolean(document.fullscreenElement);
      });
    }

    // Hero mountain parallax
    if (!prefersReducedMotion) {
      const layers = document.querySelectorAll("[data-parallax]");
      window.addEventListener(
        "scroll",
        () => {
          const y = window.scrollY;
          if (y > window.innerHeight * 1.3) return;
          layers.forEach((layer) => {
            const speed = Number(layer.dataset.parallax || 0.2);
            layer.style.transform = `translateY(${y * speed}px)`;
          });
        },
        { passive: true }
      );
    }

    // Layered parallax stages (scene/scene-1/ & scene/scene-2/)
    initParallaxStages();

    // Theme Polarity & Right Chapter Rail Observer
    const sections = document.querySelectorAll("[data-theme-section]");
    const dots = document.querySelectorAll(".chapter-dot");

    const sectionObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const theme = entry.target.dataset.themeSection;
          const chapter = entry.target.dataset.chapterSection;
          if (theme) document.body.setAttribute("data-theme", theme);
          if (chapter) {
            dots.forEach((d) => d.classList.toggle("is-active", d.dataset.chapter === chapter));
          }
        });
      },
      { rootMargin: "-42% 0px -42% 0px", threshold: 0.01 }
    );

    sections.forEach((sec) => sectionObserver.observe(sec));

    // Scroll Reveal Observer
    const revealEls = document.querySelectorAll(".reveal-up");
    const revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            revealObserver.unobserve(entry.target);
          }
        });
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.08 }
    );

    revealEls.forEach((el) => revealObserver.observe(el));
  }

  /* ------------------------------------------------------------------------
     9. LAYERED PARALLAX STAGES (scene/scene-1/ & scene/scene-2/)
     ------------------------------------------------------------------------ */
  function initParallaxStages() {
    const stages = document.querySelectorAll("[data-parallax-stage]");
    if (!stages.length || prefersReducedMotion) return;

    stages.forEach((stage) => {
      const layers = stage.querySelectorAll(".scene1-layer");
      let pointerX = 0;
      let pointerY = 0;
      let scrollProgress = 0;

      function updateTransforms() {
        layers.forEach((layer) => {
          const depth = Number(layer.dataset.depth || 0.15);
          const moveX = pointerX * depth * 42;
          const moveY = pointerY * depth * 28 + scrollProgress * depth * 70;
          layer.style.transform = `translate3d(${moveX.toFixed(1)}px, ${moveY.toFixed(1)}px, 0)`;
        });
      }

      stage.addEventListener("mousemove", (e) => {
        const rect = stage.getBoundingClientRect();
        pointerX = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
        pointerY = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
        updateTransforms();
      });

      stage.addEventListener("mouseleave", () => {
        pointerX = 0;
        pointerY = 0;
        updateTransforms();
      });

      window.addEventListener(
        "scroll",
        () => {
          const rect = stage.getBoundingClientRect();
          const vh = window.innerHeight;
          if (rect.bottom < 0 || rect.top > vh) return;
          scrollProgress = (vh * 0.5 - (rect.top + rect.height * 0.5)) / vh;
          updateTransforms();
        },
        { passive: true }
      );
    });
  }

  /* ------------------------------------------------------------------------
     BOOT
     ------------------------------------------------------------------------ */
  document.addEventListener("DOMContentLoaded", () => {
    renderStoryChapters();
    renderGuardians();
    renderKnowledgeBank();
    renderWorksAndPalette();
    initRainCanvas();
    initInteractions();
  });
})();
