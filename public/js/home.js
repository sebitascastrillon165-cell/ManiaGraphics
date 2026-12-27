import { api } from './api.js';
import { store } from './store.js';
import { icon } from './icons.js';
import { productCard, categoryCard, skeletonCards, emptyState } from './ui.js';
import { esc, plural } from './utils.js';

const HERO_TILES = [
  { src: '/assets/products/taza-magica-lunar.png', cls: 'hero-tile-main', alt: 'Taza Mágica Lunar personalizada con diseño cósmico' },
  { src: '/assets/products/buzo-oversize-mania.png', cls: 'hero-tile-a', alt: 'Buzo oversize con estampado urbano Manía' },
  { src: '/assets/products/letrero-neon-3d.png', cls: 'hero-tile-b', alt: 'Letrero neón 3D personalizado' },
  { src: '/assets/products/kit-grafico-deportivo-r.png', cls: 'hero-tile-c', alt: 'Kit gráfico deportivo para moto' }
];

const VALUES = [
  { icon: 'sparkles', title: 'Diseño personalizado', text: 'Tú lo imaginas y nosotros lo hacemos realidad con asesoría cercana en cada detalle.' },
  { icon: 'cube', title: 'Vista previa en 3D', text: 'Gira, acerca y explora cada producto antes de cotizar para decidir con confianza.' },
  { icon: 'shield', title: 'Materiales de calidad', text: 'Cerámica, vinilos fundidos, telas premium y PLA+ seleccionados para durar.' },
  { icon: 'truck', title: 'Entrega con seguimiento', text: 'Te acompañamos desde la idea hasta que tu pedido llega a tus manos.' }
];

const HOME_STEPS = [
  { icon: 'bag', title: 'Elige y cotiza', text: 'Explora el catálogo, abre la vista 3D y envía tu idea con los detalles que quieras.' },
  { icon: 'palette', title: 'Aprobamos tu diseño', text: 'Preparamos una propuesta visual y la ajustamos hasta que quede perfecta.' },
  { icon: 'layers', title: 'Producimos a mano', text: 'Imprimimos, bordamos o modelamos tu pieza con acabados cuidados.' },
  { icon: 'truck', title: 'Recíbelo y disfrútalo', text: 'Revisamos la calidad, empacamos con cariño y coordinamos la entrega.' }
];

function heroTiles() {
  return HERO_TILES.map((tile) => `
    <figure class="hero-tile ${tile.cls}">
      <img src="${tile.src}" alt="${esc(tile.alt)}" ${tile.cls === 'hero-tile-main' ? '' : 'loading="lazy"'} decoding="async">
    </figure>`).join('');
}

function loadFeatured(grid) {
  if (!grid) return;
  grid.innerHTML = skeletonCards(4);
  const section = grid.closest('section');
  const retry = section && section.querySelector('[data-retry-featured]');
  if (retry) retry.hidden = true;
  api.get('/products?featured=1&limit=8')
    .then((res) => {
      if (!grid.isConnected) return;
      const items = res.items || [];
      if (!items.length) {
        grid.innerHTML = emptyState({
          iconName: 'sparkles',
          title: 'Pronto tendremos nuevos favoritos',
          text: 'Mientras tanto, explora el catálogo completo para descubrir todos los diseños disponibles.'
        });
        return;
      }
      grid.innerHTML = items.map(productCard).join('');
    })
    .catch(() => {
      if (!grid.isConnected) return;
      grid.innerHTML = emptyState({
        iconName: 'alertTriangle',
        title: 'No pudimos cargar los destacados',
        text: 'Revisa tu conexión con el servidor local e inténtalo nuevamente.',
        actionHtml: `<button type="button" class="btn btn-primary" data-retry-featured>${icon('reset', 16)} Reintentar</button>`
      });
      const button = grid.querySelector('[data-retry-featured]');
      if (button) button.addEventListener('click', () => loadFeatured(grid));
    });
}

