const header = document.querySelector("[data-header]");
const menuToggle = document.querySelector("[data-menu-toggle]");
const menu = document.querySelector("[data-menu]");
const navLinks = [...document.querySelectorAll(".site-nav a"), ...document.querySelectorAll(".header-cta")];
const revealNodes = document.querySelectorAll(".reveal");
const statementText = document.querySelector(".statement__text");
const paintSection = document.querySelector("[data-paint-section]");
const paintLines = statementText ? [...statementText.querySelectorAll("[data-paint-line]")] : [];
const video = document.querySelector("[data-video]");
const videoToggles = document.querySelectorAll("[data-video-toggle]");
const videoSoundToggle = document.querySelector("[data-video-sound]");
const filmFrame = document.querySelector(".film-frame");
const sectorNodes = document.querySelectorAll(".vector-sector");
const sections = document.querySelectorAll("main .section");
const scrollVector = document.querySelector("[data-scroll-vector]");
const darkHeaderSections = [...document.querySelectorAll('[data-header-contrast="dark"]')];
const portfolioSection = document.querySelector("[data-portfolio]");
const portfolioBrowser = document.querySelector("[data-portfolio-browser]");
const portfolioEmpty = document.querySelector("[data-portfolio-empty]");
const portfolioRows = [...document.querySelectorAll("[data-portfolio-row]")];
const portfolioTriggers = [...document.querySelectorAll("[data-portfolio-trigger]")];
const portfolioPanels = [...document.querySelectorAll("[data-portfolio-panel]")];
const portfolioData = window.PORTFOLIO_DATA || null;
const portfolioBreakpoint = window.matchMedia("(max-width: 860px)");
const portfolioHoverMode = window.matchMedia("(hover: hover) and (pointer: fine)");
const teamSection = document.querySelector("[data-team]");
const teamGroupRoots = [...document.querySelectorAll("[data-team-group]")];
const teamData = window.TEAM_DATA?.groups || [];

let contrastHeaderInner = null;
let contrastHeaderMenu = null;
let contrastHeaderToggle = null;
let headerOverlapTimeout = null;
let pendingHeaderOverlapState = null;
let portfolioStateTimeout = null;
let activeTeamCardId = "";

const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
const getHeaderStateDelay = () => (mediaQuery.matches ? 0 : 90);

if ("scrollRestoration" in history) {
  history.scrollRestoration = "manual";
}

const updatePaintText = () => {
  if (!statementText || !paintSection || !paintLines.length) return;

  if (mediaQuery.matches) {
    statementText.style.setProperty("--paint-progress", "1");
    paintLines.forEach((line) => {
      line.style.setProperty("--fill-percent", "100%");
      line.style.setProperty("--line-progress", "1");
    });
    return;
  }

  const rect = paintSection.getBoundingClientRect();
  const viewportHeight = window.innerHeight;
  const start = viewportHeight * 0.56;
  const end = viewportHeight * 0.12;
  const travel = Math.max(rect.height - (start - end), 1);
  const progress = Math.min(Math.max((start - rect.top) / travel, 0), 1);

  statementText.style.setProperty("--paint-progress", progress.toFixed(4));

  paintLines.forEach((line, index) => {
    const lineProgress = Math.min(Math.max((progress - index * 0.26) / 0.58, 0), 1);
    line.style.setProperty("--fill-percent", `${(lineProgress * 100).toFixed(2)}%`);
    line.style.setProperty("--line-progress", lineProgress.toFixed(4));
  });
};

