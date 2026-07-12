import { about } from "./about.js";
import { projects } from "./projects.js";

const root = document.documentElement;
const menuButton = document.querySelector(".menu-toggle");
const mobileMenu = document.querySelector(".mobile-menu");
const heroVideo = document.querySelector(".hero-video");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const projectsList = document.querySelector("[data-projects-list]");
const aboutTitle = document.querySelector("[data-about-title]");
const aboutKicker = document.querySelector("[data-about-kicker]");
const aboutImage = document.querySelector("[data-about-image]");
const aboutParagraphs = document.querySelector("[data-about-paragraphs]");
const aboutStats = document.querySelector("[data-about-stats]");
const aboutTelegram = document.querySelector("[data-about-telegram]");
const footerCopy = document.querySelector("[data-footer-copy]");

function getProjectSlides(project) {
  const gallery = Array.isArray(project.gallery) ? project.gallery : [];
  const slides = [
    {
      src: project.cover,
      alt: project.alt,
    },
    ...gallery.map((item, index) => {
      if (typeof item === "string") {
        return {
          src: item,
          alt: `${project.title}: фото ${index + 2}`,
        };
      }

      return {
        src: item.src,
        alt: item.alt || `${project.title}: фото ${index + 2}`,
      };
    }),
  ].filter((slide) => slide.src);

  return slides.filter(
    (slide, index, list) => list.findIndex((candidate) => candidate.src === slide.src) === index
  );
}

function renderProjectTitle(project) {
  const lines = Array.isArray(project.titleLines) && project.titleLines.length > 0
    ? project.titleLines
    : [project.title];

  return lines.map((line) => `<span>${line}</span>`).join("");
}

function renderProjectLink(project) {
  if (!project.projectLink) return "";

  const label = project.projectLinkLabel || "Смотреть проект";

  return `
    <a class="project-link" href="${project.projectLink}" target="_blank" rel="noopener noreferrer">
      <span>${label}</span>
      <span aria-hidden="true">→</span>
    </a>
  `;
}

function renderProjects() {
  if (!projectsList) return;

  projectsList.innerHTML = projects
    .map((project, index) => {
      const production = project.isInProduction
        ? '<span class="project-status">В производстве</span>'
        : "";
      const slides = getProjectSlides(project);
      const hasGallery = slides.length > 1;
      const galleryControls = hasGallery
        ? `
          <div class="project-gallery-controls" aria-label="Галерея проекта">
            <button class="project-gallery-arrow" type="button" data-gallery-prev aria-label="Предыдущее фото">←</button>
            <div class="project-gallery-dots" aria-hidden="true">
              ${slides.map((_, slideIndex) => `<span class="${slideIndex === 0 ? "is-active" : ""}"></span>`).join("")}
            </div>
            <button class="project-gallery-arrow" type="button" data-gallery-next aria-label="Следующее фото">→</button>
          </div>
        `
        : "";

      return `
        <article class="project-card reveal-on-scroll" data-slug="${project.slug}" tabindex="0" aria-label="${project.title}">
          <div class="project-media" data-gallery-index="0" data-slide-count="${slides.length}">
            <div class="project-slides">
              ${slides
                .map((slide, slideIndex) => {
                  const loading = index < 2 && slideIndex === 0 ? "eager" : "lazy";
                  const fetchPriority = index < 2 && slideIndex === 0 ? ' fetchpriority="high"' : "";

                  return `
                    <img
                      class="${slideIndex === 0 ? "is-active" : ""}"
                      src="${slide.src}"
                      alt="${slide.alt}"
                      width="1280"
                      height="800"
                      loading="${loading}"
                      decoding="async"${fetchPriority}
                    >
                  `;
                })
                .join("")}
            </div>
            ${production}
            ${galleryControls}
          </div>
          <div class="project-info">
            <span class="project-meta">${project.type} — ${project.year}</span>
            <h3>${renderProjectTitle(project)}</h3>
            <p>${project.role}</p>
            ${renderProjectLink(project)}
          </div>
        </article>
      `;
    })
    .join("");
}

function setProjectSlide(media, nextIndex) {
  const slides = media.querySelectorAll(".project-slides img");
  const dots = media.querySelectorAll(".project-gallery-dots span");
  const total = slides.length;

  if (total < 2) return;

  const normalizedIndex = (nextIndex + total) % total;
  media.dataset.galleryIndex = String(normalizedIndex);

  slides.forEach((slide, index) => {
    slide.classList.toggle("is-active", index === normalizedIndex);
  });

  dots.forEach((dot, index) => {
    dot.classList.toggle("is-active", index === normalizedIndex);
  });
}

