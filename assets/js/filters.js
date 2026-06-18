/* Toggle de chips de filtro (estado en aria-pressed) */
document.querySelectorAll(".dyn-chip").forEach((chip) => {
  chip.addEventListener("click", () => {
    const on = chip.getAttribute("aria-pressed") === "true";
    chip.setAttribute("aria-pressed", String(!on));
  });
});