const initHeaderContrastLayer = () => {
  if (!header) return;

  const baseHeaderInner = header.querySelector(".site-header__inner");
  if (!baseHeaderInner) return;

  const clone = baseHeaderInner.cloneNode(true);
  clone.classList.add("site-header__inner--contrast");
  clone.setAttribute("aria-hidden", "true");

  clone.querySelectorAll("[id]").forEach((node) => node.removeAttribute("id"));

  const clonedMenu = clone.querySelector(".site-nav-wrap");
  const clonedToggle = clone.querySelector(".menu-toggle");

  clonedMenu?.removeAttribute("data-menu");
  clonedMenu?.classList.remove("is-open");

  if (clonedToggle) {
    clonedToggle.removeAttribute("data-menu-toggle");
    clonedToggle.removeAttribute("aria-controls");
    clonedToggle.setAttribute("aria-expanded", "false");
  }

  clone.querySelectorAll("a, button").forEach((node) => {
    node.setAttribute("tabindex", "-1");
    node.setAttribute("aria-hidden", "true");
  });

  header.append(clone);
  contrastHeaderInner = clone;
  contrastHeaderMenu = clonedMenu;
  contrastHeaderToggle = clonedToggle;
};

const getActivePortfolioKey = () =>
  portfolioRows.find((row) => row.classList.contains("is-active"))?.dataset.portfolioKey || "";

const createPortfolioCard = (company) => {
  const card = document.createElement("article");
  card.className = "portfolio-card portfolio-card--logo";
  card.setAttribute("role", "group");
  card.setAttribute("aria-label", company.name);
  if (company.pending) {
    card.classList.add("portfolio-card--pending");
  }

  const accent = document.createElement("span");
  accent.className = "portfolio-card__accent";

  const logoWrap = document.createElement("div");
  logoWrap.className = "portfolio-card__logo-wrap";

  if (company.asset) {
    const logo = document.createElement("img");
    logo.className = "portfolio-card__logo";
    logo.src = company.asset;
    logo.alt = company.alt || `${company.name} logo`;
    logo.loading = "lazy";
    logo.decoding = "async";
    logoWrap.append(logo);
  } else {
    const fallback = document.createElement("span");
    fallback.className = "portfolio-card__fallback";
    fallback.textContent = company.name;
    logoWrap.append(fallback);
  }

  const meta = document.createElement("div");
  meta.className = "portfolio-card__meta portfolio-card__meta--brand";

  const name = document.createElement("p");
  name.className = "portfolio-card__name";
  name.textContent = company.name;

  if (company.pending) {
    const status = document.createElement("p");
    status.className = "portfolio-card__status";
    status.textContent = "Asset pending";
    meta.append(name, status);
  } else {
    meta.append(name);
  }
  card.append(accent, logoWrap, meta);

  return card;
};

const renderPortfolioPanels = () => {
  if (!portfolioData || !portfolioPanels.length) return;

  portfolioPanels.forEach((panel) => {
    const key = panel.dataset.portfolioKey || "";
    const panelData = portfolioData[key];
    const cardsRoot = panel.querySelector("[data-portfolio-cards]");
    const note = panel.querySelector("[data-portfolio-note]");

    if (panelData?.note && note) {
      note.textContent = panelData.note;
    }

    if (panelData?.label) {
      cardsRoot?.setAttribute("aria-label", `${panelData.label} portfolio companies`);
    }

    if (!cardsRoot) return;

    cardsRoot.replaceChildren();
    cardsRoot.dataset.count = String((panelData?.companies || []).length);

    (panelData?.companies || []).forEach((company) => {
      cardsRoot.append(createPortfolioCard(company));
    });
  });
};

const getTeamGroup = (key) => teamData.find((group) => group.key === key) || null;

