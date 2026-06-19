/* =========================================================
   DYNAMO — Token Inspector
   Al activar un elemento [data-token] abre un panel con el
   código en CSS, React y HTML, más el modo dev (specs).
   El valor real se lee de la variable CSS en tiempo de uso.
   ========================================================= */
(function () {
  const root = getComputedStyle(document.documentElement);
  const val = (token) => root.getPropertyValue(token).trim();

  // token CSS -> propiedad + categoría
  function infer(token) {
    const t = token.toLowerCase();
    if (t.includes("clip")) return { prop: "clip-path", cat: "Forma" };
    if (t.includes("radius")) return { prop: "border-radius", cat: "Radio" };
    if (t.includes("glow") && t.includes("drop")) return { prop: "filter", cat: "Glow (SVG)" };
    if (t.includes("shadow") || t.includes("glow")) return { prop: "box-shadow", cat: "Sombra" };
    if (t.includes("pad")) return { prop: "padding", cat: "Padding" };
    if (t.includes("space")) return { prop: "gap", cat: "Espaciado" };
    if (t.includes("stroke")) return { prop: "border-width", cat: "Trazo" };
    if (t.includes("-fs-")) return { prop: "font-size", cat: "Tipografía" };
    if (t.includes("font-")) return { prop: "font-family", cat: "Tipografía" };
    if (t.includes("-fw-")) return { prop: "font-weight", cat: "Tipografía" };
    if (t.includes("-ls-")) return { prop: "letter-spacing", cat: "Tipografía" };
    if (t.includes("-lh-")) return { prop: "line-height", cat: "Tipografía" };
    if (t.includes("transition")) return { prop: "transition", cat: "Movimiento" };
    if (/(yellow|red|cyan|bg|surface|border|line|text)/.test(t))
      return { prop: "background", cat: "Color", isColor: true };
    return { prop: "color", cat: "Token" };
  }

  const camel = (p) => p.replace(/-([a-z])/g, (_, c) => c.toUpperCase());

  // Declaraciones: cada una con su valor LITERAL (lo que genera el estilo)
  // y su expresión con TOKEN (referencia recomendada).
  function declarations(token, value, info) {
    const { prop, isColor } = info;
    if (isColor) {
      return [
        { prop: "background", literal: value, tokenExpr: `var(${token})` },
        {
          prop: "color",
          literal: val("--dyn-text-inverse"),
          tokenExpr: "var(--dyn-text-inverse)",
        },
      ];
    }
    if (prop === "border-width") {
      const cyan = val("--dyn-cyan");
      return [
        {
          prop: "border",
          literal: `${value} solid ${cyan}`,
          tokenExpr: `var(${token}) solid var(--dyn-cyan)`,
        },
      ];
    }
    return [{ prop, literal: value, tokenExpr: `var(${token})` }];
  }

  function snippets(token, value, info) {
    const decls = declarations(token, value, info);

    // CSS — valor literal + el token como referencia en comentario
    const css =
      `.dynamo-elemento {\n` +
      decls
        .map((d) => `  ${d.prop}: ${d.literal}; /* ${d.tokenExpr} */`)
        .join("\n") +
      `\n}`;

    // React — estilo en línea con el valor literal
    const reactStyle = decls.map((d) => `${camel(d.prop)}: "${d.literal}"`).join(", ");
    const tokenComment = decls.map((d) => d.tokenExpr).join(" · ");
    const react =
      `export function Elemento() {\n` +
      `  // tokens: ${tokenComment}\n` +
      `  return (\n` +
      `    <div style={{ ${reactStyle} }}>\n` +
      `      Contenido\n` +
      `    </div>\n` +
      `  );\n` +
      `}`;

    // HTML — estilo en línea con el valor literal
    const htmlStyle = decls.map((d) => `${d.prop}: ${d.literal}`).join("; ");
    const html = `<!-- tokens: ${tokenComment} -->\n<div style="${htmlStyle}">\n  Contenido\n</div>`;

    return { css, react, html };
  }

  function iconSnippets(svg) {
    const clean = svg.replace(/\s+class="[^"]*"/, "").replace(/\s+data-token="[^"]*"/, "").trim();
    const css = `.dyn-ico {\n  width: 24px;\n  height: 24px;\n  stroke: currentColor;\n  fill: none;\n}`;
    const reactSvg = clean
      .replace(/<svg /, '<svg className="dyn-ico" ')
      .replace(/stroke-width=/g, "strokeWidth=")
      .replace(/stroke-linecap=/g, "strokeLinecap=")
      .replace(/stroke-linejoin=/g, "strokeLinejoin=");
    const react =
      `export function Icono() {\n  return (\n    ${reactSvg}\n  );\n}`;
    const html = clean.replace(/<svg /, '<svg class="dyn-ico" ');
    return { css, react, html };
  }

  // ---- Dev Mode estilo Figma: secciones por tipo ----
  function hexToRgb(hex) {
    const h = hex.replace("#", "");
    if (h.length !== 6) return null;
    const n = parseInt(h, 16);
    return `${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}`;
  }

  function parseShadow(v) {
    const inset = /inset/.test(v);
    const colorM = v.match(/rgba?\([^)]*\)|#[0-9a-f]{3,8}/i);
    const color = colorM ? colorM[0] : "—";
    const nums = v
      .replace(/inset/, "")
      .replace(color, "")
      .trim()
      .split(/\s+/)
      .filter(Boolean);
    return { inset, color, x: nums[0] || "0", y: nums[1] || "0", blur: nums[2] || "0", spread: nums[3] || "0" };
  }

  const section = (title, rows) =>
    `<div class="dyn-fig-section"><div class="dyn-fig-section__title">${title}</div>${rows.join("")}</div>`;
  const row = (label, value) =>
    `<div class="dyn-fig-row"><span class="dyn-fig-row__label">${label}</span><span class="dyn-fig-row__value">${value}</span></div>`;
  const chip = (token) => `<span class="dyn-specs__chip" style="background:var(${token})"></span>`;

  function figmaSpecs(token, value, info, name) {
    if (info.kind === "icon") {
      return (
        section("Capa", [row("Nombre", name), row("Tipo", "Vector / SVG")]) +
        section("Tamaño", [row("Ancho", "24"), row("Alto", "24")]) +
        section("Trazo", [row("Color", "currentColor"), row("Grosor", "1.6")]) +
        section("Código", [row("Clase", ".dyn-ico")]) +
        section("Accesibilidad", [row("role", "img + title"), row("decorativo", "aria-hidden")])
      );
    }

    const out = [];
    // Variable (siempre) — como el panel de Variables de Figma
    out.push(
      section("Variable", [
        row("Nombre", name),
        row("Token", token),
        row("Valor", info.isColor ? `${chip(token)} ${value.toUpperCase()}` : value),
        row("Colección", "Dynamo · Default"),
      ])
    );

    if (info.isColor) {
      const rgb = hexToRgb(value);
      out.push(
        section("Fill", [
          row("Color", `${chip(token)} ${value.toUpperCase()}`),
          rgb ? row("RGB", rgb) : "",
          row("Opacidad", "100%"),
        ])
      );
    } else if (info.prop === "border-radius") {
      out.push(section("Appearance", [row("Corner radius", value)]));
    } else if (info.prop === "box-shadow" || info.prop === "filter") {
      const s = parseShadow(value);
      out.push(
        section("Effects", [
          row("Tipo", s.inset ? "Inner shadow" : "Drop shadow"),
          row("X", s.x),
          row("Y", s.y),
          row("Blur", s.blur),
          row("Spread", s.spread),
          row("Color", s.color),
        ])
      );
    } else if (info.prop === "padding" || info.prop === "gap") {
      out.push(section("Auto layout", [row(info.prop === "gap" ? "Gap" : "Padding", value)]));
    } else if (info.prop === "border-width") {
      out.push(section("Stroke", [row("Grosor", value), row("Estilo", "Solid")]));
    } else if (info.prop === "font-size") {
      out.push(section("Typography", [row("Font size", value)]));
    } else if (info.prop === "font-family") {
      out.push(section("Typography", [row("Font family", value.split(",")[0].replace(/"/g, ""))]));
    } else {
      out.push(section("Appearance", [row(info.prop, value)]));
    }
    return out.join("");
  }

  function previewNode(token, info, el) {
    const box = document.createElement("div");
    if (info.kind === "icon") {
      const svg = el.querySelector("svg");
      if (svg) {
        const c = svg.cloneNode(true);
        c.removeAttribute("data-token");
        c.style.width = "56px";
        c.style.height = "56px";
        c.style.color = "var(--dyn-cyan)";
        return c;
      }
    }
    const { prop, isColor } = info;
    if (isColor) {
      box.style.cssText = `width:120px;height:72px;border-radius:var(--dyn-radius-md);background:var(${token})`;
    } else if (prop === "border-radius") {
      box.style.cssText = `width:96px;height:72px;background:var(--dyn-surface-2);border:var(--dyn-stroke) solid var(--dyn-cyan);border-radius:var(${token})`;
    } else if (prop === "box-shadow" || prop === "filter") {
      box.style.cssText = `width:96px;height:72px;background:var(--dyn-surface-2);border-radius:var(--dyn-radius-md);box-shadow:var(${token})`;
    } else if (prop === "border-width") {
      box.style.cssText = `width:140px;border-top:var(${token}) solid var(--dyn-cyan);box-shadow:var(--dyn-glow-cyan)`;
    } else if (prop === "font-size") {
      box.style.cssText = `font-family:var(--dyn-font-display);font-size:var(${token});color:var(--dyn-cyan)`;
      box.textContent = "Aa";
    } else if (prop === "font-family") {
      box.style.cssText = `font-family:var(${token});font-size:28px;color:var(--dyn-text)`;
      box.textContent = "Dynamo";
    } else if (prop === "padding" || prop === "gap") {
      box.style.cssText = `background:var(--dyn-surface-2);border:var(--dyn-stroke-hair) dashed var(--dyn-cyan);padding:var(${token})`;
      const inner = document.createElement("div");
      inner.style.cssText = "width:48px;height:32px;background:var(--dyn-cyan);border-radius:var(--dyn-radius-xs)";
      box.appendChild(inner);
    } else {
      box.style.cssText = "font-family:var(--dyn-font-display);color:var(--dyn-cyan)";
      box.textContent = val(token) || token;
    }
    return box;
  }

  // ---- construcción del panel (una vez) ----
  let lastTrigger = null;
  const overlay = document.createElement("div");
  overlay.className = "dyn-inspector-overlay";
  overlay.innerHTML = `
    <aside class="dyn-inspector" role="dialog" aria-modal="true" aria-label="Especificaciones del token">
      <div class="dyn-inspector__head">
        <div>
          <p class="dyn-inspector__eyebrow" data-i-cat>Token</p>
          <h2 class="dyn-inspector__title" data-i-name>—</h2>
        </div>
        <button class="dyn-inspector__close" data-i-close aria-label="Cerrar">✕</button>
      </div>
      <div class="dyn-inspector__preview" data-i-preview></div>
      <div class="dyn-itabs" role="tablist" aria-label="Formato de código">
        <button class="dyn-itab" role="tab" data-i-tab="specs" aria-selected="true">Dev / Specs</button>
        <button class="dyn-itab" role="tab" data-i-tab="html" aria-selected="false">HTML</button>
        <button class="dyn-itab" role="tab" data-i-tab="css" aria-selected="false">CSS</button>
        <button class="dyn-itab" role="tab" data-i-tab="react" aria-selected="false">React</button>
      </div>
      <div data-i-body></div>
    </aside>`;
  document.body.appendChild(overlay);

  const inspector = overlay.querySelector(".dyn-inspector");
  const elCat = overlay.querySelector("[data-i-cat]");
  const elName = overlay.querySelector("[data-i-name]");
  const elPreview = overlay.querySelector("[data-i-preview]");
  const elBody = overlay.querySelector("[data-i-body]");
  const tabs = Array.from(overlay.querySelectorAll(".dyn-itab"));
  let panels = {};

  function codeBlock(code, lang) {
    const escaped = code
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
    return `<div class="dyn-code">
      <div class="dyn-code__bar">
        <span class="dyn-code__lang">${lang}</span>
        <button class="dyn-code__copy" type="button">Copiar</button>
      </div>
      <pre class="dyn-code__pre"><code>${escaped}</code></pre>
    </div>`;
  }

  function open(el) {
    lastTrigger = el;
    const token = el.getAttribute("data-token");
    const kind = el.getAttribute("data-kind") || "";
    const name = el.getAttribute("data-name") || token;
    const isIcon = kind === "icon";
    const info = isIcon ? { kind: "icon", cat: "Icono" } : { ...infer(token), kind };
    const value = isIcon ? "SVG en línea" : val(token);

    elCat.textContent = info.cat;
    elName.textContent = name;
    elPreview.innerHTML = "";
    elPreview.appendChild(previewNode(token, info, el));

    const code = isIcon
      ? iconSnippets(el.querySelector("svg").outerHTML)
      : snippets(token, value, info);

    panels = {
      css: codeBlock(code.css, "CSS"),
      react: codeBlock(code.react, "React / JSX"),
      html: codeBlock(code.html, "HTML"),
      specs: figmaSpecs(token, value, info, name),
    };

    selectTab("css");
    overlay.classList.add("is-open");
    overlay.querySelector("[data-i-close]").focus();
  }

  function selectTab(key) {
    tabs.forEach((t) => t.setAttribute("aria-selected", String(t.dataset.iTab === key)));
    elBody.innerHTML = panels[key] || "";
    // editor de textos en vivo (dentro de Dev/Specs)
    elBody.querySelectorAll("[data-edit-input]").forEach((inp) => {
      inp.addEventListener("input", () => {
        const node = elPreview.querySelector(`[data-edit="${inp.dataset.editInput}"]`);
        if (!node) return;
        if (node.tagName === "INPUT" || node.tagName === "TEXTAREA") {
          node.setAttribute("value", inp.value);
          node.value = inp.value;
        } else {
          node.textContent = inp.value;
        }
      });
    });
    const copyBtn = elBody.querySelector(".dyn-code__copy");
    if (copyBtn) {
      copyBtn.addEventListener("click", () => {
        const text = elBody.querySelector("code").textContent;
        navigator.clipboard?.writeText(text);
        copyBtn.textContent = "¡Copiado!";
        setTimeout(() => (copyBtn.textContent = "Copiar"), 1400);
      });
    }
  }

  function close() {
    overlay.classList.remove("is-open");
    if (lastTrigger) lastTrigger.focus();
  }

  tabs.forEach((t) => t.addEventListener("click", () => selectTab(t.dataset.iTab)));
  overlay.querySelector("[data-i-close]").addEventListener("click", close);
  overlay.addEventListener("click", (e) => {
    if (e.target === overlay) close();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && overlay.classList.contains("is-open")) close();
  });

  /* =======================================================
     Inspector de COMPONENTES (specs + código + editor)
     ======================================================= */
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  const escAttr = (s) => (s || "").replace(/"/g, "&quot;");

  function rgbToHex(c) {
    const m = c.match(/rgba?\(([^)]+)\)/);
    if (!m) return c;
    const [r, g, b, a] = m[1].split(",").map((x) => x.trim());
    if (a !== undefined && parseFloat(a) < 1) return c; // mantener rgba con alpha
    const h = (n) => Number(n).toString(16).padStart(2, "0");
    return `#${h(r)}${h(g)}${h(b)}`.toUpperCase();
  }

  function specChipLiteral(color) {
    return `<span class="dyn-specs__chip" style="background:${color}"></span>`;
  }

  // Resuelve var(--dyn-*) a su valor literal
  function resolveVars(str) {
    return str.replace(/var\((--dyn-[a-z0-9-]+)\)/g, (m, n) => val(n) || m);
  }

  // TODAS las declaraciones autorizadas que aplican al componente (estado base),
  // tal como están escritas (shorthands incluidos), parseadas del cssText.
  function authoredDecls(el) {
    const map = new Map();
    for (const sheet of document.styleSheets) {
      let rules;
      try {
        rules = sheet.cssRules;
      } catch (e) {
        continue;
      }
      if (!rules) continue;
      for (const r of rules) {
        if (r.type !== 1 || !r.selectorText) continue;
        let ok = false;
        try {
          ok = el.matches(r.selectorText);
        } catch (e) {
          continue;
        }
        if (!ok) continue;
        const body = r.cssText.slice(r.cssText.indexOf("{") + 1, r.cssText.lastIndexOf("}"));
        body.split(";").forEach((decl) => {
          const i = decl.indexOf(":");
          if (i < 0) return;
          const prop = decl.slice(0, i).trim();
          const value = decl.slice(i + 1).trim();
          if (prop) map.set(prop, value);
        });
      }
    }
    const out = [];
    map.forEach((authored, prop) => {
      out.push({ prop, authored, literal: resolveVars(authored), hasToken: /var\(/.test(authored) });
    });
    return out;
  }

  const isColorVal = (v) => /^#[0-9a-f]{3,8}$/i.test(v) || /^rgba?\(/i.test(v);

  function sectionFor(p) {
    if (/^(padding|margin|gap|display|flex|align|justify|width|height|min-|max-|inset|top|left|right|bottom|position)/.test(p)) return "Layout";
    if (/^(border-radius|clip-path|opacity|overflow|cursor|transition)/.test(p)) return "Appearance";
    if (/^background/.test(p)) return "Fill";
    if (/^(border|outline)/.test(p)) return "Stroke";
    if (/^(box-shadow|filter|text-shadow)/.test(p)) return "Effects";
    if (/^(color|font|line-height|letter-spacing|text-|white-space)/.test(p)) return "Typography";
    return "Otros";
  }

  // Box model estilo DevTools (content · padding · border · margin)
  function boxModel(el) {
    const cs = getComputedStyle(el);
    const n = (v) => Math.round(parseFloat(v)) || 0;
    const m = { t: n(cs.marginTop), r: n(cs.marginRight), b: n(cs.marginBottom), l: n(cs.marginLeft) };
    const bd = { t: n(cs.borderTopWidth), r: n(cs.borderRightWidth), b: n(cs.borderBottomWidth), l: n(cs.borderLeftWidth) };
    const p = { t: n(cs.paddingTop), r: n(cs.paddingRight), b: n(cs.paddingBottom), l: n(cs.paddingLeft) };
    const cw = Math.max(0, Math.round(el.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight)));
    const ch = Math.max(0, Math.round(el.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom)));
    const layer = (name, cls, v, inner) =>
      `<div class="dyn-bm dyn-bm--${cls}"><span class="dyn-bm__tag">${name}</span>` +
      `<span class="dyn-bm__t">${v.t}</span><span class="dyn-bm__r">${v.r}</span>` +
      `<span class="dyn-bm__b">${v.b}</span><span class="dyn-bm__l">${v.l}</span>${inner}</div>`;
    const content = `<div class="dyn-bm dyn-bm--content">${cw} × ${ch}</div>`;
    return `<div class="dyn-boxmodel">${layer(
      "margin",
      "margin",
      m,
      layer("border", "border", bd, layer("padding", "padding", p, content))
    )}</div>`;
  }

  function componentSpecs(el) {
    const decls = authoredDecls(el);
    const order = ["Layout", "Appearance", "Fill", "Stroke", "Typography", "Effects", "Otros"];
    const groups = {};
    decls.forEach((d) => {
      (groups[sectionFor(d.prop)] = groups[sectionFor(d.prop)] || []).push(d);
    });
    let html = boxModel(el);
    for (const g of order) {
      if (!groups[g]) continue;
      const rows = groups[g].map((d) => {
        const chip = isColorVal(d.literal) ? specChipLiteral(d.literal) + " " : "";
        const tokenNote = d.hasToken
          ? `<div style="opacity:.55;font-size:11px;margin-top:2px">${d.authored}</div>`
          : "";
        return row(d.prop, `<div>${chip}${d.literal}</div>${tokenNote}`);
      });
      html += section(g, rows);
    }
    return html;
  }

  // Serializa el DOM a HTML con indentación legible
  function serialize(node, depth) {
    const pad = "  ".repeat(depth);
    if (node.nodeType === 3) {
      const t = node.textContent.trim();
      return t ? pad + t : "";
    }
    if (node.nodeType !== 1) return "";
    const tag = node.tagName.toLowerCase();
    const skip = ["data-component", "data-edit", "role", "tabindex", "aria-haspopup"];
    const attrs = Array.from(node.attributes)
      .filter((a) => !skip.includes(a.name))
      .map((a) => ` ${a.name}="${a.value}"`)
      .join("");
    const kids = Array.from(node.childNodes)
      .map((c) => serialize(c, depth + 1))
      .filter(Boolean);
    const voids = ["input", "img", "br", "hr"];
    if (voids.includes(tag)) return `${pad}<${tag}${attrs} />`;
    if (kids.length === 1 && node.childNodes.length === 1 && node.firstChild.nodeType === 3) {
      return `${pad}<${tag}${attrs}>${node.textContent.trim()}</${tag}>`;
    }
    if (!kids.length) return `${pad}<${tag}${attrs}></${tag}>`;
    return `${pad}<${tag}${attrs}>\n${kids.join("\n")}\n${pad}</${tag}>`;
  }

  function cleanComponentHTML(el) {
    const c = el.cloneNode(true);
    c.querySelectorAll(".dyn-inspect-btn").forEach((b) => b.remove());
    return serialize(c, 0);
  }

  function styleToJsx(s) {
    const props = s
      .split(";")
      .map((d) => d.trim())
      .filter(Boolean)
      .map((d) => {
        const i = d.indexOf(":");
        const p = d.slice(0, i).trim().replace(/-([a-z])/g, (_, c) => c.toUpperCase());
        const v = d.slice(i + 1).trim();
        return `${p}: "${v}"`;
      });
    return `{{ ${props.join(", ")} }}`;
  }

  function toReact(html) {
    return html
      .replace(/ class="/g, ' className="')
      .replace(/ for="/g, ' htmlFor="')
      .replace(/stroke-width=/g, "strokeWidth=")
      .replace(/stroke-linecap=/g, "strokeLinecap=")
      .replace(/stroke-linejoin=/g, "strokeLinejoin=")
      .replace(/ style="([^"]*)"/g, (_, s) => ` style=${styleToJsx(s)}`);
  }

  function cssForClasses(el) {
    const classes = Array.from(el.classList).map((c) => "." + c);
    const seen = new Set();
    const out = [];
    for (const sheet of document.styleSheets) {
      let rules;
      try {
        rules = sheet.cssRules;
      } catch (e) {
        continue;
      }
      if (!rules) continue;
      for (const r of rules) {
        if (r.type !== 1) continue;
        const sel = r.selectorText || "";
        if (classes.some((c) => sel.includes(c)) && !seen.has(r.cssText)) {
          seen.add(r.cssText);
          out.push(r.cssText);
        }
      }
    }
    return out.join("\n\n") || "/* El estilo proviene de las clases del sistema */";
  }

  function labelFor(node) {
    const bem = (node.getAttribute("class") || "").split(/\s+/).find((c) => c.includes("__"));
    if (bem) return cap(bem.split("__")[1].replace(/-/g, " "));
    if (node.tagName === "INPUT" || node.tagName === "TEXTAREA") return "Valor";
    if (node.tagName === "BUTTON") return "Texto del botón";
    return cap(node.tagName.toLowerCase());
  }

  function collectEditable(clone) {
    const items = [];
    let i = 0;
    // incluir el propio elemento raíz (p. ej. el texto de un botón o badge)
    [clone, ...clone.querySelectorAll("*")].forEach((node) => {
      const tag = node.tagName.toLowerCase();
      if (["svg", "path", "circle", "rect", "line", "polyline"].includes(tag)) return;
      if (tag === "input" || tag === "textarea") {
        node.setAttribute("data-edit", i);
        items.push({ i: i++, label: labelFor(node), value: node.getAttribute("value") || node.getAttribute("placeholder") || "" });
        return;
      }
      if (node.querySelector("*")) return; // no es hoja
      const txt = node.textContent.trim();
      if (txt) {
        node.setAttribute("data-edit", i);
        items.push({ i: i++, label: labelFor(node), value: txt });
      }
    });
    return items;
  }

  function editorPanel(items) {
    if (!items.length)
      return `<p class="dyn-editor__hint">Este componente no tiene texto editable.</p>`;
    return (
      `<div class="dyn-editor"><p class="dyn-editor__hint">Edita los textos y míralos en el preview de arriba.</p>` +
      items
        .map(
          (it) =>
            `<label class="dyn-editor__field"><span class="dyn-editor__label">${it.label}</span><input class="dyn-editor__input" data-edit-input="${it.i}" value="${escAttr(it.value)}"></label>`
        )
        .join("") +
      `</div>`
    );
  }

  function slugify(s) {
    return s
      .toLowerCase()
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
  }
  function pascal(s) {
    return slugify(s)
      .split("-")
      .filter(Boolean)
      .map((w) => cap(w))
      .join("");
  }

  // Código autónomo del componente (valores reales, sin depender del sistema)
  function componentCode(el) {
    const name = el.getAttribute("data-component");
    const slug = "dynamo-" + slugify(name);
    const decls = authoredDecls(el);

    // CSS — clase con TODAS las declaraciones (valor literal + token en comentario)
    const css =
      `.${slug} {\n` +
      decls
        .map((d) => `  ${d.prop}: ${d.literal};${d.hasToken ? ` /* ${d.authored} */` : ""}`)
        .join("\n") +
      `\n}`;

    // HTML — root con estilo en línea literal + su contenido (texto)
    const clone = el.cloneNode(true);
    clone.querySelectorAll(".dyn-inspect-btn").forEach((b) => b.remove());
    ["data-component", "data-edit", "role", "tabindex", "aria-haspopup", "class"].forEach((a) =>
      clone.removeAttribute(a)
    );
    clone.setAttribute("style", decls.map((d) => `${d.prop}: ${d.literal}`).join("; "));
    const html = serialize(clone, 0);

    // React — mismo markup convertido a JSX (style objeto)
    const react = `export function ${pascal(name) || "Componente"}() {\n  return (\n${toReact(
      serialize(clone, 2)
    )}\n  );\n}`;
    return { css, html, react };
  }

  function openComponent(el) {
    lastTrigger = el._inspectBtn || el;
    elCat.textContent = "Componente";
    elName.textContent = el.getAttribute("data-component");

    const clone = el.cloneNode(true);
    clone.querySelectorAll(".dyn-inspect-btn").forEach((b) => b.remove());
    clone.removeAttribute("data-component");
    const editable = collectEditable(clone);

    elPreview.innerHTML = "";
    const holder = document.createElement("div");
    holder.style.cssText = "display:flex;align-items:center;justify-content:safe center;width:100%";
    holder.appendChild(clone);
    elPreview.appendChild(holder);

    const code = componentCode(el);
    const editor = editable.length
      ? `<div class="dyn-fig-section__title" style="background:none;border:none;padding-left:0;margin-top:8px">Contenido / Textos</div>${editorPanel(
          editable
        )}`
      : "";
    panels = {
      specs: componentSpecs(el) + editor,
      html: codeBlock(code.html, "HTML"),
      css: codeBlock(code.css, "CSS"),
      react: codeBlock(code.react, "React / JSX"),
    };

    selectTab("specs");
    overlay.classList.add("is-open");
    overlay.querySelector("[data-i-close]").focus();
  }

  // Cablear cada [data-component] con un handle de inspección
  document.querySelectorAll("[data-component]").forEach((el) => {
    const wrap = document.createElement("span");
    wrap.className = "dyn-cwrap";
    el.parentNode.insertBefore(wrap, el);
    wrap.appendChild(el);
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "dyn-inspect-btn";
    btn.innerHTML =
      '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7-11-7-11-7z"/><circle cx="12" cy="12" r="3"/></svg>';
    btn.setAttribute("aria-label", "Ver especificaciones y código: " + el.getAttribute("data-component"));
    el._inspectBtn = btn;
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      openComponent(el);
    });
    wrap.appendChild(btn);
  });

  // ---- auto-descubrimiento de elementos inspeccionables ----
  const tokenFromText = (s) => {
    const m = (s || "").match(/--dyn-[a-z0-9-]+/);
    return m ? m[0] : null;
  };

  // .dyn-token y .dyn-swatch: leen su variable del propio tile
  document.querySelectorAll(".dyn-token, .dyn-swatch").forEach((el) => {
    if (el.hasAttribute("data-token")) return;
    const v = el.querySelector(".dyn-token__var, .dyn-swatch__var");
    const tok = tokenFromText(v && v.textContent);
    if (!tok) return;
    el.setAttribute("data-token", tok);
    const nm = el.querySelector(".dyn-token__name, .dyn-swatch__name");
    if (nm) el.setAttribute("data-name", nm.textContent.trim());
  });

  // .dyn-icon-cell: iconos SVG
  document.querySelectorAll(".dyn-icon-cell").forEach((el) => {
    if (!el.querySelector("svg") || el.hasAttribute("data-token")) return;
    el.setAttribute("data-kind", "icon");
    el.setAttribute("data-token", "icon");
    const nm = el.querySelector(".dyn-icon-cell__name");
    el.setAttribute("data-name", nm ? nm.textContent.trim() : "Icono");
  });

  // ---- activar todo lo que tenga data-token ----
  document.querySelectorAll("[data-token]").forEach((el) => {
    el.setAttribute("role", "button");
    el.setAttribute("tabindex", "0");
    el.setAttribute("aria-haspopup", "dialog");
    el.addEventListener("click", () => open(el));
    el.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        open(el);
      }
    });
  });

  // Deep-link opcional:
  //   ?inspect=--dyn-radius-xs&tab=specs  → token
  //   ?component=Button · Primary&tab=content → componente
  const params = new URLSearchParams(location.search);
  const q = params.get("inspect");
  const c = params.get("component");
  if (q) {
    const el = document.querySelector(`[data-token="${q}"]`);
    if (el) open(el);
  } else if (c) {
    const el = document.querySelector(`[data-component="${c}"]`);
    if (el) openComponent(el);
  }
  const tab = params.get("tab");
  if ((q || c) && tab && panels[tab]) selectTab(tab);
})();
