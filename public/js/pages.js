import { api } from './api.js';
import { store } from './store.js';
import { icon, categoryIcon } from './icons.js';
import { emptyState } from './ui.js';
import { esc, plural } from './utils.js';

const PROCESS_STEPS = [
  {
    icon: 'message', tag: 'Paso 01', title: 'Cuéntanos tu idea',
    text: 'Explora el catálogo, elige el producto que más te guste y envía tu cotización con los detalles de tu personalización: nombres, frases, colores, logos o fotografías.'
  },
  {
    icon: 'palette', tag: 'Paso 02', title: 'Diseñamos y apruebas',
    text: 'Preparamos una propuesta visual con los ajustes necesarios. Nada se produce hasta que estés conforme con el diseño final.'
  },
  {
    icon: 'layers', tag: 'Paso 03', title: 'Producimos con dedicación',
    text: 'Imprimimos, bordamos, cortamos o modelamos tu pieza con materiales seleccionados y acabados cuidados uno por uno.'
  },
  {
    icon: 'shield', tag: 'Paso 04', title: 'Control de calidad',
    text: 'Revisamos colores, texturas, terminados y empaque para que recibas exactamente lo que aprobaste.'
  },
  {
    icon: 'truck', tag: 'Paso 05', title: 'Entregamos y acompañamos',
    text: 'Coordinamos la entrega o el envío y te compartimos el seguimiento de tu pedido hasta que llegue a tus manos.'
  }
];

const TECHNOLOGIES = [
  { icon: 'image', title: 'Impresión full color', text: 'Sublimación, DTF y UV para mugs, buzos, fotografías y cuadros con colores vivos y resistentes.' },
  { icon: 'ruler', title: 'Vinilos y corte', text: 'Vinilos de fundición, holográficos y reflectivos para calcomanías, tanques y kits de moto.' },
  { icon: 'spark', title: 'Bordado y estampado', text: 'Detalles textiles resistentes al lavado para buzos y hoodies con acabado profesional.' },
  { icon: 'cube', title: 'Modelado e impresión 3D', text: 'Piezas en PLA+ modeladas, impresas y terminadas a mano para llaveros, letreros y figuras.' }
];

const FAQS = [
  {
    q: '¿Puedo personalizar cualquier producto del catálogo?',
    a: 'Sí. Todos los productos se trabajan bajo pedido. Al cotizar puedes indicar nombres, frases, colores, logos, fotografías o cualquier referencia que tengas; si necesitas una idea desde cero, también te asesoramos.'
  },
  {
    q: '¿Cómo funciona la cotización?',
    a: 'Elige un producto, abre su vista 3D y pulsa “Cotizar este producto”. Completa tus datos y describe tu personalización. Recibirás un código de solicitud y nos pondremos en contacto para confirmar detalles y valores.'
  },
  {
    q: '¿Cuánto tarda mi pedido?',
    a: 'El tiempo depende del producto, la cantidad y el grado de personalización. Te confirmamos el plazo estimado cuando apruebes el diseño y antes de iniciar la producción.'
  },
  {
    q: '¿Veré cómo quedará mi diseño antes de producirlo?',
    a: 'Sí. Preparamos una propuesta visual y la ajustamos contigo. La producción inicia solo cuando das el visto bueno.'
  },
  {
    q: '¿Hacen envíos y entregas?',
    a: 'Coordinamos entrega directa o envío según tu ciudad. El costo y el tiempo se confirman en la cotización junto con el resumen de tu pedido.'
  }
];

function catTile(category, images) {
  const thumbs = images.slice(0, 3).map((src) => `<img src="${esc(src)}" alt="" loading="lazy" decoding="async">`).join('');
  return `
    <a class="cat-tile" href="#/categoria/${esc(category.slug)}" style="--cat:${esc(category.color || '#7C3AED')}">
      <div class="cat-tile-top">
        <span class="category-icon">${categoryIcon(category.icon || 'cube', 26)}</span>
        <span class="badge">${esc(plural(category.product_count || 0, 'producto', 'productos'))}</span>
      </div>
      <h2>${esc(category.name)}</h2>
      <p>${esc(category.description || 'Diseños personalizados hechos a tu medida.')}</p>
      ${thumbs ? `<div class="cat-thumbs">${thumbs}</div>` : ''}
      <span class="cat-tile-link">Explorar diseños ${icon('arrowRight', 16)}</span>
    </a>`;
}

