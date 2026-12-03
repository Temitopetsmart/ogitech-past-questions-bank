(function () {
  "use strict";

  var deferredPrompt = null;
  var banner = null;
  var installButton = null;
  var closeButton = null;
  var iosHelp = null;
  var DISMISS_KEY = "oga_pwa_install_dismissed_until";

  function isInstalled() {
    return window.matchMedia("(display-mode: standalone)").matches ||
      window.navigator.standalone === true;
  }

  function isIOS() {
    return /iphone|ipad|ipod/i.test(window.navigator.userAgent) ||
      (window.navigator.platform === "MacIntel" && window.navigator.maxTouchPoints > 1);
  }

  function wasDismissed() {
    try {
      return Number(localStorage.getItem(DISMISS_KEY) || 0) > Date.now();
    } catch (e) {
      return false;
    }
  }

  function dismiss() {
    try {
      localStorage.setItem(DISMISS_KEY, String(Date.now() + 7 * 24 * 60 * 60 * 1000));
    } catch (e) {}
    if (banner) banner.hidden = true;
  }

  function createBanner() {
    if (banner) return;

    banner = document.createElement("section");
    banner.className = "pwa-install-banner";
    banner.setAttribute("aria-label", "Install OGITECH Past Questions Bank");
    banner.hidden = true;

    var logo = document.createElement("img");
    logo.src = "assets/images/logo.png";
    logo.alt = "";
    logo.width = 48;
    logo.height = 48;

    var copy = document.createElement("div");
    copy.className = "pwa-install-copy";

    var heading = document.createElement("strong");
    heading.textContent = "Install OGITECH PQB";
    var description = document.createElement("span");
    description.textContent = "Add the app to your phone for quicker access.";
    copy.appendChild(heading);
    copy.appendChild(description);

    var actions = document.createElement("div");
    actions.className = "pwa-install-actions";

    installButton = document.createElement("button");
    installButton.type = "button";
    installButton.className = "btn pwa-install-button";
    installButton.textContent = "Install";

    closeButton = document.createElement("button");
    closeButton.type = "button";
    closeButton.className = "pwa-install-close";
    closeButton.setAttribute("aria-label", "Dismiss install suggestion");
    closeButton.textContent = "×";

    actions.appendChild(installButton);
    actions.appendChild(closeButton);

    iosHelp = document.createElement("p");
    iosHelp.className = "pwa-ios-help";
    iosHelp.textContent = "To install on iPhone: tap Share, then choose “Add to Home Screen”.";

    banner.appendChild(logo);
    banner.appendChild(copy);
    banner.appendChild(actions);
    banner.appendChild(iosHelp);
    document.body.appendChild(banner);

    installButton.addEventListener("click", function () {
      if (!deferredPrompt) return;
      deferredPrompt.prompt();
      deferredPrompt.userChoice.then(function () {
        deferredPrompt = null;
        if (isInstalled()) banner.hidden = true;
      });
    });

    closeButton.addEventListener("click", dismiss);
  }

  function showBanner(mode) {
    if (isInstalled() || wasDismissed()) return;
    createBanner();
    banner.hidden = false;
    installButton.hidden = mode !== "prompt";
    iosHelp.hidden = mode !== "ios";
    if (mode === "ios") {
      installButton.hidden = true;
    }
  }

  window.addEventListener("beforeinstallprompt", function (event) {
    event.preventDefault();
    deferredPrompt = event;
    if (!isInstalled()) showBanner("prompt");
  });

  window.addEventListener("appinstalled", function () {
    deferredPrompt = null;
    if (banner) banner.hidden = true;
  });

  if (isIOS() && !isInstalled()) {
    window.addEventListener("load", function () {
      if (!wasDismissed()) showBanner("ios");
    });
  }

  if ("serviceWorker" in navigator && /^https?:$/.test(location.protocol)) {
    window.addEventListener("load", function () {
      navigator.serviceWorker.register("service-worker.js").catch(function (error) {
        console.warn("App offline support could not be enabled.", error);
      });
    });
  }
})();