const createTeamCard = (member, group) => {
  const card = document.createElement("article");
  card.className = "team-card";
  card.dataset.teamCard = member.id;

  const trigger = document.createElement("button");
  trigger.className = "team-card__trigger";
  trigger.type = "button";
  trigger.dataset.teamTrigger = member.id;
  trigger.setAttribute("aria-expanded", "false");
  trigger.setAttribute("aria-controls", `team-panel-${member.id}`);

  const visual = document.createElement("span");
  visual.className = "team-card__visual";

  const portrait = document.createElement("span");
  portrait.className = "team-card__portrait";

  const image = document.createElement("img");
  image.src = member.image;
  image.alt = member.name;
  image.loading = "lazy";
  image.decoding = "async";

  portrait.append(image);
  visual.append(portrait);

  const name = document.createElement("span");
  name.className = "team-card__name";
  name.textContent = member.name;

  const cta = document.createElement("span");
  cta.className = "team-card__cta";
  cta.textContent = "Profile";

  trigger.append(visual, name, cta);

  const panel = document.createElement("div");
  panel.className = "team-card__panel";
  panel.id = `team-panel-${member.id}`;
  panel.dataset.teamPanel = member.id;
  panel.setAttribute("aria-hidden", "true");
  panel.inert = true;

  const panelInner = document.createElement("div");
  panelInner.className = "team-card__panel-inner";

  const detail = document.createElement("div");
  detail.className = "team-card__detail";

  const eyebrow = document.createElement("p");
  eyebrow.className = "team-card__eyebrow";
  eyebrow.textContent = group.roleLabel;

  const detailName = document.createElement("h4");
  detailName.className = "team-card__detail-name";
  detailName.textContent = member.name;

  detail.append(eyebrow, detailName);

  if (member.title) {
    const title = document.createElement("p");
    title.className = "team-card__title";
    title.textContent = member.title;
    detail.append(title);
  }

  if (member.summary) {
    const summary = document.createElement("p");
    summary.className = "team-card__summary";
    summary.textContent = member.summary;
    detail.append(summary);
  }

  if (member.profileUrl) {
    const links = document.createElement("div");
    links.className = "team-card__links";

    const profileLink = document.createElement("a");
    profileLink.className = "team-card__link";
    profileLink.href = member.profileUrl;
    profileLink.target = "_blank";
    profileLink.rel = "noreferrer";
    profileLink.textContent = "Official profile";

    links.append(profileLink);
    detail.append(links);
  }

  panelInner.append(detail);
  panel.append(panelInner);
  card.append(trigger, panel);

  return card;
};

const renderTeamSection = () => {
  if (!teamGroupRoots.length || !teamData.length) return;

  teamGroupRoots.forEach((groupRoot) => {
    const key = groupRoot.dataset.teamGroup || "";
    const group = getTeamGroup(key);
    const grid = groupRoot.querySelector("[data-team-grid]");

    if (!group || !grid) return;

    grid.replaceChildren();
    group.members.forEach((member) => grid.append(createTeamCard(member, group)));
  });
};

const getTeamCardElements = (cardId) => {
  if (!cardId) return {};

  const card = teamSection?.querySelector(`[data-team-card="${cardId}"]`);
  return {
    card,
    trigger: card?.querySelector(`[data-team-trigger="${cardId}"]`),
    panel: card?.querySelector(`[data-team-panel="${cardId}"]`),
  };
};

const setTeamCardState = (cardId, isOpen) => {
  const { card, trigger, panel } = getTeamCardElements(cardId);
  if (!card || !trigger || !panel) return;

  card.classList.toggle("is-open", isOpen);
  trigger.setAttribute("aria-expanded", String(isOpen));
  panel.setAttribute("aria-hidden", String(!isOpen));
  panel.inert = !isOpen;
};

const setActiveTeamCard = (nextCardId = "") => {
  if (activeTeamCardId && activeTeamCardId !== nextCardId) {
    setTeamCardState(activeTeamCardId, false);
  }

  if (!nextCardId) {
    activeTeamCardId = "";
    return;
  }

  const nextStateIsOpen = activeTeamCardId !== nextCardId;
  setTeamCardState(nextCardId, nextStateIsOpen);
  activeTeamCardId = nextStateIsOpen ? nextCardId : "";
};

const setPortfolioState = (nextKey = "") => {
  if (!portfolioRows.length) return;

  const normalizedKey = portfolioRows.some((row) => row.dataset.portfolioKey === nextKey) ? nextKey : "";

  portfolioRows.forEach((row) => {
    const isActive = row.dataset.portfolioKey === normalizedKey;
    const trigger = row.querySelector("[data-portfolio-trigger]");

    row.classList.toggle("is-active", isActive);
    trigger?.setAttribute("aria-expanded", String(isActive));
  });

  portfolioPanels.forEach((panel) => {
    const isActive = panel.dataset.portfolioKey === normalizedKey;
    panel.classList.toggle("is-active", isActive);
    panel.setAttribute("aria-hidden", String(!isActive));
  });

  if (portfolioSection) {
    portfolioSection.dataset.activeCategory = normalizedKey;
    portfolioSection.classList.toggle("has-active-portfolio", Boolean(normalizedKey));
  }

  portfolioEmpty?.setAttribute("aria-hidden", String(Boolean(normalizedKey)));
};

