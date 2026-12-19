(() => {
  const status = document.createElement("div");
  status.id = "lova-connectivity-status";
  status.setAttribute("role", "status");
  status.setAttribute("aria-live", "polite");
  status.style.cssText = "position:fixed;z-index:1000;inset:auto 12px 12px 12px;max-width:520px;margin:auto;padding:10px 14px;border:1px solid #d9dfc8;border-radius:10px;background:#f7f6ef;color:#465333;font:12px/1.7 system-ui,sans-serif;box-shadow:0 6px 24px #00000012;display:none;text-align:center";
  document.body.append(status);

  const update = () => {
    const online = navigator.onLine;
    status.textContent = online
      ? "متصل بالإنترنت — تتطلب LOVA اتصالاً نشطاً للوصول إلى المشاريع والخدمات السحابية."
      : "انقطع الاتصال بالإنترنت. توقفت وظائف LOVA حتى عودة الاتصال؛ لا يوجد وضع عمل دون اتصال.";
    status.style.display = "block";
    status.style.borderColor = online ? "#d9dfc8" : "#c77b55";
  };
  window.addEventListener("online", update);
  window.addEventListener("offline", update);
  update();

  // LOVA is an online-only platform. Remove legacy offline workers and their
  // static caches; this does not touch IndexedDB project records or user files.
  if ("serviceWorker" in navigator) {
    window.addEventListener("load", async () => {
      try {
        const registrations = await navigator.serviceWorker.getRegistrations();
        await Promise.all(registrations.map(registration => registration.unregister()));
        if ("caches" in window) {
          const keys = await caches.keys();
          await Promise.all(keys.filter(key => key.startsWith("lova-")).map(key => caches.delete(key)));
        }
      } catch (error) {
        console.warn("LOVA legacy offline cache cleanup could not complete:", error);
      }
    }, { once: true });
  }
})();
