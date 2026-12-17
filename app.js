// 《與脈》UI/UX Pro Max 升級版互動與渲染腳本

(function () {
  "use strict";

  const VALID_PAGES = ["story", "characters", "works"];
  const ACT_MOODS = ["paper", "cave", "sanctuary", "rebirth"];
  const REDUCED_MOTION = window.matchMedia("(prefers-reduced-motion: reduce)");

  let currentPage = "story";
  let currentCharId = SITE_DATA.characters[0].id;
  let currentDossierTab = "profile";
  let currentTalismanId = SITE_DATA.characters[0].id;
  let lenisInstance = null;
  let stopAutoScrollFn = null;
  let playWorksIntroScrollFn = null;
  let hasPlayedWorksIntro = false;
  let inkSlatsInstance = null;

  // 五位守護神專屬水墨 MicroSlats 墨色與波光配色
  const CHAR_INK_THEMES = {
    central: { color: "#24423F", glintColor: "#5C9B94" },
    snow: { color: "#2D6867", glintColor: "#86C5C2" },
    alishan: { color: "#3B5E45", glintColor: "#9EB88C" },
    yushan: { color: "#4B5D63", glintColor: "#9AB4BE" },
    coastal: { color: "#8C3D30", glintColor: "#D68A6B" }
  };

  // ==================== 頁面路由與無障礙切換 ====================
  function switchPage(pageId, options = { scrollTop: true, updateHash: true, moveFocus: false }) {
    const target = VALID_PAGES.includes(pageId) ? pageId : "story";
    currentPage = target;

    document.querySelectorAll(".page-view").forEach((section) => {
      const isTarget = section.id === `page-${target}`;
      section.classList.toggle("is-active", isTarget);
    });

    document.querySelectorAll(".nav-btn").forEach((btn) => {
      const isTarget = btn.dataset.nav === target;
      btn.classList.toggle("is-active", isTarget);
      if (isTarget) {
        btn.setAttribute("aria-current", "page");
      } else {
        btn.removeAttribute("aria-current");
      }
    });

    if (options.updateHash && window.location.hash !== `#${target}`) {
      history.replaceState(null, "", `#${target}`);
    }

    if (options.scrollTop) {
      if (lenisInstance) {
        lenisInstance.scrollTo(0, { immediate: true });
      } else {
        window.scrollTo({
          top: 0,
          behavior: REDUCED_MOTION.matches ? "auto" : "smooth"
        });
      }
    }

    if (target === "story" && typeof ScrollTrigger !== "undefined") {
      requestAnimationFrame(() => ScrollTrigger.refresh());
    }

    const autoScrollDock = document.getElementById("autoscroll-dock");
    if (autoScrollDock) {
      autoScrollDock.classList.toggle("is-visible", target === "story");
    }
    if (target !== "story" && typeof stopAutoScrollFn === "function") {
      stopAutoScrollFn();
    }
    if (target === "works" && !hasPlayedWorksIntro && typeof playWorksIntroScrollFn === "function") {
      hasPlayedWorksIntro = true;
      setTimeout(() => playWorksIntroScrollFn(), 180);
    }
    if (inkSlatsInstance) {
      inkSlatsInstance.setActive(target === "characters");
      if (target === "characters") {
        const theme = CHAR_INK_THEMES[currentCharId] || CHAR_INK_THEMES.central;
        inkSlatsInstance.setTheme({ ...theme, replayIntro: true });
      }
    }

    if (options.moveFocus) {
      const mainEl = document.getElementById("app-main");
      if (mainEl) mainEl.focus({ preventScroll: true });
    }
  }

  function initNavigation() {
    document.addEventListener("click", (e) => {
      const navTrigger = e.target.closest("[data-nav]");
      if (!navTrigger) return;
      e.preventDefault();
      switchPage(navTrigger.dataset.nav, {
        scrollTop: true,
        updateHash: true,
        moveFocus: true
      });
    });

    window.addEventListener("hashchange", () => {
      const hashPage = window.location.hash.replace("#", "");
      if (VALID_PAGES.includes(hashPage) && hashPage !== currentPage) {
        switchPage(hashPage, { scrollTop: true, updateHash: false, moveFocus: false });
      }
    });

    const initialHash = window.location.hash.replace("#", "");
    switchPage(VALID_PAGES.includes(initialHash) ? initialHash : "story", {
      scrollTop: false,
      updateHash: false,
      moveFocus: false
    });
  }

  // ==================== 頁面一：故事頁渲染 ====================
  function getSceneTheme(pageNum) {
    const n = Number(pageNum);
    if (n >= 4 && n <= 6) return "warm";
    if (n >= 7 && n <= 9) return "light";
    return "cool";
  }

  function getSceneMotifSVG(motif) {
    switch (motif) {
      case "storm":
      case "fissure":
      case "erosion":
        return `
          <svg class="scene-visual-svg" viewBox="0 0 400 250" preserveAspectRatio="none" aria-hidden="true">
            <path d="M0,250 L0,160 L90,90 L160,150 L250,70 L340,145 L400,110 L400,250 Z" fill="rgba(0,0,0,0.32)" />
            <path d="M180,20 L165,85 L190,115 L170,190" stroke="rgba(250,248,245,0.52)" stroke-width="2" fill="none" />
            <path d="M290,35 L278,95 L298,135" stroke="rgba(250,248,245,0.36)" stroke-width="1.5" fill="none" />
          </svg>`;
      case "sanctuary":
      case "talisman":
      case "dawn":
        return `
          <svg class="scene-visual-svg" viewBox="0 0 400 250" preserveAspectRatio="none" aria-hidden="true">
            <circle cx="200" cy="115" r="76" fill="none" stroke="rgba(43,75,72,0.2)" stroke-width="1.5" />
            <circle cx="200" cy="115" r="46" fill="rgba(164,75,59,0.12)" />
            <polygon points="200,72 238,100 224,144 176,144 162,100" fill="none" stroke="rgba(164,75,59,0.55)" stroke-width="2" />
          </svg>`;
      default:
        return `
          <svg class="scene-visual-svg" viewBox="0 0 400 250" preserveAspectRatio="none" aria-hidden="true">
            <path d="M0,250 L0,175 Q110,95 210,160 T400,120 L400,250 Z" fill="rgba(250,248,245,0.14)" />
            <path d="M0,250 L0,205 Q130,145 260,195 T400,165 L400,250 Z" fill="rgba(26,47,45,0.34)" />
            <circle cx="310" cy="65" r="28" fill="rgba(250,248,245,0.16)" />
          </svg>`;
    }
  }

  function renderStoryPage() {
    const actNavList = document.getElementById("act-nav-list");
    const actsContainer = document.getElementById("story-acts-container");
    const ecoGrid = document.getElementById("eco-cases-grid");

    actNavList.innerHTML = SITE_DATA.storyActs
      .map(
        (act, idx) => `
        <button type="button" class="act-jump-btn ${idx === 0 ? "is-current" : ""}" data-act-target="${act.id}">
          <span class="act-roman" aria-hidden="true">${act.roman}</span>
          <span>${act.title}</span>
        </button>`
      )
      .join("");

    actNavList.addEventListener("click", (e) => {
      const btn = e.target.closest(".act-jump-btn");
      if (!btn) return;
      const targetId = btn.dataset.actTarget === "act-2" ? "act-2-entry" : btn.dataset.actTarget;
      const el = document.getElementById(targetId);
      if (el) {
        if (lenisInstance) {
          lenisInstance.scrollTo(el, { duration: 1.0 });
        } else {
          el.scrollIntoView({ behavior: REDUCED_MOTION.matches ? "auto" : "smooth" });
        }
      }
    });

    // 渲染第二幕至第四幕（第一幕已由 scene/scene-1/ 互動視差長卷呈現）
    actsContainer.innerHTML = SITE_DATA.storyActs
      .slice(1)
      .map(
        (act, idx) => `
        <section class="story-act-band" id="${act.id}" data-act-mood="${ACT_MOODS[idx + 1] || "paper"}">
          <div class="container">
            <header class="act-header">
              <div class="act-header-left">
                <div class="act-roman-badge" aria-hidden="true">${act.roman}</div>
                <div>
                  <h2>${act.title}</h2>
                  <p class="act-subtitle">${act.subtitle}</p>
                </div>
              </div>
              <span class="act-range">${act.range}</span>
            </header>

            <div class="scenes-timeline">
              ${act.scenes
                .map(
                  (scene) => `
                <article class="scene-spread" id="scene-${scene.page}">
                  <div class="scene-visual-wrap">
                    <div class="scene-visual" data-theme="${getSceneTheme(scene.page)}">
                      ${getSceneMotifSVG(scene.motif)}
                      <img
                        src="${scene.image}"
                        alt="鱗頁 ${scene.page}：${scene.title}"
                        loading="lazy"
                        onerror="this.remove()"
                      />
                      <span class="scene-visual-page" aria-hidden="true">${scene.page}</span>
                      <span class="scene-visual-label" aria-hidden="true">鱗頁第${scene.page}</span>
                    </div>
                  </div>

                  <div class="scene-body">
                    <div class="scene-meta">
                      <span class="scale-pill">龍鱗裝・第 ${scene.page} / 12 頁</span>
                    </div>
                    <h3>${scene.title}</h3>
                    <p class="scene-plot">${scene.plot}</p>
                    <div class="science-note ${scene.page === "01" ? "is-open" : ""}">
                      <button
                        class="science-toggle"
                        type="button"
                        aria-expanded="${scene.page === "01" ? "true" : "false"}"
                      >
                        <span class="dot" aria-hidden="true"></span>
                        <span>地質與生態註記：${scene.scienceTag}</span>
                        <svg class="chevron-svg" viewBox="0 0 20 20" fill="none" aria-hidden="true">
                          <path d="M5 7.5L10 12.5L15 7.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" />
                        </svg>
                      </button>
                      <div class="science-detail">${scene.scienceDetail}</div>
                    </div>
                  </div>
                </article>`
                )
                .join("")}
            </div>
          </div>
        </section>`
      )
      .join("");

    actsContainer.addEventListener("click", (e) => {
      const toggle = e.target.closest(".science-toggle");
      if (!toggle) return;
      const note = toggle.closest(".science-note");
      const willOpen = !note.classList.contains("is-open");
      note.classList.toggle("is-open", willOpen);
      toggle.setAttribute("aria-expanded", String(willOpen));
    });

    ecoGrid.innerHTML = SITE_DATA.ecoCases
      .map(
        (item) => `
        <article class="eco-card">
          <div class="eco-card-top">
            <span class="eco-event-badge">${item.event}</span>
            <h3 class="eco-mtn">${item.mountain}</h3>
          </div>
          <p class="eco-impact">${item.impact}</p>
          <div class="eco-solution-box">
            <p class="eco-method-title">生態修復・${item.method}</p>
            <p class="eco-solution">${item.solution}</p>
          </div>
        </article>`
      )
      .join("");

    const startBtn = document.getElementById("btn-start-scroll");
    if (startBtn) {
      startBtn.addEventListener("click", () => {
        const firstAct = document.getElementById("act-1");
        if (firstAct) {
          firstAct.scrollIntoView({ behavior: REDUCED_MOTION.matches ? "auto" : "smooth" });
        }
      });
    }

    initStoryObservers();
    initHeroParallax();
  }

  function initStoryObservers() {
    const spreads = document.querySelectorAll(".scene-spread");
    if ("IntersectionObserver" in window && !REDUCED_MOTION.matches) {
      const revealObs = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add("is-visible");
              revealObs.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.12 }
      );
      spreads.forEach((s) => revealObs.observe(s));

      const actObs = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              const id = entry.target.id;
              document.querySelectorAll(".act-jump-btn").forEach((btn) => {
                btn.classList.toggle("is-current", btn.dataset.actTarget === id);
              });
            }
          });
        },
        { rootMargin: "-28% 0px -58% 0px" }
      );
      document.querySelectorAll(".story-act-band").forEach((a) => actObs.observe(a));
    } else {
      spreads.forEach((s) => s.classList.add("is-visible"));
    }
  }

  function initHeroParallax() {
    const layers = document.querySelectorAll("[data-parallax]");
    if (!layers.length) return;
    let ticking = false;

    window.addEventListener(
      "scroll",
      () => {
        if (currentPage !== "story" || ticking || REDUCED_MOTION.matches) return;
        ticking = true;
        window.requestAnimationFrame(() => {
          const y = window.scrollY;
          if (y < 920) {
            layers.forEach((layer) => {
              const speed = parseFloat(layer.dataset.parallax) || 0.15;
              layer.style.transform = `translate3d(0, ${y * speed}px, 0)`;
            });
          }
          ticking = false;
        });
      },
      { passive: true }
    );
  }

  // ==================== 頁面二：角色介紹（全幅畫廊） ====================
  function renderCharactersPage() {
    const tabsEl = document.getElementById("char-tabs");
    const barsEl = document.getElementById("altitude-bars");
    const maxHeight = Math.max(...SITE_DATA.characters.map((c) => c.height));

    tabsEl.innerHTML = SITE_DATA.characters
      .map(
        (char) => `
        <button
          type="button"
          class="char-tab-btn ${char.id === currentCharId ? "is-active" : ""}"
          role="tab"
          aria-selected="${char.id === currentCharId}"
          tabindex="${char.id === currentCharId ? "0" : "-1"}"
          data-char-id="${char.id}"
        >
          <span class="char-tab-thumb" aria-hidden="true">
            <img src="${char.image}" alt="" loading="lazy" />
          </span>
          <span class="char-tab-meta">
            <span class="char-tab-name">${char.name}</span>
            <span class="char-tab-height">${char.heightLabel}</span>
          </span>
        </button>`
      )
      .join("");

    barsEl.innerHTML = SITE_DATA.characters
      .map((char) => {
        const pct = Math.max(36, Math.round((char.height / maxHeight) * 100));
        return `
          <button
            type="button"
            class="alt-peak-btn ${char.id === currentCharId ? "is-active" : ""}"
            data-char-id="${char.id}"
            aria-label="切換至${char.name}，最高海拔 ${char.heightLabel}"
          >
            <span class="alt-peak-val">${char.height.toLocaleString()}m</span>
            <span class="alt-peak-stage" aria-hidden="true">
              <span class="alt-peak-shape" style="height:${pct}%"></span>
            </span>
            <span class="alt-peak-name">${char.name}</span>
          </button>`;
      })
      .join("");

    const handleSelect = (e) => {
      const btn = e.target.closest("[data-char-id]");
      if (!btn) return;
      selectCharacter(btn.dataset.charId);
    };

    tabsEl.addEventListener("click", handleSelect);
    barsEl.addEventListener("click", handleSelect);

    // 鍵盤左右鍵切換角色（WAI-ARIA Tablist 規範）
    tabsEl.addEventListener("keydown", (e) => {
      if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
      e.preventDefault();
      const idx = SITE_DATA.characters.findIndex((c) => c.id === currentCharId);
      const nextIdx =
        e.key === "ArrowRight"
          ? (idx + 1) % SITE_DATA.characters.length
          : (idx - 1 + SITE_DATA.characters.length) % SITE_DATA.characters.length;
      const nextId = SITE_DATA.characters[nextIdx].id;
      selectCharacter(nextId);
      const nextBtn = tabsEl.querySelector(`[data-char-id="${nextId}"]`);
      if (nextBtn) nextBtn.focus();
    });

    renderCharacterStage(currentCharId);
  }

  function selectCharacter(charId) {
    currentCharId = charId;

    document.querySelectorAll("#char-tabs .char-tab-btn").forEach((btn) => {
      const active = btn.dataset.charId === charId;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-selected", String(active));
      btn.setAttribute("tabindex", active ? "0" : "-1");
    });

    document.querySelectorAll("#altitude-bars .alt-peak-btn").forEach((btn) => {
      btn.classList.toggle("is-active", btn.dataset.charId === charId);
    });

    renderCharacterStage(charId);
  }

  function renderCharacterStage(charId) {
    const stageEl = document.getElementById("char-stage");
    const char = SITE_DATA.characters.find((c) => c.id === charId) || SITE_DATA.characters[0];
    const inkTheme = CHAR_INK_THEMES[char.id] || CHAR_INK_THEMES.central;

    // 首次建立持久性展台與 WebGL2 水墨 MicroSlats 畫布（切換角色時不重建畫布、無閃爍）
    if (!document.getElementById("char-pedestal")) {
      stageEl.innerHTML = `
        <div class="char-pedestal" id="char-pedestal" style="--char-halo:${char.accentColor}22;">
          <span class="pedestal-watermark" id="pedestal-watermark" aria-hidden="true">${char.name}</span>
          <span class="char-seal-float" id="char-seal-float" aria-hidden="true">${char.seal}</span>
          <img
            class="char-portrait-img"
            id="char-portrait-img"
            src="${char.image}"
            alt="${char.name}擬人守護神立繪"
          />
          <span class="pedestal-ink-hint" aria-hidden="true">移動滑鼠撥墨・點擊濺墨</span>
        </div>
        <div class="char-dossier" id="char-dossier"></div>
      `;

      const pedestalEl = document.getElementById("char-pedestal");
      if (typeof window.createInkMicroSlats === "function") {
        inkSlatsInstance = window.createInkMicroSlats(pedestalEl, {
          color: inkTheme.color,
          glintColor: inkTheme.glintColor,
          slatWidth: 5,
          slatHeight: 28,
          gap: 3,
          roundness: 0.85,
          scale: 1.45,
          speed: 0.45,
          direction: 255,
          chop: 0.42,
          stretch: 0.22,
          glint: 0.65,
          contrast: 1.15,
          perspective: 0.68,
          fog: 0.78,
          interactive: true,
          cursorStrength: 1.85,
          cursorSize: 60,
          swirl: 0.65,
          trail: 2.0,
          lean: 0.75,
          intro: true,
          introDuration: 1.35,
          inkOpacity: 0.64
        });
        if (inkSlatsInstance) {
          inkSlatsInstance.setActive(currentPage === "characters");
        }
      }
    } else {
      // 更新展台角色立繪、浮水印與印章，並重播水墨波浪進場＋切換專屬墨色
      const pedestalEl = document.getElementById("char-pedestal");
      const watermarkEl = document.getElementById("pedestal-watermark");
      const sealEl = document.getElementById("char-seal-float");
      const imgEl = document.getElementById("char-portrait-img");

      if (pedestalEl) pedestalEl.style.setProperty("--char-halo", `${char.accentColor}22`);
      if (watermarkEl) watermarkEl.textContent = char.name;
      if (sealEl) sealEl.textContent = char.seal;
      if (imgEl) {
        imgEl.style.animation = "none";
        imgEl.src = char.image;
        imgEl.alt = `${char.name}擬人守護神立繪`;
        void imgEl.offsetWidth;
        imgEl.style.animation = "";
      }
      if (inkSlatsInstance) {
        inkSlatsInstance.setTheme({
          color: inkTheme.color,
          glintColor: inkTheme.glintColor,
          replayIntro: true
        });
      }
    }

    const dossierEl = document.getElementById("char-dossier");
    dossierEl.innerHTML = `
      <div class="char-header-row">
        <div>
          <h2 class="char-name">${char.name}</h2>
          <p class="char-role-title">${char.title}</p>
        </div>
        <span class="gender-pill">守護神・${char.gender}</span>
      </div>

      <p class="char-summary-quote">${char.summary}</p>

      <div class="char-stats-grid">
        <div class="stat-box">
          <span class="stat-label">地質年代（年齡）</span>
          <span class="stat-value">${char.age}</span>
          <span class="stat-sub">${char.ageNote}</span>
        </div>
        <div class="stat-box">
          <span class="stat-label">最高海拔（身量）</span>
          <span class="stat-value">${char.heightLabel}</span>
          <span class="stat-sub">臺灣五大山脈守護者</span>
        </div>
      </div>

      <div class="trait-pills">
        ${char.personality.map((p) => `<span class="trait-pill">${p}</span>`).join("")}
        ${char.species.map((s) => `<span class="trait-pill species">特有生態・${s}</span>`).join("")}
      </div>

      <div class="dossier-tabs" role="tablist" aria-label="角色卷宗分頁">
        <button
          type="button"
          class="dossier-tab-btn ${currentDossierTab === "profile" ? "is-active" : ""}"
          data-dossier-tab="profile"
          role="tab"
          aria-selected="${currentDossierTab === "profile"}"
        >角色設定與轉化</button>
        <button
          type="button"
          class="dossier-tab-btn ${currentDossierTab === "geology" ? "is-active" : ""}"
          data-dossier-tab="geology"
          role="tab"
          aria-selected="${currentDossierTab === "geology"}"
        >地質與氣候考據</button>
      </div>

      <div class="dossier-panel ${currentDossierTab === "profile" ? "is-active" : ""}" data-dossier-panel="profile">
        <div class="dossier-block">
          <h4>外觀特徵</h4>
          <p>${char.appearance}</p>
        </div>
        <div class="dossier-block">
          <h4>擬人化轉化依據</h4>
          <p>${char.personification}</p>
        </div>
      </div>

      <div class="dossier-panel ${currentDossierTab === "geology" ? "is-active" : ""}" data-dossier-panel="geology">
        <div class="dossier-block">
          <h4>形成與地質結構</h4>
          <p>${char.geology}</p>
        </div>
        <div class="dossier-block">
          <h4>氣候與植群環境</h4>
          <p>${char.climate}</p>
        </div>
      </div>
    `;

    dossierEl.querySelectorAll(".dossier-tab-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        currentDossierTab = btn.dataset.dossierTab;
        dossierEl.querySelectorAll(".dossier-tab-btn").forEach((b) => {
          const active = b.dataset.dossierTab === currentDossierTab;
          b.classList.toggle("is-active", active);
          b.setAttribute("aria-selected", String(active));
        });
        dossierEl.querySelectorAll(".dossier-panel").forEach((p) => {
          p.classList.toggle("is-active", p.dataset.dossierPanel === currentDossierTab);
        });
      });
    });
  }

  // ==================== 頁面三：作品展示渲染 ====================
  function renderWorksPage() {
    document.getElementById("scroll-description").textContent = SITE_DATA.works.scroll.description;
    document.getElementById("scroll-specs").innerHTML = SITE_DATA.works.scroll.specs
      .map(
        (s) => `
        <div class="spec-row">
          <dt>${s.label}</dt>
          <dd>${s.value}</dd>
        </div>`
      )
      .join("");

    const allScenes = SITE_DATA.storyActs.flatMap((a) => a.scenes);
    const trackEl = document.getElementById("scroll-scales-track");
    const readoutEl = document.getElementById("sim-live-readout");
    const sliderEl = document.getElementById("scroll-spread-slider");
    const spreadValueEl = document.getElementById("scroll-spread-value");
    const sheetEl = document.getElementById("scroll-backing-sheet");
    const innerCanvasEl = sheetEl ? sheetEl.querySelector(".scroll-inner-canvas") : null;
    const rightRollerEl = document.getElementById("scroll-roller-right");
    const tieRibbonEl = document.getElementById("scroll-tie-ribbon");
    const shadowEl = document.getElementById("scroll-pedestal-shadow");
    const rigEl = document.getElementById("scroll-3d-rig");
    const playBtn = document.getElementById("btn-scroll-play");
    const playLabel = document.getElementById("scroll-play-label");
    const view3dBtn = document.getElementById("btn-scroll-3d");

    trackEl.innerHTML = allScenes
      .map((scene, idx) => {
        const panoX = ((idx / Math.max(1, allScenes.length - 1)) * 100).toFixed(2);
        return `
          <button
            class="dragon-scale-leaf"
            type="button"
            data-jump-scene="${scene.page}"
            data-scene-title="${scene.title}"
            aria-label="前往故事鱗頁 ${scene.page}：${scene.title}"
            style="--pano-x:${panoX}%;"
          >
            <span class="leaf-num">${scene.page}</span>
            <span class="leaf-title">${scene.title.slice(0, 4)}</span>
          </button>`;
      })
      .join("");

    const presetBtns = document.querySelectorAll(".sim-preset-btn");
    const leafEls = Array.from(trackEl.querySelectorAll(".dragon-scale-leaf"));

    let currentSpread = 100;
    let scrollVelocity = 0;
    let scrollAnimRaf = null;

    function cancelScrollAnim(resetVelocity = true) {
      if (scrollAnimRaf) {
        cancelAnimationFrame(scrollAnimRaf);
        scrollAnimRaf = null;
      }
      if (resetVelocity) {
        scrollVelocity = 0;
      }
    }

    function updateScrollSpread(val) {
      const pct = Math.max(0, Math.min(100, Number(val)));
      currentSpread = pct;
      const t = pct / 100;
      const isCompact = window.innerWidth <= 640;

      // 1. 綾錦底卷寬度隨展開度平滑伸縮（0% 緊密收合 → 100% 完整全景，未展開頁面隱藏於右軸內）
      const minW = 18;
      const maxW = isCompact ? 636 : 852;
      const sheetW = minW + (maxW - minW) * t;
      if (sheetEl) sheetEl.style.setProperty("--scroll-sheet-w", `${sheetW.toFixed(1)}px`);
      if (shadowEl) shadowEl.style.setProperty("--shadow-w", `${(sheetW + 64).toFixed(1)}px`);
      if (innerCanvasEl) {
        const revealAlpha = Math.min(1, pct / 4);
        innerCanvasEl.style.opacity = revealAlpha.toFixed(3);
      }

      // 2. 右側實木卷軸旋轉高光位移
      if (rightRollerEl) {
        const spinOffset = -((pct * 2.4) % 18);
        rightRollerEl.style.setProperty("--roller-spin", `${spinOffset.toFixed(1)}px`);
      }

      // 3. 赭紅絲帶僅於收合時呈現，展開即鬆開淡出
      if (tieRibbonEl) {
        const tieOpacity = Math.max(0, 1 - pct / 12);
        tieRibbonEl.style.opacity = tieOpacity.toFixed(3);
      }

      // 4. 12 片龍鱗頁維持 1:1 原始尺寸與平鋪不擠壓變形；隨卷軸拉開逐頁顯露
      const leafW = isCompact ? 46 : 64;
      const trackStartX = 68; // 左側留白 14px + 題簽 44px + 間距 10px

      leafEls.forEach((leaf, idx) => {
        const leafStartX = trackStartX + idx * leafW;
        const isStillRolled = leafStartX >= sheetW - 4;
        leaf.classList.toggle("is-rolled", isStillRolled);
        leaf.tabIndex = isStillRolled ? -1 : 0;
      });

      const roundedPct = Math.round(pct);
      if (sliderEl && Number(sliderEl.value) !== roundedPct) {
        sliderEl.value = String(roundedPct);
      }
      if (spreadValueEl) {
        spreadValueEl.textContent = `${roundedPct}%`;
      }

      presetBtns.forEach((btn) => {
        const presetVal = Number(btn.dataset.spread);
        const isActive = presetVal === 0 ? pct <= 5 : pct >= 95;
        btn.classList.toggle("is-active", isActive);
      });

      if (playLabel) {
        playLabel.textContent = pct >= 50 ? "播放收合動畫" : "播放展開動畫";
      }
    }

    // 物理阻尼展卷（略過阻尼 ζ ≈ 1.08，無回彈、起勢沉穩、收尾綿長如實木手卷）
    function animateScrollTo(targetPct, { stiffness = 6.2, damping = 5.35 } = {}) {
      cancelScrollAnim(false);
      if (REDUCED_MOTION.matches) {
        scrollVelocity = 0;
        updateScrollSpread(targetPct);
        return;
      }
      let lastTime = performance.now();

      function step(now) {
        const dt = Math.min((now - lastTime) / 1000, 0.032);
        lastTime = now;

        // 兩段子步積分確保高更新率螢幕下阻尼曲線完全一致
        const subDt = dt * 0.5;
        let nextVal = currentSpread;
        for (let i = 0; i < 2; i++) {
          const force = (targetPct - nextVal) * stiffness;
          const accel = force - scrollVelocity * damping;
          scrollVelocity += accel * subDt;
          nextVal += scrollVelocity * subDt;
        }

        if (Math.abs(targetPct - nextVal) < 0.08 && Math.abs(scrollVelocity) < 0.15) {
          scrollVelocity = 0;
          updateScrollSpread(targetPct);
          scrollAnimRaf = null;
          return;
        }

        updateScrollSpread(nextVal);
        scrollAnimRaf = requestAnimationFrame(step);
      }
      scrollAnimRaf = requestAnimationFrame(step);
    }

    playWorksIntroScrollFn = () => {
      scrollVelocity = 0;
      updateScrollSpread(0);
      animateScrollTo(100);
    };

    if (playBtn) {
      playBtn.addEventListener("click", () => {
        if (currentSpread >= 50) {
          animateScrollTo(0);
        } else {
          animateScrollTo(100);
        }
      });
    }

    if (view3dBtn && rigEl) {
      view3dBtn.addEventListener("click", () => {
        const is3d = rigEl.classList.toggle("is-3d");
        view3dBtn.classList.toggle("is-active", is3d);
        view3dBtn.setAttribute("aria-pressed", String(is3d));
        view3dBtn.textContent = is3d ? "立體俯視" : "正面平鋪";
      });
    }

    if (sliderEl) {
      sliderEl.addEventListener("input", () => {
        cancelScrollAnim(true);
        updateScrollSpread(sliderEl.value);
      });
    }

    presetBtns.forEach((btn) => {
      btn.addEventListener("click", () => animateScrollTo(Number(btn.dataset.spread)));
    });
    window.addEventListener("resize", () => updateScrollSpread(currentSpread), { passive: true });
    updateScrollSpread(100);

    // 懸停或聚焦鱗頁時即時顯示標題
    const showLeafHint = (e) => {
      const leaf = e.target.closest("[data-jump-scene]");
      if (!leaf) return;
      readoutEl.textContent = `鱗頁第 ${leaf.dataset.jumpScene} 頁 — 《${leaf.dataset.sceneTitle}》（點擊跳轉至故事段落）`;
    };
    trackEl.addEventListener("mouseover", showLeafHint);
    trackEl.addEventListener("focusin", showLeafHint);

    trackEl.addEventListener("click", (e) => {
      const leaf = e.target.closest("[data-jump-scene]");
      if (!leaf) return;
      const page = leaf.dataset.jumpScene;
      switchPage("story", { scrollTop: false, updateHash: true, moveFocus: false });
      setTimeout(() => {
        const targetScene =
          page === "01" || page === "02"
            ? document.getElementById("act-1")
            : document.getElementById(`scene-${page}`);
        if (targetScene) {
          targetScene.scrollIntoView({
            behavior: REDUCED_MOTION.matches ? "auto" : "smooth",
            block: page === "01" || page === "02" ? "start" : "center"
          });
        }
      }, 80);
    });

    document.getElementById("palette-swatches").innerHTML = SITE_DATA.project.palette
      .map(
        (c) => `
        <div class="swatch-card">
          <div class="swatch-color" style="background:${c.hex}"></div>
          <div class="swatch-info">
            <div class="swatch-name">${c.name}</div>
            <div class="swatch-hex">${c.hex}</div>
            <p class="swatch-desc">${c.desc}</p>
          </div>
        </div>`
      )
      .join("");

    renderTalismanBlock();
    renderBookmarkBlock();

    document.getElementById("credits-dept").textContent = SITE_DATA.project.department;
    document.getElementById("credits-courses").textContent = `所屬課群：${SITE_DATA.project.courses}`;
    document.getElementById("credits-advisor").textContent = SITE_DATA.project.advisor;
    document.getElementById("credits-members").textContent = SITE_DATA.project.members.join("、");
  }

  function renderTalismanBlock() {
    const container = document.getElementById("merch-talisman");
    const merch = SITE_DATA.works.merchandise[0];
    const activeChar =
      SITE_DATA.characters.find((c) => c.id === currentTalismanId) || SITE_DATA.characters[0];

    container.innerHTML = `
      <div class="merch-visual-box">
        <div class="talisman-preview">
          <div class="talisman-cord" aria-hidden="true"></div>
          <div class="talisman-pentagon">
            <img src="${activeChar.image}" alt="${activeChar.name}壓克力護身符示意" />
          </div>
          <div class="talisman-bead" aria-hidden="true"></div>
          <div class="talisman-tassel" aria-hidden="true"></div>
        </div>
        <div class="mini-mtn-switcher" id="talisman-switcher" role="group" aria-label="切換護身符款式">
          ${SITE_DATA.characters
            .map(
              (c) => `
              <button
                type="button"
                class="mini-mtn-btn ${c.id === currentTalismanId ? "is-active" : ""}"
                data-talisman-id="${c.id}"
              >${c.name}</button>`
            )
            .join("")}
        </div>
      </div>

      <div class="merch-info">
        <p class="eyebrow">衍生文創・一套 5 款</p>
        <h3>${merch.name}</h3>
        <p class="merch-tagline">${merch.tagline}</p>
        <p class="merch-concept">${merch.concept}</p>
        <dl class="spec-list">
          ${merch.specs
            .map(
              (s) => `
              <div class="spec-row">
                <dt>${s.label}</dt>
                <dd>${s.value}</dd>
              </div>`
            )
            .join("")}
        </dl>
      </div>
    `;

    container.querySelector("#talisman-switcher").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-talisman-id]");
      if (!btn) return;
      currentTalismanId = btn.dataset.talismanId;
      renderTalismanBlock();
    });
  }

  function renderBookmarkBlock() {
    const container = document.getElementById("merch-bookmark");
    const merch = SITE_DATA.works.merchandise[1];

    container.innerHTML = `
      <div class="merch-visual-box">
        <div class="bookmark-fan">
          ${SITE_DATA.characters
            .map(
              (c) => `
              <div class="bookmark-strip" style="--bm-accent:${c.accentColor}">
                <span class="bookmark-hole" aria-hidden="true"></span>
                <div class="bookmark-art">
                  <img src="${c.image}" alt="${c.name}角色書籤" loading="lazy" />
                </div>
                <span class="bookmark-label">${c.name.replace("山脈", "")}</span>
              </div>`
            )
            .join("")}
        </div>
        <p style="font-size:0.82rem;color:var(--c-ink-muted);">滑鼠移至書籤上方可細看五大山脈守護神立繪</p>
      </div>

      <div class="merch-info">
        <p class="eyebrow">衍生文創・一套 5 款</p>
        <h3>${merch.name}</h3>
        <p class="merch-tagline">${merch.tagline}</p>
        <p class="merch-concept">${merch.concept}</p>
        <dl class="spec-list">
          ${merch.specs
            .map(
              (s) => `
              <div class="spec-row">
                <dt>${s.label}</dt>
                <dd>${s.value}</dd>
              </div>`
            )
            .join("")}
        </dl>
      </div>
    `;
  }

  // ==================== 第一幕互動視差長卷 (GSAP + Lenis + 高效能靈氣粒子) ====================
  function initScrollytelling() {
    const act1 = document.getElementById("act-1");
    if (!act1) return;

    // 1. Canvas 金色靈氣粒子特效（預先繪製離屏光點貼圖，免去每幀 shadowBlur 耗能）
    const canvas = document.getElementById("spirit-particles");
    if (canvas && !REDUCED_MOTION.matches) {
      const ctx = canvas.getContext("2d");
      const particles = [];
      let isAct1InView = true;

      // 預先建立 24x24 發光粒子貼圖（效能比每幀 shadowBlur 快百倍）
      const sprite = document.createElement("canvas");
      sprite.width = 24;
      sprite.height = 24;
      const sctx = sprite.getContext("2d");
      const grad = sctx.createRadialGradient(12, 12, 0.5, 12, 12, 11);
      grad.addColorStop(0, "rgba(255, 240, 185, 1)");
      grad.addColorStop(0.35, "rgba(245, 215, 120, 0.75)");
      grad.addColorStop(1, "rgba(245, 215, 120, 0)");
      sctx.fillStyle = grad;
      sctx.fillRect(0, 0, 24, 24);

      function resizeCanvas() {
        canvas.width = canvas.clientWidth || window.innerWidth;
        canvas.height = canvas.clientHeight || window.innerHeight;
      }
      window.addEventListener("resize", resizeCanvas, { passive: true });
      resizeCanvas();

      if ("IntersectionObserver" in window) {
        const visObs = new IntersectionObserver(
          (entries) => {
            isAct1InView = entries[0].isIntersecting;
          },
          { rootMargin: "100px 0px" }
        );
        visObs.observe(act1);
      }

      for (let i = 0; i < 48; i++) {
        particles.push({
          x: Math.random() * canvas.width,
          y: Math.random() * canvas.height,
          size: (Math.random() * 2.2 + 0.8) * 6,
          speedY: Math.random() * 0.55 + 0.2,
          speedX: (Math.random() - 0.5) * 0.35,
          alpha: Math.random() * 0.7 + 0.2,
          pulse: Math.random() * 0.018 + 0.005
        });
      }

      function animateParticles() {
        if (currentPage === "story" && isAct1InView) {
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          for (let i = 0; i < particles.length; i++) {
            const p = particles[i];
            p.y -= p.speedY;
            p.x += p.speedX;
            p.alpha += p.pulse;
            if (p.alpha > 0.9 || p.alpha < 0.15) p.pulse = -p.pulse;
            if (p.y < -16) {
              p.y = canvas.height + 16;
              p.x = Math.random() * canvas.width;
            }
            ctx.globalAlpha = p.alpha;
            ctx.drawImage(sprite, p.x - p.size * 0.5, p.y - p.size * 0.5, p.size, p.size);
          }
          ctx.globalAlpha = 1;
        }
        requestAnimationFrame(animateParticles);
      }
      animateParticles();
    }

    // 1.5 迷霧粒子畫布（柔和雲霧微團＋金砂水霧微粒，僅在轉場可見時運算）
    const mistCanvas = document.getElementById("mist-particles");
    if (mistCanvas && !REDUCED_MOTION.matches) {
      const mctx = mistCanvas.getContext("2d");

      // 離屏貼圖 A：柔和雲霧團（64x64）
      const puffSprite = document.createElement("canvas");
      puffSprite.width = 64;
      puffSprite.height = 64;
      const pctx = puffSprite.getContext("2d");
      const pGrad = pctx.createRadialGradient(32, 32, 2, 32, 32, 30);
      pGrad.addColorStop(0, "rgba(250, 247, 238, 0.55)");
      pGrad.addColorStop(0.55, "rgba(224, 235, 231, 0.25)");
      pGrad.addColorStop(1, "rgba(224, 235, 231, 0)");
      pctx.fillStyle = pGrad;
      pctx.fillRect(0, 0, 64, 64);

      // 離屏貼圖 B：金砂水霧光點（20x20）
      const moteSprite = document.createElement("canvas");
      moteSprite.width = 20;
      moteSprite.height = 20;
      const gctx = moteSprite.getContext("2d");
      const gGrad = gctx.createRadialGradient(10, 10, 0.5, 10, 10, 9);
      gGrad.addColorStop(0, "rgba(255, 245, 205, 0.95)");
      gGrad.addColorStop(0.45, "rgba(230, 198, 120, 0.55)");
      gGrad.addColorStop(1, "rgba(230, 198, 120, 0)");
      gctx.fillStyle = gGrad;
      gctx.fillRect(0, 0, 20, 20);

      function resizeMistCanvas() {
        mistCanvas.width = mistCanvas.clientWidth || window.innerWidth;
        mistCanvas.height = mistCanvas.clientHeight || window.innerHeight;
      }
      window.addEventListener("resize", resizeMistCanvas, { passive: true });
      resizeMistCanvas();

      const mistPuffs = [];
      for (let i = 0; i < 24; i++) {
        const fromLeft = i % 2 === 0;
        mistPuffs.push({
          x: Math.random() * mistCanvas.width,
          y: Math.random() * mistCanvas.height,
          size: Math.random() * 140 + 90,
          vx: (fromLeft ? -1 : 1) * (Math.random() * 0.65 + 0.25),
          vy: (Math.random() - 0.5) * 0.35,
          alpha: Math.random() * 0.45 + 0.2
        });
      }

      const mistMotes = [];
      for (let i = 0; i < 42; i++) {
        mistMotes.push({
          x: Math.random() * mistCanvas.width,
          y: Math.random() * mistCanvas.height,
          size: Math.random() * 11 + 5,
          vx: (Math.random() - 0.5) * 0.9,
          vy: -(Math.random() * 0.6 + 0.2),
          alpha: Math.random() * 0.75 + 0.2,
          pulse: Math.random() * 0.02 + 0.006
        });
      }

      function animateMistParticles() {
        const currentOpacity = parseFloat(mistCanvas.style.opacity || "0");
        if (currentPage === "story" && currentOpacity > 0.02) {
          mctx.clearRect(0, 0, mistCanvas.width, mistCanvas.height);

          for (let i = 0; i < mistPuffs.length; i++) {
            const p = mistPuffs[i];
            p.x += p.vx;
            p.y += p.vy;
            if (p.x < -p.size) p.x = mistCanvas.width + p.size * 0.5;
            if (p.x > mistCanvas.width + p.size) p.x = -p.size * 0.5;
            if (p.y < -p.size) p.y = mistCanvas.height + p.size * 0.5;
            if (p.y > mistCanvas.height + p.size) p.y = -p.size * 0.5;
            mctx.globalAlpha = p.alpha;
            mctx.drawImage(puffSprite, p.x - p.size * 0.5, p.y - p.size * 0.5, p.size, p.size);
          }

          for (let i = 0; i < mistMotes.length; i++) {
            const m = mistMotes[i];
            m.x += m.vx;
            m.y += m.vy;
            m.alpha += m.pulse;
            if (m.alpha > 0.92 || m.alpha < 0.15) m.pulse = -m.pulse;
            if (m.y < -14) {
              m.y = mistCanvas.height + 14;
              m.x = Math.random() * mistCanvas.width;
            }
            if (m.x < -14) m.x = mistCanvas.width + 14;
            if (m.x > mistCanvas.width + 14) m.x = -14;
            mctx.globalAlpha = m.alpha;
            mctx.drawImage(moteSprite, m.x - m.size * 0.5, m.y - m.size * 0.5, m.size, m.size);
          }
          mctx.globalAlpha = 1;
        }
        requestAnimationFrame(animateMistParticles);
      }
      animateMistParticles();
    }

    if (REDUCED_MOTION.matches) return;

    // 2. Lenis 平滑滾動（降低阻尼時間，避免跟手延遲感）
    if (typeof Lenis !== "undefined" && typeof gsap !== "undefined") {
      lenisInstance = new Lenis({ duration: 0.75, smoothWheel: true });
      if (typeof ScrollTrigger !== "undefined") {
        lenisInstance.on("scroll", ScrollTrigger.update);
      }
      gsap.ticker.add((time) => {
        lenisInstance.raf(time * 1000);
      });
      gsap.ticker.lagSmoothing(0);
    }

    // 2.5 生成輕量化三層大中小獨立雲海（9 朵無縫巨雲＋12 朵中層主雲＋10 朵前景小雲＝31 朵，無屏閃放射撥開）
    const openingCloudsEl = document.getElementById("s1-opening-clouds");
    const openingCloudSpecs = [];
    if (openingCloudsEl && !openingCloudsEl.querySelector(".s1-part-cloud")) {
      const frag = document.createDocumentFragment();

      const addOpeningCloud = ({
        src,
        tierClass,
        leftPct,
        topPct,
        widthVw,
        minWidthPx,
        flipX,
        rotate,
        initialOpacity,
        outX,
        outY,
        endScale,
        duration,
        startAt
      }) => {
        const img = document.createElement("img");
        img.src = src;
        img.alt = "";
        img.className = `s1-part-cloud ${tierClass}`;
        img.setAttribute("aria-hidden", "true");
        img.style.left = `${leftPct.toFixed(1)}%`;
        img.style.top = `${topPct.toFixed(1)}%`;
        img.style.width = `${widthVw.toFixed(1)}vw`;
        if (minWidthPx) img.style.minWidth = minWidthPx;
        img.style.opacity = String(initialOpacity);
        img.style.transform = `rotate(${rotate}deg) scaleX(${flipX})`;
        frag.appendChild(img);

        openingCloudSpecs.push({
          el: img,
          flipX,
          rotate,
          initialOpacity,
          outX,
          outY,
          endScale,
          duration,
          startAt
        });
      };

      // 1) 18 朵腹尾互補的底層密實巨雲（4 列 × 4 欄確保雲腹橫跨 -12%~106%、縱跨 -18%~106% 完全無縫＋中央雙鎖心）
      const backRows = [-18, 10, 36, 62];
      const backCols = [
        { left: -12, src: "scene/scene-1/cloud_5.png", flip: 1 },
        { left: 10, src: "scene/scene-1/cloud_5.png", flip: 1 },
        { left: 18, src: "scene/scene-1/cloud_4.png", flip: 1 },
        { left: 42, src: "scene/scene-1/cloud_4.png", flip: 1 }
      ];
      const backSpots = [];
      backRows.forEach((topVal, rIdx) => {
        backCols.forEach((colCfg, cIdx) => {
          const jitterX = (Math.random() - 0.5) * 4;
          const jitterY = (Math.random() - 0.5) * 4;
          backSpots.push({
            left: colCfg.left + jitterX,
            top: topVal + jitterY,
            src: colCfg.src,
            flip: colCfg.flip,
            widthVw: 66 + Math.random() * 10,
            bellyOffsetX: colCfg.src.includes("cloud_5") ? 0.28 : 0.68,
            rIdx,
            cIdx
          });
        });
      });
      // 中央雙鎖心巨雲（兩個厚雲腹直接交疊封死正中央）
      backSpots.push(
        {
          left: 12,
          top: 22,
          src: "scene/scene-1/cloud_5.png",
          flip: 1,
          widthVw: 72,
          bellyOffsetX: 0.28
        },
        {
          left: 16,
          top: 24,
          src: "scene/scene-1/cloud_4.png",
          flip: 1,
          widthVw: 72,
          bellyOffsetX: 0.68
        }
      );

      backSpots.forEach((spot) => {
        const widthVw = spot.widthVw;
        const centerX = spot.left + widthVw * spot.bellyOffsetX;
        const centerY = spot.top + 22;
        const dx = centerX - 50;
        const dy = centerY - 50;
        const distNorm = Math.min(1, Math.hypot(dx, dy) / 72);
        const rotate = Number(((Math.random() - 0.5) * 5).toFixed(1));

        addOpeningCloud({
          src: spot.src,
          tierClass: "s1-tier-back",
          leftPct: spot.left,
          topPct: spot.top,
          widthVw,
          minWidthPx: "480px",
          flipX: spot.flip,
          rotate,
          initialOpacity: 1,
          outX: (dx >= 0 ? 1 : -1) * (88 + Math.random() * 20),
          outY: dy * 0.65,
          endScale: 1.14 + Math.random() * 0.08,
          duration: 0.19 + Math.random() * 0.03,
          startAt: Number((0.015 + distNorm * 0.02).toFixed(3))
        });
      });

      // 2) 10 朵中層錯落主雲（5 欄 × 2 列，cloud_1 / 3 / 4 / 5，寬度 28–42vw）
      const midSources = [
        "scene/scene-1/cloud_1.png",
        "scene/scene-1/cloud_3.png",
        "scene/scene-1/cloud_4.png",
        "scene/scene-1/cloud_5.png"
      ];
      for (let row = 0; row < 2; row++) {
        for (let col = 0; col < 5; col++) {
          const leftPct = col * 21 - 8 + (Math.random() - 0.5) * 10;
          const topPct = row * 44 + 4 + (Math.random() - 0.5) * 14;
          const widthVw = 28 + Math.random() * 14;
          const centerX = leftPct + widthVw * 0.5;
          const centerY = topPct + 14;
          const dx = centerX - 50;
          const dy = centerY - 50;
          const distNorm = Math.min(1, Math.hypot(dx, dy) / 72);

          addOpeningCloud({
            src: midSources[Math.floor(Math.random() * midSources.length)],
            tierClass: "s1-tier-mid",
            leftPct,
            topPct,
            widthVw,
            minWidthPx: "",
            flipX: Math.random() > 0.5 ? 1 : -1,
            rotate: Number(((Math.random() - 0.5) * 14).toFixed(1)),
            initialOpacity: Number((0.94 + Math.random() * 0.06).toFixed(2)),
            outX: (dx >= 0 ? 1 : -1) * (102 + Math.random() * 28),
            outY: dy * 0.75,
            endScale: 1.2 + Math.random() * 0.1,
            duration: 0.16 + Math.random() * 0.03,
            startAt: Number((0.005 + distNorm * 0.022).toFixed(3))
          });
        }
      }

      // 3) 8 朵前景精緻小雲（4 欄 × 2 列，cloud_1 / 2 / 3，寬度 14–24vw）
      const frontSources = [
        "scene/scene-1/cloud_1.png",
        "scene/scene-1/cloud_2.png",
        "scene/scene-1/cloud_3.png"
      ];
      for (let row = 0; row < 2; row++) {
        for (let col = 0; col < 4; col++) {
          const leftPct = col * 25 + (Math.random() - 0.5) * 12;
          const topPct = row * 46 + 10 + (Math.random() - 0.5) * 16;
          const widthVw = 14 + Math.random() * 10;
          const centerX = leftPct + widthVw * 0.5;
          const centerY = topPct + 10;
          const dx = centerX - 50;
          const dy = centerY - 50;
          const distNorm = Math.min(1, Math.hypot(dx, dy) / 72);

          addOpeningCloud({
            src: frontSources[Math.floor(Math.random() * frontSources.length)],
            tierClass: "s1-tier-front",
            leftPct,
            topPct,
            widthVw,
            minWidthPx: "140px",
            flipX: Math.random() > 0.5 ? 1 : -1,
            rotate: Number(((Math.random() - 0.5) * 18).toFixed(1)),
            initialOpacity: Number((0.9 + Math.random() * 0.08).toFixed(2)),
            outX: (dx >= 0 ? 1 : -1) * (120 + Math.random() * 35),
            outY: dy * 0.85,
            endScale: 1.28 + Math.random() * 0.1,
            duration: 0.13 + Math.random() * 0.03,
            startAt: Number((distNorm * 0.02).toFixed(3))
          });
        }
      }

      openingCloudsEl.appendChild(frag);
    }

    // 3. GSAP ScrollTrigger 兩幕一鏡到底時間軸（第一幕 → 撥開迷霧穿越 → 第二幕）
    if (typeof gsap !== "undefined" && typeof ScrollTrigger !== "undefined") {
      gsap.registerPlugin(ScrollTrigger);

      const tl = gsap.timeline({
        defaults: { force3D: true },
        scrollTrigger: {
          trigger: "#act-1",
          start: "top top",
          end: "bottom bottom",
          scrub: 0.35
        }
      });

      // --- 階段 A（0.00 ~ 0.48）：三層雲海撥開 → 臺灣群山島嶼維持原比例、雲朵自動飄動與文字上浮 ---
      // 36 朵大中小雲朵分層向外撥開（不放大，僅水平／垂直移開並淡出）
      openingCloudSpecs.forEach((spec) => {
        tl.fromTo(
          spec.el,
          {
            xPercent: 0,
            yPercent: 0,
            rotation: spec.rotate,
            scaleX: spec.flipX,
            scaleY: 1,
            autoAlpha: spec.initialOpacity
          },
          {
            xPercent: spec.outX,
            yPercent: spec.outY,
            rotation: spec.rotate,
            scaleX: spec.flipX,
            scaleY: 1,
            autoAlpha: 0,
            duration: spec.duration,
            ease: "power2.out"
          },
          spec.startAt
        );
      });

      // 底部滾動提示快速淡出
      tl.to("#act1-scroll-cue", { opacity: 0, y: 12, duration: 0.05, ease: "power1.out" }, 0.02);

      // 第一幕敘事文字（單張字卡：待雲層撥開後於 0.16 浮現，0.33 往上淡出銜接俯衝轉場）
      tl.to("#act1-text1", { opacity: 1, y: 0, duration: 0.06, ease: "power2.out" }, 0.16)
        .to("#act1-text1", { opacity: 0, y: -38, duration: 0.05, ease: "power2.in" }, 0.33);

      // --- 階段 B（0.38 ~ 0.72）：地圖高速放大俯衝穿透 → 採用第一幕手繪雲海向內收攏包覆 → 再次撥開進入第二幕 ---
      // 1) 俯衝穿透臺灣島嶼中央群峰
      tl.to(
        "#act-1 .s1-bg",
        { scale: 3.4, duration: 0.16, ease: "power2.in" },
        0.38
      );
      tl.to(
        "#scene-1-group .s1-drift-cloud",
        { autoAlpha: 0, duration: 0.08, ease: "power2.in" },
        0.4
      );

      // 2) 與第一幕開場相同的 36 朵手繪大中小雲朵，從四周向內收攏包覆畫面（0.40 → 0.525），
      //    完全覆蓋後再於 0.54 → 0.72 再次向外撥開顯露第二幕
      openingCloudSpecs.forEach((spec) => {
        const gatherStart = Number((0.4 + spec.startAt * 0.6).toFixed(3));
        const gatherDur = Number((0.09 + (spec.duration - 0.13) * 0.25).toFixed(3));
        const reopenStart = Number((0.54 + spec.startAt * 0.85).toFixed(3));
        const reopenDur = Number((spec.duration * 0.82).toFixed(3));

        // 向內收攏合圍
        tl.to(
          spec.el,
          {
            xPercent: 0,
            yPercent: 0,
            autoAlpha: spec.initialOpacity,
            duration: gatherDur,
            ease: "power2.inOut"
          },
          gatherStart
        );

        // 切換完成後再次向外撥開
        tl.to(
          spec.el,
          {
            xPercent: spec.outX,
            yPercent: spec.outY,
            autoAlpha: 0,
            duration: reopenDur,
            ease: "power2.out"
          },
          reopenStart
        );
      });

      // 穿雲瞬間點綴金砂水霧微粒
      tl.fromTo(
        "#mist-particles",
        { opacity: 0 },
        { opacity: 0.85, duration: 0.07, ease: "power1.out" },
        0.44
      ).to(
        "#mist-particles",
        { opacity: 0, duration: 0.12, ease: "power2.out" },
        0.57
      );

      // 3) 趁 36 朵手繪雲朵於 0.51~0.53 完全封滿畫面時無縫切換第一幕 → 第二幕
      tl.to("#scene-1-group", { autoAlpha: 0, duration: 0.03, ease: "none" }, 0.505);
      tl.fromTo(
        "#scene-2-group",
        { autoAlpha: 0, scale: 1.08 },
        { autoAlpha: 1, scale: 1, duration: 0.09, ease: "power2.out" },
        0.51
      );

      // --- 階段 C（0.58 ~ 1.00）：第二幕雷雨護民緩緩推進（週期性雷光由 CSS 獨立控制） ---
      tl.to("#act-1 .s2-main", { scale: 1.12, duration: 0.42, ease: "none" }, 0.58);

      // 第二幕敘事文字（待手繪雲海再次撥開後浮現）
      tl.to("#act2-text1", { opacity: 1, y: 0, duration: 0.08, ease: "power2.out" }, 0.69)
        .to("#act2-text1", { opacity: 0, y: -36, duration: 0.08, ease: "power2.in" }, 0.89);
    }
  }

  // ==================== 自動捲動閱讀控制 ====================
  function initAutoScroll() {
    const toggleBtn = document.getElementById("btn-autoscroll");
    const labelEl = document.getElementById("autoscroll-label");
    if (!toggleBtn || !labelEl) return;

    // 固定 1.5 倍速（132 px/sec）
    const AUTO_SCROLL_PX_PER_SEC = 132;
    let isPlaying = false;
    let rafId = null;
    let lastTime = 0;
    let virtualY = 0;

    function stopAutoScroll() {
      if (!isPlaying) return;
      isPlaying = false;
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
      if (lenisInstance) {
        lenisInstance.start();
      }
      toggleBtn.classList.remove("is-playing");
      toggleBtn.setAttribute("aria-pressed", "false");
      labelEl.textContent = "自動捲動";
    }

    stopAutoScrollFn = stopAutoScroll;

    function tick(now) {
      if (!isPlaying) return;
      if (!lastTime) lastTime = now;
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
      if (virtualY >= maxScroll - 2) {
        stopAutoScroll();
        return;
      }

      virtualY = Math.min(maxScroll, virtualY + AUTO_SCROLL_PX_PER_SEC * dt);
      window.scrollTo(0, virtualY);
      if (typeof ScrollTrigger !== "undefined") {
        ScrollTrigger.update();
      }

      rafId = requestAnimationFrame(tick);
    }

    function startAutoScroll() {
      if (isPlaying || currentPage !== "story") return;
      isPlaying = true;
      lastTime = 0;
      virtualY = window.scrollY;
      // 自動捲動期間暫停 Lenis 慣性循環，避免雙重 scrollTo 搶奪造成畫面閃爍
      if (lenisInstance) {
        lenisInstance.stop();
      }
      toggleBtn.classList.add("is-playing");
      toggleBtn.setAttribute("aria-pressed", "true");
      labelEl.textContent = "暫停捲動";
      rafId = requestAnimationFrame(tick);
    }

    toggleBtn.addEventListener("click", () => {
      if (isPlaying) {
        stopAutoScroll();
      } else {
        startAutoScroll();
      }
    });

    // 使用者手動介入滾動時自動暫停（不搶控制權）
    window.addEventListener("wheel", stopAutoScroll, { passive: true });
    window.addEventListener("touchstart", stopAutoScroll, { passive: true });
    window.addEventListener("keydown", (e) => {
      if (["ArrowDown", "ArrowUp", "PageDown", "PageUp", "Space"].includes(e.code)) {
        stopAutoScroll();
      }
    });
  }

  // ==================== 啟動初始化 ====================
  document.addEventListener("DOMContentLoaded", () => {
    renderStoryPage();
    renderCharactersPage();
    renderWorksPage();
    initNavigation();
    initScrollytelling();
    initAutoScroll();
  });
})();