const clearPortfolioStateTimeout = () => {
  if (portfolioStateTimeout === null) return;
  window.clearTimeout(portfolioStateTimeout);
  portfolioStateTimeout = null;
};

const schedulePortfolioState = (nextKey = "", delay = 0) => {
  clearPortfolioStateTimeout();

  if (!delay) {
    setPortfolioState(nextKey);
    return;
  }

  portfolioStateTimeout = window.setTimeout(() => {
    setPortfolioState(nextKey);
    portfolioStateTimeout = null;
  }, delay);
};

const isPortfolioHoverMode = () => portfolioHoverMode.matches && !portfolioBreakpoint.matches;
const getPortfolioEnterDelay = () => (mediaQuery.matches ? 0 : 85);
const getPortfolioLeaveDelay = () => (mediaQuery.matches ? 0 : 170);

const syncPortfolioMode = () => {
  if (!portfolioRows.length) return;
  setPortfolioState(getActivePortfolioKey());
};

const updateHeaderOverlap = () => {
  if (!header || !darkHeaderSections.length) return;

  const headerRect = header.getBoundingClientRect();
  let overlapStart = Number.POSITIVE_INFINITY;
  let overlapEnd = Number.NEGATIVE_INFINITY;

  darkHeaderSections.forEach((section) => {
    const rect = section.getBoundingClientRect();
    const start = Math.max(rect.top, headerRect.top);
    const end = Math.min(rect.bottom, headerRect.bottom);

    if (end <= start) return;

    overlapStart = Math.min(overlapStart, start - headerRect.top);
    overlapEnd = Math.max(overlapEnd, end - headerRect.top);
  });

  const hasDarkOverlap = Number.isFinite(overlapStart) && Number.isFinite(overlapEnd) && overlapEnd - overlapStart > 1;
  const currentState = header.classList.contains("has-dark-overlap");

  if (hasDarkOverlap) {
    header.style.setProperty("--header-overlap-start", "0px");
    header.style.setProperty("--header-overlap-end", `${headerRect.height.toFixed(2)}px`);
  }

  if (headerOverlapTimeout === null && pendingHeaderOverlapState === null && currentState === hasDarkOverlap) {
    if (!hasDarkOverlap) {
      header.style.removeProperty("--header-overlap-start");
      header.style.removeProperty("--header-overlap-end");
    }
    return;
  }

  if (pendingHeaderOverlapState === hasDarkOverlap) return;

  window.clearTimeout(headerOverlapTimeout);
  pendingHeaderOverlapState = hasDarkOverlap;

  const applyState = () => {
    header.classList.toggle("has-dark-overlap", hasDarkOverlap);
    if (!hasDarkOverlap) {
      header.style.removeProperty("--header-overlap-start");
      header.style.removeProperty("--header-overlap-end");
    }
    pendingHeaderOverlapState = null;
    headerOverlapTimeout = null;
  };

  if (currentState === hasDarkOverlap) {
    applyState();
    return;
  }

  headerOverlapTimeout = window.setTimeout(applyState, getHeaderStateDelay());
};

const updateScrollState = () => {
  const scrollTop = window.scrollY;
  header?.classList.toggle("is-scrolled", scrollTop > 24);

  if (scrollVector && !mediaQuery.matches) {
    const maxScroll = Math.max(document.documentElement.scrollHeight - window.innerHeight, 1);
    const progress = Math.min(Math.max(scrollTop / maxScroll, 0), 1);
    scrollVector.style.setProperty("--vector-progress", progress.toFixed(4));
  }

  updatePaintText();
  updateHeaderOverlap();
};

