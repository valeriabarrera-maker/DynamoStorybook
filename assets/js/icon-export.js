/* =========================================================
   DYNAMO — Exportación de iconos (SVG · PNG · JPG)
   Genera los archivos en el navegador, sin dependencias.
   - SVG: serializa el <svg> con los atributos de presentación
          horneados (CSS no viaja en un archivo suelto).
   - PNG: rasteriza en <canvas> con fondo transparente.
   - JPG: rasteriza sobre fondo navy (--dyn-bg-deep), ya que
          JPG no admite transparencia.
   ========================================================= */
(function () {
  "use strict";

  var EXPORT_SIZE = 512; // px del lado para PNG/JPG
  var JPG_BG = "#00172a"; // --dyn-bg-deep
  var JPG_QUALITY = 0.92;

  /* slug para el nombre de archivo: "Base de datos" -> "base-de-datos" */
  function slugify(s) {
    return (
      (s || "icono")
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "") // quita acentos
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "") || "icono"
    );
  }

  /* Construye un SVG autónomo a partir de un icono en línea.
     padded=true expande el viewBox para dar margen (mejor en raster). */
  function buildSvg(svgEl, padded) {
    var color = getComputedStyle(svgEl).color || "#00e3e8";
    var clone = svgEl.cloneNode(true);
    clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
    clone.removeAttribute("class");
    clone.removeAttribute("role");
    clone.removeAttribute("aria-label");
    clone.removeAttribute("aria-hidden");
    // Atributos de presentación horneados (heredan a los hijos):
    clone.setAttribute("fill", "none");
    clone.setAttribute("stroke", color);
    clone.setAttribute("stroke-width", "1.6");
    clone.setAttribute("stroke-linecap", "round");
    clone.setAttribute("stroke-linejoin", "round");
    if (padded) {
      clone.setAttribute("viewBox", "-3.6 -3.6 31.2 31.2");
      clone.setAttribute("width", EXPORT_SIZE);
      clone.setAttribute("height", EXPORT_SIZE);
    } else {
      clone.setAttribute("viewBox", "0 0 24 24");
      clone.setAttribute("width", "24");
      clone.setAttribute("height", "24");
    }
    return (
      '<?xml version="1.0" encoding="UTF-8"?>\n' +
      new XMLSerializer().serializeToString(clone)
    );
  }

  /* Rasteriza el SVG a un blob mediante <canvas>. */
  function rasterize(svgEl, mime, bg, cb) {
    var url =
      "data:image/svg+xml;charset=utf-8," +
      encodeURIComponent(buildSvg(svgEl, true));
    var img = new Image();
    img.onload = function () {
      var canvas = document.createElement("canvas");
      canvas.width = EXPORT_SIZE;
      canvas.height = EXPORT_SIZE;
      var ctx = canvas.getContext("2d");
      if (bg) {
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, EXPORT_SIZE, EXPORT_SIZE);
      }
      ctx.drawImage(img, 0, 0, EXPORT_SIZE, EXPORT_SIZE);
      canvas.toBlob(cb, mime, JPG_QUALITY);
    };
    img.onerror = function () {
      cb(null);
    };
    img.src = url;
  }

  /* Dispara la descarga de un blob. */
  function save(blob, filename) {
    if (!blob) {
      console.error("Dynamo: no se pudo generar " + filename);
      return;
    }
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () {
      URL.revokeObjectURL(url);
    }, 1000);
  }

  function downloadSvg(svgEl, name) {
    save(
      new Blob([buildSvg(svgEl, false)], {
        type: "image/svg+xml;charset=utf-8",
      }),
      name + ".svg"
    );
  }

  function downloadRaster(svgEl, name, fmt) {
    if (fmt === "png") {
      rasterize(svgEl, "image/png", null, function (b) {
        save(b, name + ".png");
      });
    } else {
      rasterize(svgEl, "image/jpeg", JPG_BG, function (b) {
        save(b, name + ".jpg");
      });
    }
  }

  /* Inyecta los estilos de los botones (feature autocontenida). */
  function injectStyles() {
    if (document.getElementById("dyn-icon-export-css")) return;
    var css =
      ".dyn-icon-cell__dl{display:flex;gap:4px;flex-wrap:wrap;justify-content:center;margin-top:2px}" +
      ".dyn-icon-dl-btn{font-family:var(--dyn-font-display);font-size:10px;line-height:1;letter-spacing:.06em;text-transform:uppercase;padding:4px 7px;color:var(--dyn-text-muted);background:transparent;border:1px solid var(--dyn-border);border-radius:var(--dyn-radius-sm);cursor:pointer;transition:var(--dyn-transition)}" +
      ".dyn-icon-dl-btn:hover{color:var(--dyn-cyan);border-color:var(--dyn-cyan);background:rgba(0,227,232,.08)}" +
      ".dyn-icon-dl-btn:focus-visible{outline:none;box-shadow:var(--dyn-focus-ring)}";
    var style = document.createElement("style");
    style.id = "dyn-icon-export-css";
    style.textContent = css;
    document.head.appendChild(style);
  }

  var FORMATS = [
    ["SVG", "svg"],
    ["PNG", "png"],
    ["JPG", "jpg"],
  ];

  /* Añade la fila de 3 botones de descarga a cada celda de icono. */
  function enhance() {
    document.querySelectorAll(".dyn-icon-cell").forEach(function (cell) {
      var svg = cell.querySelector("svg.dyn-ico");
      if (!svg || cell.querySelector(".dyn-icon-cell__dl")) return;
      var nameEl = cell.querySelector(".dyn-icon-cell__name");
      var name = slugify(
        nameEl ? nameEl.textContent : svg.getAttribute("aria-label")
      );

      var row = document.createElement("div");
      row.className = "dyn-icon-cell__dl";
      FORMATS.forEach(function (f) {
        var btn = document.createElement("button");
        btn.type = "button";
        btn.className = "dyn-icon-dl-btn";
        btn.textContent = f[0];
        btn.setAttribute("aria-label", "Descargar " + name + " en " + f[0]);
        btn.addEventListener("click", function (e) {
          // La celda abre el inspector al click; evitamos que burbujee.
          e.stopPropagation();
          if (f[1] === "svg") downloadSvg(svg, name);
          else downloadRaster(svg, name, f[1]);
        });
        btn.addEventListener("keydown", function (e) {
          // Enter/Espacio activan el botón; evitamos que la tecla burbujee
          // a la celda (que también abriría el inspector).
          if (e.key === "Enter" || e.key === " ") e.stopPropagation();
        });
        row.appendChild(btn);
      });
      cell.appendChild(row);
    });
  }

  function init() {
    injectStyles();
    enhance();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
