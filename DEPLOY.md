# Despliegue seguro — Dynamo Design System

Sitio **100% estático** (HTML/CSS/JS). No tiene backend ni secretos, por eso **no usa `.env`**
(un `.env` no aporta seguridad a un front estático: cualquier valor que llegue al navegador es
público). La seguridad aquí es de **transporte y cabeceras**, ya configurada para los hosts comunes.

## Qué está incluido

| Archivo        | Host                          |
|----------------|-------------------------------|
| `_headers`     | Netlify · Cloudflare Pages    |
| `vercel.json`  | Vercel                        |
| `.htaccess`    | Apache / hosting tradicional  |

Todos aplican el mismo conjunto de cabeceras:

- **Content-Security-Policy** — `default-src 'self'`; scripts solo propios (`script-src 'self'`);
  imágenes `self` + `data:` (chevron del select); fuentes propias; `style-src 'self' 'unsafe-inline'`
  (necesario por los `style=""` en línea de los ejemplos). Bloquea objetos, iframes y formularios externos.
- **Strict-Transport-Security (HSTS)** — fuerza HTTPS en el navegador.
- **X-Content-Type-Options: nosniff**, **X-Frame-Options: DENY** (anti-clickjacking),
  **Referrer-Policy: no-referrer**, **Permissions-Policy** (cámara/micro/geo desactivados),
  **COOP / CORP: same-origin**.
- `.htaccess` además **redirige HTTP → HTTPS**.

## Publicar

- **Vercel:** `vercel deploy --prod` (o conectar el repo). Usa `vercel.json`.
- **Netlify / Cloudflare Pages:** arrastra la carpeta o conecta el repo; toma `_headers`.
- **Apache (cPanel, etc.):** sube los archivos; `.htaccess` aplica HTTPS + cabeceras
  (requiere `mod_headers` y `mod_rewrite`).
- **GitHub Pages:** da HTTPS automático, pero **no admite cabeceras personalizadas**
  (CSP/HSTS). Para CSP completa, usa Cloudflare delante o Netlify/Vercel.

## Verificar

Tras desplegar, comprueba las cabeceras en https://securityheaders.com
o con `curl -I https://tu-dominio`.

## Si más adelante agregas backend/API con llaves

Entonces sí: crea un servicio (Node/Vite/Next), pon los secretos en `.env`
(en el servidor, **nunca** en el cliente) y consúmelos desde funciones del servidor.