let isTickingScroll = false;
const handleScroll = () => {
  if (isTickingScroll) return;
  isTickingScroll = true;
  window.requestAnimationFrame(() => {
    updateScrollState();
    isTickingScroll = false;
  });
};

window.addEventListener("scroll", handleScroll, { passive: true });

window.addEventListener("load", () => {
  window.scrollTo({ top: 0, left: 0, behavior: "auto" });
  updateScrollState();
});
window.addEventListener("resize", () => {
  updateScrollState();
});

initHeaderContrastLayer();
renderPortfolioPanels();
renderTeamSection();
setPortfolioState("");

if (menuToggle && menu) {
  const setMenuState = (isOpen) => {
    menuToggle.setAttribute("aria-expanded", String(isOpen));
    menu.classList.toggle("is-open", isOpen);
    if (contrastHeaderToggle) {
      contrastHeaderToggle.setAttribute("aria-expanded", String(isOpen));
    }
    contrastHeaderMenu?.classList.toggle("is-open", isOpen);
  };

  menuToggle.addEventListener("click", () => {
    const isOpen = menuToggle.getAttribute("aria-expanded") === "true";
    setMenuState(!isOpen);
  });

  navLinks.forEach((link) => {
    link.addEventListener("click", () => setMenuState(false));
  });

  window.addEventListener("resize", () => {
    if (window.innerWidth > 860) {
      setMenuState(false);
    }
  });
}

if (portfolioTriggers.length) {
  portfolioTriggers.forEach((trigger, index) => {
    const row = trigger.closest("[data-portfolio-row]");
    const key = row?.dataset.portfolioKey || "";

    trigger.addEventListener("mouseenter", () => {
      if (!isPortfolioHoverMode() || !key) return;
      schedulePortfolioState(key, getPortfolioEnterDelay());
    });

    trigger.addEventListener("focus", () => {
      if (!key) return;
      clearPortfolioStateTimeout();
      setPortfolioState(key);
    });

    trigger.addEventListener("click", () => {
      if (!key) return;
      clearPortfolioStateTimeout();
      setPortfolioState(key);
    });

    trigger.addEventListener("keydown", (event) => {
      if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) return;

      event.preventDefault();

      let nextIndex = index;

      if (event.key === "ArrowDown") nextIndex = Math.min(index + 1, portfolioTriggers.length - 1);
      if (event.key === "ArrowUp") nextIndex = Math.max(index - 1, 0);
      if (event.key === "Home") nextIndex = 0;
      if (event.key === "End") nextIndex = portfolioTriggers.length - 1;

      const nextTrigger = portfolioTriggers[nextIndex];
      nextTrigger?.focus();

      const nextKey = nextTrigger?.closest("[data-portfolio-row]")?.dataset.portfolioKey || "";
      if (nextKey) setPortfolioState(nextKey);
    });
  });

  portfolioBrowser?.addEventListener("mouseenter", () => {
    clearPortfolioStateTimeout();
  });

  portfolioBrowser?.addEventListener("mouseleave", () => {
    if (!isPortfolioHoverMode()) return;
    schedulePortfolioState("", getPortfolioLeaveDelay());
  });

  portfolioSection?.addEventListener("focusout", () => {
    if (!isPortfolioHoverMode()) return;

    window.requestAnimationFrame(() => {
      if (!portfolioSection.contains(document.activeElement)) {
        schedulePortfolioState("", getPortfolioLeaveDelay());
      }
    });
  });

  if (typeof portfolioBreakpoint.addEventListener === "function") {
    portfolioBreakpoint.addEventListener("change", () => syncPortfolioMode());
  } else if (typeof portfolioBreakpoint.addListener === "function") {
    portfolioBreakpoint.addListener(() => syncPortfolioMode());
  }

  if (typeof portfolioHoverMode.addEventListener === "function") {
    portfolioHoverMode.addEventListener("change", () => syncPortfolioMode());
  } else if (typeof portfolioHoverMode.addListener === "function") {
    portfolioHoverMode.addListener(() => syncPortfolioMode());
  }
}

