/* ==========================================================================
   BOULEVARD KAFE ANTZOKIA — Interactividad vanilla accesible
   Menú móvil, pestañas de carta, lightbox y resaltado del día actual.
   ========================================================================== */

(function () {
  "use strict";

  /* 1. Menú móvil accesible */
  const toggleBtn = document.querySelector("[data-nav-toggle]");
  const drawer = document.querySelector("[data-mobile-drawer]");
  const closeBtn = document.querySelector("[data-nav-close]");

  function setDrawer(open) {
    if (!drawer || !toggleBtn) return;
    drawer.classList.toggle("is-open", open);
    drawer.setAttribute("aria-hidden", open ? "false" : "true");
    toggleBtn.setAttribute("aria-expanded", open ? "true" : "false");
    document.body.classList.toggle("nav-open", open);
    if (open && closeBtn) {
      closeBtn.focus();
    } else if (!open) {
      toggleBtn.focus();
    }
  }

  if (toggleBtn && drawer) {
    toggleBtn.addEventListener("click", function () {
      const isOpen = drawer.classList.contains("is-open");
      setDrawer(!isOpen);
    });
    if (closeBtn) {
      closeBtn.addEventListener("click", function () { setDrawer(false); });
    }
    drawer.querySelectorAll("a").forEach(function (link) {
      link.addEventListener("click", function () {
        drawer.classList.remove("is-open");
        document.body.classList.remove("nav-open");
      });
    });
  }

  /* 2. Pestañas accesibles de La Carta (role="tablist") */
  const tablists = document.querySelectorAll('[role="tablist"]');
  tablists.forEach(function (tablist) {
    const tabs = Array.from(tablist.querySelectorAll('[role="tab"]'));
    function activateTab(tab, focusTab) {
      tabs.forEach(function (t) {
        const selected = t === tab;
        t.setAttribute("aria-selected", selected ? "true" : "false");
        t.tabIndex = selected ? 0 : -1;
        const panelId = t.getAttribute("aria-controls");
        const panel = panelId ? document.getElementById(panelId) : null;
        if (panel) {
          panel.hidden = !selected;
        }
      });
      if (focusTab) tab.focus();
    }

    tabs.forEach(function (tab, idx) {
      tab.addEventListener("click", function () {
        activateTab(tab, false);
      });
      tab.addEventListener("keydown", function (e) {
        let next = -1;
        if (e.key === "ArrowRight") next = (idx + 1) % tabs.length;
        else if (e.key === "ArrowLeft") next = (idx - 1 + tabs.length) % tabs.length;
        else if (e.key === "Home") next = 0;
        else if (e.key === "End") next = tabs.length - 1;
        if (next >= 0) {
          e.preventDefault();
          activateTab(tabs[next], true);
        }
      });
    });
  });

  /* 3. Lightbox accesible compartido (galería y carteles) */
  const triggers = Array.from(document.querySelectorAll("[data-lightbox-src]"));
  if (triggers.length > 0) {
    const lb = document.createElement("div");
    lb.className = "lightbox";
    lb.setAttribute("role", "dialog");
    lb.setAttribute("aria-modal", "true");
    lb.setAttribute("aria-label", "Visor de imagen ampliada");
    lb.setAttribute("aria-hidden", "true");
    lb.innerHTML =
      '<button type="button" class="lightbox-btn lightbox-close" aria-label="Cerrar visor">&times;</button>' +
      '<button type="button" class="lightbox-btn lightbox-prev" aria-label="Imagen anterior">&#8249;</button>' +
      '<div class="lightbox-inner">' +
      '  <img class="lightbox-img" src="" alt="">' +
      '  <p class="lightbox-caption"></p>' +
      '</div>' +
      '<button type="button" class="lightbox-btn lightbox-next" aria-label="Imagen siguiente">&#8250;</button>';
    document.body.appendChild(lb);

    const lbImg = lb.querySelector(".lightbox-img");
    const lbCap = lb.querySelector(".lightbox-caption");
    const lbClose = lb.querySelector(".lightbox-close");
    const lbPrev = lb.querySelector(".lightbox-prev");
    const lbNext = lb.querySelector(".lightbox-next");
    let currentGroup = [];
    let currentIndex = 0;
    let lastFocused = null;

    function renderLightbox() {
      const item = currentGroup[currentIndex];
      if (!item) return;
      lbImg.src = item.getAttribute("data-lightbox-src");
      lbImg.alt = item.getAttribute("data-lightbox-alt") || "";
      lbCap.textContent = item.getAttribute("data-lightbox-caption") || "";
      const hasMany = currentGroup.length > 1;
      lbPrev.hidden = !hasMany;
      lbNext.hidden = !hasMany;
    }

    function openLightbox(trigger) {
      const groupName = trigger.getAttribute("data-lightbox-group") || "default";
      currentGroup = triggers.filter(function (el) {
        return (el.getAttribute("data-lightbox-group") || "default") === groupName;
      });
      currentIndex = Math.max(0, currentGroup.indexOf(trigger));
      lastFocused = trigger;
      renderLightbox();
      lb.classList.add("is-open");
      lb.setAttribute("aria-hidden", "false");
      document.body.classList.add("lightbox-open");
      lbClose.focus();
    }

    function closeLightbox() {
      if (!lb.classList.contains("is-open")) return;
      lb.classList.remove("is-open");
      lb.setAttribute("aria-hidden", "true");
      document.body.classList.remove("lightbox-open");
      if (lastFocused) lastFocused.focus();
    }

    function stepLightbox(delta) {
      if (currentGroup.length <= 1) return;
      currentIndex = (currentIndex + delta + currentGroup.length) % currentGroup.length;
      renderLightbox();
    }

    triggers.forEach(function (el) {
      el.addEventListener("click", function () { openLightbox(el); });
    });
    lbClose.addEventListener("click", closeLightbox);
    lbPrev.addEventListener("click", function () { stepLightbox(-1); });
    lbNext.addEventListener("click", function () { stepLightbox(1); });
    lb.addEventListener("click", function (e) {
      if (e.target === lb) closeLightbox();
    });

    document.addEventListener("keydown", function (e) {
      if (lb.classList.contains("is-open")) {
        if (e.key === "Escape") closeLightbox();
        else if (e.key === "ArrowLeft") stepLightbox(-1);
        else if (e.key === "ArrowRight") stepLightbox(1);
      } else if (drawer && drawer.classList.contains("is-open") && e.key === "Escape") {
        setDrawer(false);
      }
    });
  } else {
    document.addEventListener("keydown", function (e) {
      if (drawer && drawer.classList.contains("is-open") && e.key === "Escape") {
        setDrawer(false);
      }
    });
  }

  /* 4. Resaltado automático del día actual en la tabla de horarios */
  const hoursTable = document.querySelector("[data-hours-table]");
  if (hoursTable) {
    const jsDay = new Date().getDay(); // 0=Dom .. 6=Sáb
    const row = hoursTable.querySelector('tr[data-day="' + jsDay + '"]');
    if (row) {
      row.classList.add("is-today");
      const th = row.querySelector("th");
      if (th && !th.querySelector(".today-badge")) {
        const badge = document.createElement("span");
        badge.className = "today-badge";
        badge.textContent = "Hoy";
        th.appendChild(badge);
      }
    }
  }
})();
