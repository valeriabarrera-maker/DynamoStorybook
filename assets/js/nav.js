/* =========================================================
   DYNAMO — Menu lateral (fuente unica)
   Estructura tipo Atomic Design. Se inyecta en cada pagina,
   resalta el enlace activo y añade el skip-link de accesibilidad.
   ========================================================= */
const MENU = [
  {
    group: "Foundation",
    items: [
      { label: "Colors", href: "pages/colores.html" },
      { label: "Typography", href: "pages/tipografia.html" },
      { label: "Spacing, Radius & Shadows", href: "pages/espaciado.html" },
      { label: "Icons", href: "pages/iconos.html" },
    ],
  },
  {
    group: "Components",
    items: [
      { label: "Badges", href: "pages/badges.html" },
      { label: "Buttons", href: "pages/botones.html" },
      { label: "Tabs", href: "pages/tabs.html" },
      { label: "Inputs & Filters", href: "pages/inputs.html" },
      { label: "Navigation", href: "pages/navegacion.html" },
      { label: "Tables", href: "pages/tablas.html" },
      { label: "Progress", href: "pages/progress.html" },
      { label: "Feedback", href: "pages/feedback.html" },
      { label: "Cards", href: "pages/paneles.html" },
      { label: "Vectors", href: "pages/vectors.html" },
    ],
  },
  {
    group: "Data Visualization",
    items: [{ label: "Charts & KPIs", href: "pages/dataviz.html" }],
  },
  {
    group: "Pages",
    items: [{ label: "Accessibility", href: "pages/accesibilidad.html" }],
  },
];

function renderNav() {
  const mount = document.querySelector("[data-nav]");
  if (!mount) return;

  // prefijo relativo: las paginas viven en /pages/, el index en la raiz
  const inPages = location.pathname.includes("/pages/");
  const prefix = inPages ? "../" : "";
  const current = location.pathname.split("/").pop() || "index.html";

  const groups = MENU.map((section) => {
    const links = section.items
      .map((item) => {
        const file = item.href.split("/").pop();
        const isActive = file === current;
        const cls = `dyn-nav__link${isActive ? " is-active" : ""}`;
        const aria = isActive ? ' aria-current="page"' : "";
        return `<a class="${cls}" href="${prefix}${item.href}"${aria}>${item.label}</a>`;
      })
      .join("");
    const heading = section.group
      ? `<div class="dyn-nav__group">${section.group}</div>`
      : "";
    return heading + links;
  }).join("");

  mount.innerHTML = `
    <a class="dyn-sidebar__brand" href="${prefix}pages/colores.html">
      <img class="dyn-sidebar__logo-img" src="${prefix}assets/logo-dynamo.png" alt="Dynamo" />
      <p class="dyn-sidebar__tag">Design System</p>
    </a>
    <nav class="dyn-nav" aria-label="Navegación del sistema de diseño">${groups}</nav>
  `;

  // Skip-link al contenido principal
  const skip = document.createElement("a");
  skip.className = "dyn-skip";
  skip.href = "#contenido";
  skip.textContent = "Saltar al contenido";
  document.body.prepend(skip);
}

renderNav();