export function renderCategorias(main) {
  const categories = store.categories;
  main.innerHTML = `
    <section class="page-hero">
      <div class="container page-hero-inner">
        <span class="eyebrow">Categorías</span>
        <h1>Un universo de ideas hechas a tu medida</h1>
        <p>Del mug que te acompaña cada mañana al kit que transforma tu moto: explora cada línea y encuentra la pieza perfecta para personalizar.</p>
      </div>
    </section>
    <section class="section-tight" aria-label="Listado de categorías">
      <div class="container">
        <div class="categories-page-grid" id="categories-grid">
          ${categories.length
            ? categories.map((c) => catTile(c, [])).join('')
            : emptyState({ iconName: 'grid', title: 'Categorías en preparación', text: 'Vuelve pronto para descubrir nuestras líneas de productos.' })}
        </div>
      </div>
    </section>
    <section class="section-tight">
      <div class="container">
        <div class="cta-band">
          <div>
            <h2>¿No sabes por dónde empezar?</h2>
            <p>Recorre el catálogo completo y deja que la vista 3D te ayude a elegir.</p>
          </div>
          <div class="cta-band-actions">
            <a class="btn btn-light btn-lg" href="#/catalogo">${icon('bag', 18)}<span>Ver todos los diseños</span></a>
          </div>
        </div>
      </div>
    </section>`;

  const grid = main.querySelector('#categories-grid');
  if (!grid || !categories.length) return;
  api.get('/products?limit=100&sort=featured')
    .then((res) => {
      if (!grid.isConnected) return;
      const byCategory = new Map();
      for (const product of res.items || []) {
        const id = product.category && product.category.id;
        if (!byCategory.has(id)) byCategory.set(id, []);
        const list = byCategory.get(id);
        if (list.length < 3) list.push(product.image_url);
      }
      grid.innerHTML = categories.map((c) => catTile(c, byCategory.get(c.id) || [])).join('');
    })
    .catch(() => { /* las tarjetas sin miniaturas siguen siendo válidas */ });
}

export function renderProceso(main) {
  main.innerHTML = `
    <section class="page-hero">
      <div class="container page-hero-inner">
        <span class="eyebrow">Cómo trabajamos</span>
        <h1>De tu imaginación a tus manos, paso a paso</h1>
        <p>Cada pedido de Manía Graphics es una colaboración. Este es el camino que recorremos juntos para que el resultado sea exactamente lo que imaginas.</p>
      </div>
    </section>

    <section class="section-tight" aria-label="Etapas del proceso">
      <div class="container">
        <div class="process-timeline">
          ${PROCESS_STEPS.map((step) => `
            <article class="process-step">
              <span class="process-step-index">${icon(step.icon, 24)}</span>
              <div>
                <h2>${esc(step.title)}</h2>
                <p>${esc(step.text)}</p>
              </div>
              <span class="step-tag">${esc(step.tag)}</span>
            </article>`).join('')}
        </div>
      </div>
    </section>

    <section class="section" aria-labelledby="tech-title">
      <div class="container">
        <div class="section-head">
          <div>
            <span class="eyebrow">Técnicas y materiales</span>
            <h2 id="tech-title">Herramientas para cada tipo de idea</h2>
            <p>Combinamos técnicas tradicionales y fabricación digital según el producto que elijas.</p>
          </div>
        </div>
        <div class="tech-grid">
          ${TECHNOLOGIES.map((tech) => `
            <article class="tech-card">
              <span class="category-icon">${icon(tech.icon, 24)}</span>
              <h3>${esc(tech.title)}</h3>
              <p>${esc(tech.text)}</p>
            </article>`).join('')}
        </div>
      </div>
    </section>

    <section class="section-tight" aria-labelledby="faq-title">
      <div class="container">
        <div class="section-head">
          <div>
            <span class="eyebrow">Preguntas frecuentes</span>
            <h2 id="faq-title">Lo que suelen preguntarnos</h2>
          </div>
        </div>
        <div class="faq-list">
          ${FAQS.map((faq) => `
            <details>
              <summary>${esc(faq.q)}</summary>
              <p>${esc(faq.a)}</p>
            </details>`).join('')}
        </div>
      </div>
    </section>

    <section class="section-tight">
      <div class="container">
        <div class="cta-band">
          <div>
            <h2>¿Listo para empezar tu próxima idea?</h2>
            <p>Elige un producto y envía tu cotización. Te responderemos con todos los detalles.</p>
          </div>
          <div class="cta-band-actions">
            <a class="btn btn-light btn-lg" href="#/catalogo">${icon('sparkles', 18)}<span>Explorar catálogo</span></a>
            <a class="btn btn-glass btn-lg" href="mailto:hola@maniagraphics.com">${icon('mail', 18)}<span>Escríbenos</span></a>
          </div>
        </div>
      </div>
    </section>`;
}

export function renderNotFound(main) {
  main.innerHTML = `
    <section class="not-found container" aria-labelledby="notfound-title">
      <span class="not-found-code" aria-hidden="true">404</span>
      <h1 id="notfound-title">No encontramos esta página</h1>
      <p>Puede que el enlace haya cambiado o que la dirección esté incompleta. Te invitamos a volver al inicio y seguir explorando.</p>
      <div class="hero-actions" style="justify-content:center; margin-bottom:0;">
        <a class="btn btn-primary" href="#/">${icon('chevronLeft', 17)}<span>Volver al inicio</span></a>
        <a class="btn btn-ghost" href="#/catalogo">${icon('bag', 17)}<span>Ver catálogo</span></a>
      </div>
    </section>`;
}
