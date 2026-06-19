/* =========================================================
   DYNAMO — Vectores descargables (SVG · PNG · JPG)

   Para añadir vectores, agrega entradas { name, src } al array
   VECTORS de abajo. `src` puede ser:
     • una ruta del repo (recomendado), p. ej.
       "../assets/vectors/mascota.svg"  → permite SVG, PNG y JPG.
     • una URL externa → SVG siempre; PNG/JPG solo si el host
       permite CORS (si no, el canvas queda "tainted").
   La página los renderiza con preview y botones de descarga.
   ========================================================= */
(function () {
  "use strict";

  // ======================= VECTORES =======================
  // (se llenará con los links de los SVG)
  var VECTORS = [
    { name: "Fondo", src: "../assets/vectors/FONDO.svg" },
    { name: "Fondo 2", src: "../assets/vectors/FONDO2.svg" },
    { name: "Robot", src: "../assets/vectors/grupo.svg" },
    { name: "Pin Dynamo", src: "../assets/vectors/pin1.svg" },
    { name: "Pin Concejo", src: "../assets/vectors/pin2.svg" },
    { name: "Pin Mentor", src: "../assets/vectors/pin3.svg" },
  ];
  // ========================================================

  var EXPORT_SIZE = 1024; // lado mayor (px) para el PNG exportado

  function slugify(s) {
    return (
      (s || "vector")
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "") || "vector"
    );
  }

  function save(blob, filename) {
    if (!blob) {
      alert(
        "No se pudo generar " +
          filename +
          " (el SVG externo no permite CORS para rasterizar)."
      );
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

  /* Descarga el archivo SVG tal cual (blob del propio archivo). */
  function downloadSvg(src, name) {
    fetch(src)
      .then(function (r) {
        return r.blob();
      })
      .then(function (blob) {
        save(blob, name + ".svg");
      })
      .catch(function () {
        save(null, name + ".svg");
      });
  }

  /* Rasteriza a PNG dibujando el <img> YA renderizado del archivo.
     Al ser render nativo conserva gradientes y <style>; al ser del mismo
     origen, el canvas no queda "tainted". */
  function downloadPng(img, name) {
    if (!img.complete || !img.naturalWidth) {
      alert("El vector aún se está cargando, intenta de nuevo.");
      return;
    }
    var scale = EXPORT_SIZE / Math.max(img.naturalWidth, img.naturalHeight);
    var cw = Math.max(1, Math.round(img.naturalWidth * scale));
    var ch = Math.max(1, Math.round(img.naturalHeight * scale));
    var canvas = document.createElement("canvas");
    canvas.width = cw;
    canvas.height = ch;
    canvas.getContext("2d").drawImage(img, 0, 0, cw, ch);
    try {
      canvas.toBlob(function (b) {
        save(b, name + ".png");
      }, "image/png");
    } catch (e) {
      save(null, name + ".png");
    }
  }

  var FORMATS = [
    ["SVG", "svg"],
    ["PNG", "png"],
  ];

  var EYE_SVG =
    '<svg viewBox="0 0 24 24" width="28" height="28" fill="none" ' +
    'stroke="currentColor" stroke-width="1.8" stroke-linecap="round" ' +
    'stroke-linejoin="round" aria-hidden="true">' +
    '<path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7-11-7-11-7z"/>' +
    '<circle cx="12" cy="12" r="3"/></svg>';

  /* Lightbox compartido: ver el asset en grande, centrado en pantalla. */
  var lb = null;
  function ensureLightbox() {
    if (lb) return lb;
    var overlay = document.createElement("div");
    overlay.className = "dyn-lightbox";
    overlay.setAttribute("role", "dialog");
    overlay.setAttribute("aria-modal", "true");
    overlay.setAttribute("aria-label", "Vista del vector");
    overlay.innerHTML =
      '<div class="dyn-lightbox__panel">' +
      '<button class="dyn-lightbox__close" type="button" aria-label="Cerrar">✕</button>' +
      '<div class="dyn-lightbox__stage"><img alt="" /></div>' +
      '<p class="dyn-lightbox__caption"></p>' +
      "</div>";
    document.body.appendChild(overlay);
    var img = overlay.querySelector(".dyn-lightbox__stage img");
    var caption = overlay.querySelector(".dyn-lightbox__caption");
    var closeBtn = overlay.querySelector(".dyn-lightbox__close");
    function close() {
      overlay.classList.remove("is-open");
    }
    closeBtn.addEventListener("click", close);
    overlay.addEventListener("click", function (e) {
      if (e.target === overlay) close(); // click en el fondo
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && overlay.classList.contains("is-open")) close();
    });
    lb = {
      open: function (src, name) {
        img.src = src;
        img.alt = name;
        caption.textContent = name;
        overlay.classList.add("is-open");
        closeBtn.focus();
      },
    };
    return lb;
  }

  /* Botón-ojo superpuesto al preview → abre el lightbox. */
  function addView(preview, src, name) {
    var view = document.createElement("button");
    view.type = "button";
    view.className = "dyn-vector__view";
    view.setAttribute("aria-label", "Ver " + name + " en grande");
    view.innerHTML = EYE_SVG;
    view.addEventListener("click", function () {
      ensureLightbox().open(src, name);
    });
    preview.appendChild(view);
  }

  function buildCard(vec) {
    var name = vec.name || "Vector";
    var slug = slugify(name);

    var cell = document.createElement("div");
    cell.className = "dyn-vector";

    var preview = document.createElement("div");
    preview.className = "dyn-vector__preview";
    preview.innerHTML = '<span class="dyn-vector__loading">…</span>';
    cell.appendChild(preview);

    var label = document.createElement("span");
    label.className = "dyn-vector__name";
    label.textContent = name;
    cell.appendChild(label);

    var row = document.createElement("div");
    row.className = "dyn-vector__dl";
    cell.appendChild(row);

    // Preview con <img> directo del archivo → render nativo correcto.
    // (El data URL rompía los gradientes encadenados por xlink:href de los
    // SVG exportados; cargar el archivo los conserva.)
    var im = document.createElement("img");
    im.alt = name;
    im.addEventListener("load", function () {
      preview.innerHTML = "";
      preview.appendChild(im);
      addView(preview, vec.src, name);
    });
    im.addEventListener("error", function () {
      preview.innerHTML =
        '<span class="dyn-vector__err">No se pudo cargar</span>';
    });
    im.src = vec.src;

    FORMATS.forEach(function (f) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "dyn-vector-dl-btn";
      btn.textContent = f[0];
      btn.setAttribute("aria-label", "Descargar " + name + " en " + f[0]);
      btn.addEventListener("click", function () {
        if (f[1] === "svg") downloadSvg(vec.src, slug);
        else downloadPng(im, slug);
      });
      row.appendChild(btn);
    });

    return cell;
  }

  function init() {
    var mount = document.querySelector("[data-vectors]");
    if (!mount) return;
    if (!VECTORS.length) {
      mount.innerHTML =
        '<p class="dyn-vectors-empty">Aún no hay vectores cargados. Añade entradas ' +
        "<code>{ name, src }</code> al array <code>VECTORS</code> en " +
        "<code>assets/js/vectors.js</code> (pásame los links de los SVG y los cargo).</p>";
      return;
    }
    var frag = document.createDocumentFragment();
    VECTORS.forEach(function (v) {
      frag.appendChild(buildCard(v));
    });
    mount.innerHTML = "";
    mount.appendChild(frag);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
