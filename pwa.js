(() => {
  const status = document.createElement("div");
  status.id = "lova-connectivity-status";
  status.setAttribute("role", "status");
  status.setAttribute("aria-live", "polite");
  status.style.cssText = "position:fixed;z-index:1000;inset:auto 12px 12px 12px;max-width:520px;margin:auto;padding:10px 14px;border:1px solid #d9dfc8;border-radius:10px;background:#f7f6ef;color:#465333;font:12px/1.7 system-ui,sans-serif;box-shadow:0 6px 24px #00000012;display:none;text-align:center";
  document.body.append(status);

  const update = () => {
    const offline = !navigator.onLine;
    status.textContent = offline
      ? "أنت غير متصل حالياً. يمكنك متابعة المشاريع المحفوظة على هذا الجهاز؛ المزامنة السحابية متوقفة حتى عودة الاتصال."
      : "الحفظ المحلي على هذا الجهاز متاح دائماً. اتصال المزامنة السحابية يُفحص عند طلبه.";
    status.style.display = offline ? "block" : "none";
  };
  window.addEventListener("online", update);
  window.addEventListener("offline", update);
  update();

  if ("serviceWorker" in navigator && location.protocol === "https:") {
    let refreshingAfterUpdate = false;
    navigator.serviceWorker.addEventListener("controllerchange", () => {
      if (refreshingAfterUpdate) return;
      refreshingAfterUpdate = true;
      window.location.reload();
    });

    window.addEventListener("load", async () => {
      try {
        const registration = await navigator.serviceWorker.register("./sw.js", { updateViaCache: "none" });
        await registration.update();
      } catch (error) {
        console.warn("LOVA offline cache could not be updated:", error);
      }
    }, { once: true });
  }
})();