export function renderHome(main) {
  const totalProducts = store.categories.reduce((sum, c) => sum + Number(c.product_count || 0), 0);
  const categories = store.categories;
  const categoryHtml = categories.length
    ? categories.map(categoryCard).join('')
    : emptyState({
      iconName: 'grid',
      title: 'Categorías en preparación',
      text: 'Pronto podrás explorar nuestros productos organizados por categoría.'
    });

  main.innerHTML = `
    <section class="hero" aria-labelledby="hero-title">
      <div class="container hero-grid">
        <div class="hero-copy">
          <span class="eyebrow">Estudio de personalización y diseño 3D</span>
          <h1 id="hero-title">Tus ideas cobran vida, <span class="grad-text">en 3D y a todo color.</span></h1>
          <p class="hero-lead">
            En Manía Graphics convertimos tus recuerdos, frases y gustos en mugs, buzos, fotografías,
            calcomanías, cuadros, diseños para moto y piezas 3D hechas a tu medida.
          </p>
          <div class="hero-actions">
            <a class="btn btn-primary btn-lg" href="#/catalogo">${icon('bag', 18)}<span>Explorar catálogo</span>${icon('arrowRight', 17)}</a>
            <a class="btn btn-ghost btn-lg" href="#/proceso">${icon('sparkles', 18)}<span>Conocer el proceso</span></a>
          </div>
          <ul class="hero-stats" aria-label="Manía Graphics en cifras">
            <li><strong>${totalProducts || '22'}</strong><span>diseños en catálogo</span></li>
            <li><strong>${categories.length || '7'}</strong><span>categorías</span></li>
            <li><strong>7</strong><span>tipos de modelos 3D</span></li>
            <li><strong>100%</strong><span>hecho a tu medida</span></li>
          </ul>
        </div>
        <div class="hero-visual" aria-label="Muestra de productos personalizados Manía Graphics">
          <div class="hero-blob" aria-hidden="true"></div>
          ${heroTiles()}
          <div class="hero-float hero-float-3d">
            <span class="float-icon">${icon('cube', 18)}</span>
            <span>Modelos 3D interactivos<small>Gira, acerca y descubre</small></span>
          </div>
          <div class="hero-float hero-float-made">
            <span class="float-icon">${icon('heart', 18)}</span>
            <span>Hecho a tu medida<small>Tú lo imaginas, lo creamos</small></span>
          </div>
        </div>
      </div>
    </section>

    <section class="section-tight" aria-labelledby="home-categories-title">
      <div class="container">
        <div class="section-head">
          <div>
            <span class="eyebrow">Categorías</span>
            <h2 id="home-categories-title">Encuentra el detalle perfecto para regalar o consentirte</h2>
            <p>Siete líneas de productos, una misma obsesión: que cada pieza se sienta tuya.</p>
          </div>
          <a class="section-link" href="#/categorias">Ver todas las categorías ${icon('arrowRight', 16)}</a>
        </div>
        <div class="category-grid">${categoryHtml}</div>
      </div>
    </section>

    <section class="section" id="destacados" aria-labelledby="home-featured-title">
      <div class="container">
        <div class="section-head">
          <div>
            <span class="eyebrow">Favoritos de la casa</span>
            <h2 id="home-featured-title">Diseños que enamoran a primera vista</h2>
            <p>Abre cualquiera para verlo en 3D y cotizar tu versión personalizada.</p>
          </div>
          <a class="section-link" href="#/catalogo">Ver catálogo completo ${icon('arrowRight', 16)}</a>
        </div>
        <div class="grid-products" id="featured-grid">${skeletonCards(4)}</div>
      </div>
    </section>

    <section class="section-tight" aria-labelledby="home-values-title">
      <div class="container">
        <div class="section-head">
          <div>
            <span class="eyebrow">La experiencia Manía</span>
            <h2 id="home-values-title">Creamos contigo, no solo para ti</h2>
          </div>
        </div>
        <div class="value-grid">
          ${VALUES.map((value) => `
            <article class="value-card">
              <span class="value-icon">${icon(value.icon, 24)}</span>
              <h3>${esc(value.title)}</h3>
              <p>${esc(value.text)}</p>
            </article>`).join('')}
        </div>
      </div>
    </section>

    <section class="section" aria-labelledby="home-steps-title">
      <div class="container">
        <div class="section-head">
          <div>
            <span class="eyebrow">Así de fácil</span>
            <h2 id="home-steps-title">Tu idea lista en cuatro pasos</h2>
            <p>Un proceso claro, sin sorpresas y con acompañamiento en cada etapa.</p>
          </div>
          <a class="section-link" href="#/proceso">Ver el proceso completo ${icon('arrowRight', 16)}</a>
        </div>
        <div class="steps-grid">
          ${HOME_STEPS.map((step, index) => `
            <article class="step-card">
              <span class="step-number">${String(index + 1).padStart(2, '0')}</span>
              <h3>${esc(step.title)}</h3>
              <p>${esc(step.text)}</p>
            </article>`).join('')}
        </div>
      </div>
    </section>

    <section class="section-tight" aria-labelledby="home-cta-title">
      <div class="container">
        <div class="cta-band">
          <div>
            <h2 id="home-cta-title">¿Tienes una idea dando vueltas?</h2>
            <p>Elige tu producto favorito, cuéntanos cómo lo imaginas y recibe una cotización sin compromiso.</p>
          </div>
          <div class="cta-band-actions">
            <a class="btn btn-light btn-lg" href="#/catalogo">${icon('sparkles', 18)}<span>Quiero cotizar</span></a>
            <a class="btn btn-glass btn-lg" href="mailto:hola@maniagraphics.com">${icon('mail', 18)}<span>Escríbenos</span></a>
          </div>
        </div>
        <p class="muted" style="margin: 1rem 0 0; font-size: .84rem;">${esc(plural(totalProducts, 'producto disponible', 'productos disponibles'))} para personalizar.</p>
      </div>
    </section>`;

  loadFeatured(main.querySelector('#featured-grid'));
}
