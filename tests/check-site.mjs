import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
import test from "node:test";

const root = new URL("../", import.meta.url);
const read = (path) => readFile(new URL(path, root), "utf8");

test("incluye la estructura principal y contenido real", async () => {
  const html = await read("index.html");
  for (const id of ["inicio", "estudio", "servicios", "modalidad", "contacto"]) {
    assert.match(html, new RegExp(`id=["']${id}["']`));
  }
  assert.match(html, /Tomo XII · Folio 302 · CADJM/);
  assert.match(html, /Necochea 244, Chivilcoy/);
});

test("no publica una fotografía de Rebeca", async () => {
  const html = await read("index.html");
  const css = await read("css/styles.css");
  const js = await read("js/main.js");
  assert.doesNotMatch(html, /rebeca-girotti\.webp|data-portrait|portrait-wrap|<figure\b/i);
  assert.doesNotMatch(css, /portrait-wrap|portrait-arch/i);
  assert.doesNotMatch(js, /data-portrait|const portrait/i);
});

test("protege la composición y los textos en pantallas móviles", async () => {
  const css = await read("css/styles.css");
  assert.match(css, /@media \(max-width: 640px\)[\s\S]*?\.hero-title\s*\{[\s\S]*?font-size:\s*clamp\(1\.5rem, 8vw, 2\.1rem\)/);
  assert.match(css, /\.service-card\s*>\s*div\s*\{\s*min-width:\s*0/);
  assert.match(css, /\.contact-list a,[\s\S]*?overflow-wrap:\s*anywhere/);
  assert.match(css, /@media \(max-width: 380px\)/);
});

test("mantiene el menú móvil fijo al viewport después de desplazarse", async () => {
  const css = await read("css/styles.css");
  const js = await read("js/main.js");
  const menuRule = css.match(/\.mobile-menu\s*\{([^}]*)\}/)?.[1] ?? "";
  const scrolledHeaderRule = css.match(/body\.menu-open \.site-header\.is-scrolled\s*\{([^}]*)\}/)?.[1] ?? "";

  assert.match(scrolledHeaderRule, /-webkit-backdrop-filter:\s*none/);
  assert.match(scrolledHeaderRule, /backdrop-filter:\s*none/);
  assert.match(menuRule, /height:\s*100vh/);
  assert.match(menuRule, /height:\s*100dvh/);
  assert.match(menuRule, /overflow-y:\s*auto/);
  assert.match(menuRule, /overscroll-behavior:\s*contain/);
  assert.match(css, /@media \(max-width: 1050px\) and \(max-height: 700px\)[\s\S]*?\.mobile-menu\s*\{[\s\S]*?align-content:\s*start/);
  assert.match(js, /mobileMenu\.scrollTop\s*=\s*0/);
});

test("aplica la redacción solicitada y conserva los saltos móviles", async () => {
  const html = await read("index.html");
  const css = await read("css/styles.css");
  assert.match(html, /class="hero-title-line">Asesoramiento legal<\/span>/);
  assert.match(html, /class="hero-title-line">claro, humano<\/span>/);
  assert.match(html, /class="hero-title-line">y personalizado\.<\/span>/);
  assert.match(html, /data-nav-link>Sobre mí<\/a>/);
  assert.match(html, /data-menu-link><span>01<\/span>Sobre mí<\/a>/);
  assert.match(html, /class="eyebrow" id="about-label">Sobre mí<\/p>/);
  assert.doesNotMatch(html, /Una práctica cercana para comprender y decidir con claridad/);
  assert.doesNotMatch(html, />El estudio<\/a>/);
  assert.match(html, /class="process-title-line">Tu consulta,<\/span>[\s\S]*?class="process-title-line">en tres pasos simples\.<\/span>/);
  assert.match(css, /\.hero-title-line,[\s\S]*?\.process-title-line\s*\{[\s\S]*?white-space:\s*nowrap/);
  assert.doesNotMatch(css, /\.mobile-copy|\.desktop-copy/);
});

test("mejora los cortes editoriales sin alterar el diseño", async () => {
  const html = await read("index.html");
  const css = await read("css/styles.css");
  assert.match(html, /Atención jurídica presencial en Chivilcoy y a distancia,<\/span>/);
  assert.match(html, /Mi forma de trabajar parte de una premisa fundamental:<\/span>/);
  assert.match(html, /Si necesitás asesoramiento legal,<\/span>/);
  assert.match(html, /escribime para coordinar una consulta\.<\/span>/);
  assert.match(css, /\.editorial-line\s*\{[\s\S]*?display:\s*block/);
  assert.match(css, /@media \(max-width: 640px\)[\s\S]*?\.editorial-line\s*\{[\s\S]*?display:\s*inline/);
  assert.match(css, /p,[\s\S]*?li,[\s\S]*?dd\s*\{[\s\S]*?text-wrap:\s*pretty/);
  assert.match(css, /h1,[\s\S]*?h2,[\s\S]*?h3\s*\{[\s\S]*?text-wrap:\s*balance/);
  assert.match(css, /@media \(min-width: 641px\)[\s\S]*?\.contact \.editorial-line[\s\S]*?text-wrap:\s*balance/);
  assert.doesNotMatch(html, /Tu situación merece ser escuchada/);
  assert.match(html, /¿Hablamos de tu caso\?/);
});

test("publica las áreas y la presentación profesional solicitadas", async () => {
  const html = await read("index.html");
  assert.match(html, /<h3>Usucapión<\/h3>/);
  assert.match(html, /Asesoramiento integral para regularizar la situación dominial de inmuebles mediante el&nbsp;proceso de usucapión\./);
  assert.doesNotMatch(html, /divorcio/i);
  assert.match(html, /Soy Rebeca Girotti, abogada\.<\/span>/);
  assert.match(html, /asesoramiento jurídico con claridad, compromiso y atención personalizada\./);
  assert.match(html, /cada persona merece ser escuchada y cada situación requiere un análisis particular\./);
  assert.match(html, /Ejerzo la profesión de manera independiente\./);
  assert.match(html, /Juntos podemos definir la alternativa jurídica más adecuada para tu situación\./);
});

test("aplica corrección ortotipográfica y redacción institucional", async () => {
  const html = await read("index.html");
  const privacy = await read("privacidad.html");
  assert.match(html, /La atención se organiza exclusivamente con cita previa\.<\/span>/);
  assert.match(html, /De este modo, puedo dedicar a cada caso el tiempo necesario\.<\/span>/);
  assert.doesNotMatch(html, /tiempo necesario a cada situación/i);
  assert.match(html, /Acordamos la fecha y la modalidad de atención: presencial en Chivilcoy o virtual\./);
  assert.match(html, /<h3>Escribime por WhatsApp<\/h3>/);
  assert.match(html, /Contame brevemente el motivo de la consulta y tus datos de contacto\./);
  assert.doesNotMatch(html, /Escribinos|Contanos/);
  assert.match(html, /Escribime para que podamos evaluar tu caso\./);
  assert.match(html, /Hola%2C%20Dra\.%20Rebeca%20Girotti\.%20Quisiera/);
  assert.doesNotMatch(html, /Hola%20Dra\./);
  assert.match(privacy, /Cloudflare puede usar una cookie técnica/);
  assert.match(privacy, /Cómo ejercer tus derechos/);
  assert.doesNotMatch(privacy, /Este texto deberá revisarse/);
});

test("mantiene precisión y coherencia en la redacción final", async () => {
  const html = await read("index.html");
  assert.match(html, /reclamos derivados de obligaciones exigibles y respaldados por la&nbsp;documentación correspondiente\./);
  assert.doesNotMatch(html, /obligaciones exigibles y documentación respaldatoria/);
  assert.match(html, /De este modo, puedo dedicar a cada caso el tiempo necesario\./);
  assert.doesNotMatch(html, /Así podemos dedicar/);
});

test("presenta el título de práctica en dos renglones de escritorio", async () => {
  const html = await read("index.html");
  const css = await read("css/styles.css");
  assert.match(html, /class="practice-title-line">Asesoramiento enfocado<\/span>/);
  assert.match(html, /class="practice-title-line">en cada situación\.<\/span>/);
  assert.match(css, /@media \(min-width: 821px\)[\s\S]*?\.practice-title-line\s*\{[\s\S]*?display:\s*block[\s\S]*?white-space:\s*nowrap/);
});

test("usa seis iconos vectoriales distintos y un arco limitado a la mitad izquierda", async () => {
  const html = await read("index.html");
  const css = await read("css/styles.css");
  assert.equal((html.match(/class="service-icon"/g) ?? []).length, 6);
  assert.equal((html.match(/class="service-icon"[\s\S]*?<svg viewBox="0 0 24 24"/g) ?? []).length, 6);
  assert.doesNotMatch(html, /class="service-code"|>PE<|>FA<|>DI<|>SU<|>JU<|>CO</);
  assert.doesNotMatch(html, /about-graphic/);
  assert.doesNotMatch(css, /\.about-graphic/);
  assert.doesNotMatch(css, /\.about::before/);
  const aboutArc = css.match(/\.about::after\s*\{([^}]*)\}/)?.[1] ?? "";
  assert.match(aboutArc, /inset:\s*0 50% 0 0/);
  assert.match(aboutArc, /radial-gradient\([\s\S]*?ellipse 94% 74% at -12% 50%/);
  assert.match(aboutArc, /mask-image:\s*linear-gradient\(180deg, transparent 0%, #000 18%, #000 82%, transparent 100%\)/);
  assert.doesNotMatch(aboutArc, /border|border-radius|box-shadow/);
  assert.match(css, /@media \(max-width: 820px\)[\s\S]*?\.about::after\s*\{\s*display:\s*none/);
});

test("cada enlace de contacto conserva el destinatario y un mensaje de consulta genérico", async () => {
  const site = "https://www.abogadarebecagirotti.com.ar";
  const message = encodeURIComponent("Hola, Dra. Rebeca Girotti. Quisiera solicitar una consulta.");
  const whatsapp = `https://wa.me/542346533826?text=${message}`;
  const email = "mailto:rebecagirottiabogada@gmail.com";
  const expectedLinks = {
    "index.html": [
      ["Coordinar consulta", whatsapp],
      ["Coordinar por WhatsApp", whatsapp],
      ...Array.from({ length: 6 }, () => ["Consultar por esta área", whatsapp]),
      ["Escribime para que podamos evaluar tu caso.", whatsapp],
      ["Coordinar una consulta", whatsapp],
      ["WhatsApp", whatsapp],
      ["2346 533826", "tel:+542346533826"],
      ["rebecagirottiabogada@gmail.com", email],
      ["Instagram", "https://www.instagram.com/abogadarebecagirotti/"],
      ["LinkedIn", "https://www.linkedin.com/in/rebeca-girotti-a81581283/"],
      ["Desarrollado por ServicioTech", "https://www.serviciotech.com.ar/"],
    ],
    "privacidad.html": [
      ["rebecagirottiabogada@gmail.com", email],
      ["presentar un reclamo ante la Agencia de Acceso a la Información Pública", "https://www.argentina.gob.ar/servicio/denunciar-incumplimientos-de-la-ley-de-proteccion-de-datos-personales"],
    ],
    "404.html": [],
  };

  for (const [page, expected] of Object.entries(expectedLinks)) {
    const html = await read(page);
    assert.doesNotMatch(html, /<form\b/i);
    const external = [];
    for (const [, attributes, content] of html.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/gi)) {
      const href = attributes.match(/\shref\s*=\s*(["'])(.*?)\1/i)?.[2];
      assert.ok(href, `Enlace sin href entre comillas en ${page}`);
      if (new URL(href, site).origin === site) continue;

      const label = content.replace(/<[^>]*>|↗/g, " ").replace(/\s+/g, " ").trim();
      external.push([label, href]);
    }
    assert.deepEqual(external.sort(), expected.sort(), `Revisar los destinos de ${page}`);
  }
});

test("mantiene el footer sin navegación duplicada y acredita a ServicioTech", async () => {
  const html = await read("index.html");
  const footer = html.match(/<footer[\s\S]*?<\/footer>/i)?.[0] ?? "";
  assert.doesNotMatch(footer, /<nav\b/i);
  assert.doesNotMatch(footer, /class="footer-name"/);
  assert.match(footer, /https:\/\/www\.serviciotech\.com\.ar\//);
  assert.match(footer, /class="servicetech-credit"/);
});

test("oculta el acceso flotante en móvil y conserva el CTA directo", async () => {
  const html = await read("index.html");
  const css = await read("css/styles.css");
  assert.match(css, /@media \(max-width: 767px\)[\s\S]*?\.whatsapp-float\s*\{[\s\S]*?display:\s*none/);
  assert.match(html, /class="button button-white"[\s\S]*?wa\.me\/542346533826/);
});

test("mantiene visibles todos los datos de contacto", async () => {
  const html = await read("index.html");
  assert.match(html, /Necochea 244, Chivilcoy/);
  assert.match(html, /instagram\.com\/abogadarebecagirotti/);
  assert.match(html, /linkedin\.com\/in\/rebeca-girotti-a81581283/);
});

test("incluye SEO técnico y datos estructurados", async () => {
  const html = await read("index.html");
  assert.match(html, /rel="canonical"/);
  assert.match(html, /property="og:title"/);
  assert.match(html, /application\/ld\+json/);
  assert.match(await read("robots.txt"), /sitemap\.xml/i);
  assert.match(await read("sitemap.xml"), /abogadarebecagirotti\.com\.ar/);
});

test("protege los datos de contacto que reciben los buscadores", async () => {
  const html = await read("index.html");
  const blocks = [...html.matchAll(/<script\b[^>]*\stype\s*=\s*["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)];
  assert.equal(blocks.length, 1, "Revisar los bloques de datos estructurados de la portada");
  const practice = JSON.parse(blocks[0][1]);
  assert.equal(practice["@type"], "LegalService");
  assert.equal(practice.telephone, "+54 2346 533826");
  assert.equal(practice.email, "rebecagirottiabogada@gmail.com");
  assert.ok(Array.isArray(practice.sameAs), "Se esperaba una lista de perfiles oficiales");
  assert.deepEqual([...practice.sameAs].sort(), [
    "https://www.instagram.com/abogadarebecagirotti/",
    "https://www.linkedin.com/in/rebeca-girotti-a81581283/",
  ]);
});

test("respeta accesibilidad y reducción de movimiento", async () => {
  const html = await read("index.html");
  const css = await read("css/styles.css");
  assert.match(html, /class="skip-link"/);
  assert.match(html, /aria-controls="mobile-menu"/);
  assert.match(css, /:focus-visible/);
  assert.match(css, /prefers-reduced-motion:\s*reduce/);
});

test("los recursos locales referenciados existen", async () => {
  const html = await read("index.html");
  const matches = [...html.matchAll(/(?:src|href)="((?:assets|css|js)\/[^"]+)"/g)].map((match) => match[1]);
  assert.ok(matches.length > 5);
  for (const resource of new Set(matches)) {
    const info = await stat(new URL(resource, root));
    assert.ok(info.isFile(), `${resource} debe ser un archivo`);
  }
});

test("no contiene enlaces vacíos ni marcadores ficticios", async () => {
  const html = await read("index.html");
  assert.doesNotMatch(html, /href=["']\s*["']/i);
  assert.doesNotMatch(html, /lorem ipsum|testimonio|cliente 1|placeholder/i);
});
