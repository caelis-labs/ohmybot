import { detectDownloadPlatform } from "./download-platform.mjs";

type TrackProps = Record<string, string | number | boolean | undefined>;

const track = (name: string, props: TrackProps = {}) => {
  document.dispatchEvent(
    new CustomEvent("caelis:track", { detail: { name, ...props } }),
  );
  const w = window as unknown as {
    plausible?: (event: string, options?: { props?: TrackProps }) => void;
    umami?: { track: (event: string, data?: TrackProps) => void };
  };
  try {
    w.plausible?.(name, { props });
    w.umami?.track(name, props);
  } catch {
    // Analytics is optional; never block the page.
  }
};

const platform = detectDownloadPlatform(navigator);
document.documentElement.dataset.platform = platform;

const downloadCtas = document.querySelectorAll<HTMLAnchorElement>(
  "[data-download-cta]",
);
// Older links from the main documentation use the former download section.
if (location.hash === "#download" && downloadCtas.length) {
  location.replace(downloadCtas[0].href);
}
for (const cta of downloadCtas) {
  const key =
    platform === "mac"
      ? "Mac"
      : platform === "windows"
        ? "Windows"
        : platform === "linux"
          ? "Linux"
          : "Other";
  cta.href = cta.dataset[`href${key}`] || cta.href;
  const label = cta.querySelector<HTMLElement>("[data-download-label]");
  if (label)
    label.textContent = cta.dataset[`label${key}`] || label.textContent;
  cta.dataset.platform = platform;
  cta.addEventListener("click", () => track("download_cta", { platform }));
}

document
  .querySelectorAll<HTMLAnchorElement>("[data-download-click]")
  .forEach((link) => {
    link.addEventListener("click", () =>
      track("download_click", {
        platform: link.dataset.downloadClick || "unknown",
      }),
    );
  });

const navToggle =
  document.querySelector<HTMLButtonElement>("[data-nav-toggle]");
const navPanel = document.querySelector<HTMLElement>("[data-nav-panel]");
const setNav = (open: boolean) => {
  if (!navToggle || !navPanel) return;
  navPanel.hidden = !open;
  navToggle.setAttribute("aria-expanded", String(open));
  navToggle.setAttribute(
    "aria-label",
    open
      ? navToggle.dataset.labelClose || "Close menu"
      : navToggle.dataset.labelMenu || "Menu",
  );
};
navToggle?.addEventListener("click", (event) => {
  event.stopPropagation();
  setNav(Boolean(navPanel?.hidden ?? true));
});
navPanel
  ?.querySelectorAll("a")
  .forEach((link) => link.addEventListener("click", () => setNav(false)));
document.addEventListener("click", (event) => {
  if (!navPanel || navPanel.hidden) return;
  const target = event.target as Node;
  if (!navPanel.contains(target) && !navToggle?.contains(target)) setNav(false);
});
document.addEventListener("keydown", (event) => {
  if (event.key !== "Escape" || !navPanel || navPanel.hidden) return;
  setNav(false);
  navToggle?.focus();
});
window.matchMedia("(min-width: 981px)").addEventListener("change", (event) => {
  if (event.matches) setNav(false);
});

document
  .querySelector<HTMLButtonElement>("[data-theme-toggle]")
  ?.addEventListener("click", () => {
    const theme =
      document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem("starlight-theme", theme);
      localStorage.setItem("caelis_theme", theme);
    } catch {
      // Optional persistence.
    }
    track("theme_toggle", { theme });
  });

document
  .querySelectorAll<HTMLButtonElement>("[data-copy-install]")
  .forEach((button) => {
    button.addEventListener("click", async () => {
      const command = button.dataset.command || "";
      const status = document.querySelector<HTMLElement>("[data-copy-status]");
      try {
        await navigator.clipboard.writeText(command);
        if (status) status.textContent = button.dataset.copied || "";
        track("linux_copy", { command: "install.sh" });
        window.setTimeout(() => {
          if (status) status.textContent = "";
        }, 2200);
      } catch {
        // The command remains selectable if clipboard access is unavailable.
      }
    });
  });

const thresholds = [25, 50, 75, 100];
const reached = new Set<number>();
const onScroll = () => {
  const max = document.documentElement.scrollHeight - window.innerHeight;
  if (max <= 0) return;
  const depth = Math.min(
    100,
    Math.round(
      ((window.scrollY + window.innerHeight) /
        document.documentElement.scrollHeight) *
        100,
    ),
  );
  for (const threshold of thresholds) {
    if (depth >= threshold && !reached.has(threshold)) {
      reached.add(threshold);
      track("scroll_depth", { percent: threshold });
    }
  }
  if (reached.size === thresholds.length)
    window.removeEventListener("scroll", onScroll);
};
window.addEventListener("scroll", onScroll, { passive: true });
onScroll();

// Native, passive motion: no animation dependency, no scroll capture.
const reveals = document.querySelectorAll<HTMLElement>(".reveal");
if ("IntersectionObserver" in window) {
  const revealObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-visible");
        revealObserver.unobserve(entry.target);
      });
    },
    { threshold: 0.08 },
  );
  reveals.forEach((element) => revealObserver.observe(element));
  document.documentElement.classList.add("motion-ready");
}

const header = document.querySelector('[data-site-header]');
if (header) {
  const syncHeader = () => header.classList.toggle('solid', window.scrollY > 12);
  window.addEventListener('scroll', syncHeader, {passive:true});
  syncHeader();
}
