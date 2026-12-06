// Glue for the Android and iOS apps (Capacitor). In a normal browser this file does nothing.
(function () {
  const cap = window.Capacitor;
  if (!cap || !cap.isNativePlatform || !cap.isNativePlatform()) return;

  const plugin = name => (cap.Plugins && cap.Plugins[name]) || (cap.registerPlugin && cap.registerPlugin(name));
  const App = plugin("App");
  const Share = plugin("Share");
  const Haptics = plugin("Haptics");
  const KeepAwake = plugin("KeepAwake");
  const SplashScreen = plugin("SplashScreen");

  document.documentElement.classList.add("native", `native-${cap.getPlatform()}`);

  const define = (obj, key, value) => {
    try { Object.defineProperty(obj, key, { value, configurable: true, writable: true }); } catch (_) {}
  };

  // Native share sheet: Android's WebView has no Web Share API.
  define(navigator, "share", data => Share.share({ title: data.title, text: data.text, url: data.url, dialogTitle: "Share recipe" }));

  // Keep the screen on in Cook Mode.
  define(navigator, "wakeLock", {
    request: async () => {
      await KeepAwake.keepAwake();
      return { release: () => KeepAwake.allowSleep() };
    },
  });

  // Timer alarm: real device vibration on both platforms.
  define(navigator, "vibrate", pattern => {
    const steps = Array.isArray(pattern) ? pattern : [pattern];
    let delay = 0;
    steps.forEach((ms, i) => {
      if (i % 2 === 0) setTimeout(() => Haptics.vibrate({ duration: ms }).catch(() => {}), delay);
      delay += ms;
    });
    return true;
  });

  // Links to YouTube and recipe sources open in the phone's browser, not inside the app.
  document.addEventListener("click", e => {
    const a = e.target.closest && e.target.closest('a[href^="http"]');
    if (!a) return;
    e.preventDefault();
    window.location.href = a.href;
  }, true);

  // Android back button: close an open sheet, step back inside the app, or leave from Home.
  App.addListener("backButton", () => {
    const dialog = document.querySelector("dialog[open]");
    if (dialog) { dialog.close(); return; }
    const route = decodeURIComponent(location.hash.slice(1)) || "home";
    if (route === "home" || document.querySelector(".splash:not([hidden])")) { App.minimizeApp(); return; }
    const back = document.querySelector("section:not([hidden]) [data-back], section:not([hidden]) #cook-close");
    if (back) back.click(); else location.hash = "home";
  });

  window.addEventListener("load", () => setTimeout(() => SplashScreen.hide().catch(() => {}), 150));
})();