if (teamSection && teamData.length) {
  teamSection.addEventListener("click", (event) => {
    const trigger = event.target.closest("[data-team-trigger]");
    if (!trigger) return;

    const cardId = trigger.dataset.teamTrigger || "";
    if (!cardId) return;

    setActiveTeamCard(cardId);
  });

  teamSection.addEventListener("keydown", (event) => {
    if (event.key !== "Escape" || !activeTeamCardId) return;

    const { trigger } = getTeamCardElements(activeTeamCardId);
    setActiveTeamCard("");
    trigger?.focus();
  });

  document.addEventListener("click", (event) => {
    if (!activeTeamCardId) return;
    if (teamSection.contains(event.target)) return;
    setActiveTeamCard("");
  });
}

if (revealNodes.length && !mediaQuery.matches) {
  const revealObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-visible");
        if (entry.target === statementText) {
          statementText.classList.add("is-visible");
        }
        revealObserver.unobserve(entry.target);
      });
    },
    {
      threshold: 0.18,
      rootMargin: "0px 0px -8% 0px",
    },
  );

  revealNodes.forEach((node) => revealObserver.observe(node));
} else {
  revealNodes.forEach((node) => node.classList.add("is-visible"));
  statementText?.classList.add("is-visible");
}

if (sectorNodes.length && !mediaQuery.matches) {
  const sectorObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-visible");
        sectorObserver.unobserve(entry.target);
      });
    },
    {
      threshold: 0.2,
      rootMargin: "0px 0px -10% 0px",
    },
  );

  sectorNodes.forEach((node) => sectorObserver.observe(node));
} else {
  sectorNodes.forEach((node) => node.classList.add("is-visible"));
}

if (sections.length) {
  const sectionObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        entry.target.classList.toggle("is-current", entry.isIntersecting);
        if (entry.isIntersecting && scrollVector) {
          scrollVector.dataset.section = entry.target.id || "section";
        }
      });
    },
    {
      threshold: 0.34,
      rootMargin: "-16% 0px -30% 0px",
    },
  );

  sections.forEach((section) => sectionObserver.observe(section));
}

if (video && filmFrame) {
  const syncVideoUI = () => {
    const isPlaying = !video.paused;
    const isMuted = video.muted;
    filmFrame.classList.toggle("is-playing", isPlaying);
    filmFrame.classList.toggle("is-muted", isMuted);
    videoToggles.forEach((toggle) => {
      toggle.setAttribute("aria-pressed", String(isPlaying));
      if (toggle.classList.contains("film-frame__toggle")) {
        toggle.textContent = isPlaying ? "Pause Film" : "Play Film";
      }
      if (toggle.classList.contains("film-frame__play")) {
        toggle.setAttribute("aria-label", isPlaying ? "Pause film" : "Play film");
      }
    });
    if (videoSoundToggle) {
      videoSoundToggle.setAttribute("aria-pressed", String(!isMuted));
      videoSoundToggle.textContent = isMuted ? "Sound Off" : "Sound On";
    }
  };

  const togglePlayback = async () => {
    try {
      if (video.paused) {
        await video.play();
      } else {
        video.pause();
      }
      syncVideoUI();
    } catch (error) {
      syncVideoUI();
    }
  };

  const toggleSound = async () => {
    try {
      video.muted = !video.muted;
      if (!video.paused) {
        await video.play();
      }
    } catch (error) {
      video.muted = true;
    } finally {
      syncVideoUI();
    }
  };

  videoToggles.forEach((toggle) => toggle.addEventListener("click", togglePlayback));
  videoSoundToggle?.addEventListener("click", toggleSound);
  video.addEventListener("play", syncVideoUI);
  video.addEventListener("pause", syncVideoUI);
  video.addEventListener("volumechange", syncVideoUI);
  syncVideoUI();

  if (!mediaQuery.matches) {
    const videoObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            video.play().catch(() => undefined);
          } else {
            video.pause();
          }
          syncVideoUI();
        });
      },
      {
        threshold: 0.45,
      },
    );

    videoObserver.observe(video);
  }
}
