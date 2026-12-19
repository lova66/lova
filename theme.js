(() => {
  const KEY = "lova-theme";
  const root = document.documentElement;
  let stored = null;
  try { stored = localStorage.getItem(KEY); } catch {}
  const systemDark = !!(window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches);
  let theme = stored === "light" || stored === "dark" ? stored : (systemDark ? "dark" : "light");
  const apply = () => {
    root.dataset.lovaTheme = theme;
    try { localStorage.setItem(KEY, theme); } catch {}
    document.querySelectorAll(".lv-theme-toggle").forEach(button => {
      button.setAttribute("aria-pressed", String(theme === "dark"));
      button.setAttribute("aria-label", theme === "dark" ? "التبديل إلى الوضع النهاري" : "التبديل إلى الوضع الليلي");
      button.innerHTML = '<span class="theme-glyph" aria-hidden="true">' + (theme === "dark" ? "☼" : "◐") + '</span><span class="theme-label">' + (theme === "dark" ? "نهاري" : "ليلي") + '</span>';
    });
  };
  apply();
  const addControl = () => {
    if (document.querySelector(".lv-theme-toggle")) return;
    const host = document.querySelector(".lv-site .lv-actions, .app-editor-top .top-actions, .owner-header-actions, .create-header-actions, .site-header > div");
    if (!host) return;
    const button = document.createElement("button");
    button.type = "button";
    button.className = "lv-theme-toggle";
    button.addEventListener("click", () => { theme = theme === "dark" ? "light" : "dark"; apply(); });
    host.prepend(button);
    apply();
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", addControl, { once: true });
  else addControl();
})();