function initProjectGalleries() {
  if (!projectsList) return;

  projectsList.addEventListener("click", (event) => {
    const button = event.target.closest("[data-gallery-prev], [data-gallery-next]");
    if (!button) return;

    event.preventDefault();
    event.stopPropagation();

    const media = button.closest(".project-media");
    const currentIndex = Number(media.dataset.galleryIndex || 0);
    const direction = button.matches("[data-gallery-next]") ? 1 : -1;
    setProjectSlide(media, currentIndex + direction);
  });

  projectsList.addEventListener("keydown", (event) => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;

    const card = event.target.closest(".project-card");
    if (!card || event.target.closest("button")) return;

    const media = card.querySelector(".project-media");
    if (!media || Number(media.dataset.slideCount || 0) < 2) return;

    event.preventDefault();
    const currentIndex = Number(media.dataset.galleryIndex || 0);
    setProjectSlide(media, currentIndex + (event.key === "ArrowRight" ? 1 : -1));
  });

  projectsList.querySelectorAll(".project-media").forEach((media) => {
    let startX = 0;

    media.addEventListener("touchstart", (event) => {
      startX = event.touches[0].clientX;
    }, { passive: true });

    media.addEventListener("touchend", (event) => {
      if (Number(media.dataset.slideCount || 0) < 2) return;

      const diff = event.changedTouches[0].clientX - startX;
      if (Math.abs(diff) < 44) return;

      const currentIndex = Number(media.dataset.galleryIndex || 0);
      setProjectSlide(media, currentIndex + (diff < 0 ? 1 : -1));
    }, { passive: true });
  });
}

function initScrollReveal() {
  const targets = document.querySelectorAll(".reveal-on-scroll");

  if (!("IntersectionObserver" in window)) {
    targets.forEach((target) => target.classList.add("is-visible"));
    return;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    },
    { rootMargin: "0px 0px -12% 0px", threshold: 0.18 }
  );

  targets.forEach((target) => observer.observe(target));
}

function renderAbout() {
  if (!aboutTitle || !aboutParagraphs || !aboutStats || !aboutTelegram) return;

  aboutTitle.textContent = about.title;
  aboutKicker.textContent = "Обо мне";

  if (aboutImage) {
    aboutImage.src = about.image;
    aboutImage.alt = about.imageAlt;
  }

  aboutParagraphs.innerHTML = about.paragraphs
    .map((paragraph, index) => `<p class="reveal-on-scroll" style="--delay: ${index * 80}ms">${paragraph}</p>`)
    .join("");

  aboutStats.innerHTML = about.stats
    .map((stat, index) => {
      const value = stat.value === "projects.length" ? projects.length : stat.value;
      return `
        <div class="about-stat reveal-on-scroll" style="--delay: ${index * 90}ms">
          <strong>${value}</strong>
          <span>${stat.label}</span>
        </div>
      `;
    })
    .join("");

  aboutTelegram.href = about.telegramUrl;
  aboutTelegram.textContent = about.telegramLabel;
  aboutTelegram.classList.add("reveal-on-scroll");
}

function renderFooter() {
  if (!footerCopy) return;

  const currentYear = new Date().getFullYear();
  footerCopy.textContent = `© ${currentYear} Полина Давыдова`;
}

function setMenu(open) {
  root.classList.toggle("menu-open", open);
  document.body.style.overflow = open ? "hidden" : "";
  menuButton.setAttribute("aria-expanded", String(open));
  menuButton.setAttribute("aria-label", open ? "Закрыть меню" : "Открыть меню");
  mobileMenu.setAttribute("aria-hidden", String(!open));
}

function syncMotionPreference() {
  if (!heroVideo) return;

  if (reducedMotion.matches) {
    heroVideo.pause();
    heroVideo.removeAttribute("autoplay");
  } else {
    heroVideo.setAttribute("autoplay", "");
    heroVideo.play().catch(() => {});
  }
}

menuButton.addEventListener("click", () => {
  setMenu(!root.classList.contains("menu-open"));
});

mobileMenu.addEventListener("click", (event) => {
  if (event.target.closest("a")) {
    setMenu(false);
    return;
  }

  if (event.target === mobileMenu) {
    setMenu(false);
  }
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    setMenu(false);
  }
});

reducedMotion.addEventListener("change", syncMotionPreference);
renderProjects();
initProjectGalleries();
renderAbout();
renderFooter();
initScrollReveal();
syncMotionPreference();
