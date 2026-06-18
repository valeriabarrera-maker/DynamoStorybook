/* =========================================================
   DYNAMO — Tabs accesibles (patron WAI-ARIA)
   Activa por click, soporta flechas / Home / End y aplica
   roving tabindex. Funciona con cualquier [data-tabs].
   ========================================================= */
function initTabs(root) {
  const tabs = Array.from(root.querySelectorAll('[role="tab"]'));
  const panels = Array.from(root.querySelectorAll('[role="tabpanel"]'));

  function select(index) {
    tabs.forEach((tab, i) => {
      const selected = i === index;
      tab.setAttribute("aria-selected", String(selected));
      tab.tabIndex = selected ? 0 : -1;
      panels[i].hidden = !selected;
    });
  }

  // avanza saltando pestañas deshabilitadas
  function step(from, dir) {
    let i = from;
    for (let n = 0; n < tabs.length; n++) {
      i = (i + dir + tabs.length) % tabs.length;
      if (!tabs[i].disabled) return i;
    }
    return from;
  }

  tabs.forEach((tab, i) => {
    tab.addEventListener("click", () => {
      select(i);
      tab.focus();
    });
    tab.addEventListener("keydown", (e) => {
      let next = null;
      if (e.key === "ArrowRight") next = step(i, 1);
      else if (e.key === "ArrowLeft") next = step(i, -1);
      else if (e.key === "Home") next = step(-1, 1);
      else if (e.key === "End") next = step(0, -1);
      if (next !== null) {
        e.preventDefault();
        select(next);
        tabs[next].focus();
      }
    });
  });

  // estado inicial: el tab marcado o el primero
  const initial = tabs.findIndex((t) => t.getAttribute("aria-selected") === "true");
  select(initial >= 0 ? initial : 0);
}

document.querySelectorAll("[data-tabs]").forEach(initTabs);
