const categories = [
  { name: 'Mugs', slug: 'mugs', description: 'Tazas y mugs personalizados con impresión de alta durabilidad.', icon: 'mug', color: '#7C3AED', sort_order: 1 },
  { name: 'Buzos', slug: 'buzos', description: 'Buzos y hoodies con estampados, bordados y tu estilo.', icon: 'hoodie', color: '#EC4899', sort_order: 2 },
  { name: 'Fotografías', slug: 'fotografias', description: 'Impresiones fotográficas, canvas y retratos ilustrados.', icon: 'photo', color: '#F59E0B', sort_order: 3 },
  { name: 'Calcomanías', slug: 'calcomanias', description: 'Stickers y vinilos troquelados resistentes al agua.', icon: 'sticker', color: '#14B8A6', sort_order: 4 },
  { name: 'Diseños para Motos', slug: 'motos', description: 'Kits gráficos, vinilos y diseños para motocicletas.', icon: 'moto', color: '#EF4444', sort_order: 5 },
  { name: 'Cuadros Personalizados', slug: 'cuadros', description: 'Cuadros en madera, acrílico y composiciones a medida.', icon: 'frame', color: '#0EA5E9', sort_order: 6 },
  { name: 'Diseños 3D', slug: 'disenos-3d', description: 'Llaveros, letreros y figuras impresas en 3D.', icon: 'cube', color: '#22C55E', sort_order: 7 }
];

const products = [
  {
    sku: 'MG-MUG-001', slug: 'taza-magica-lunar', name: 'Taza Mágica Lunar', category: 'mugs',
    description: 'Taza de cerámica inspirada en el cosmos: al servir una bebida caliente revela constelaciones y un brillo lunar. Ideal para regalos únicos.',
    price: 36000, stock: 18, color: 'Blanco perla', material: 'Cerámica', dimensions: '11 oz · 325 ml',
    image_url: '/assets/products/taza-magica-lunar.png', model_type: 'mug', model_color: '#f5f2ff', featured: 1, tags: 'mágica,galaxia,regalo'
  },
  {
    sku: 'MG-MUG-002', slug: 'mug-mania-personalizado', name: 'Mug Manía Personalizado', category: 'mugs',
    description: 'Tu foto, frase o logo impreso a todo color en un mug de cerámica AAA. La personalización se aprueba antes de producir.',
    price: 32000, stock: 25, color: 'Blanco', material: 'Cerámica AAA', dimensions: '11 oz · 325 ml',
    image_url: '/assets/products/mug-mania-personalizado.png', model_type: 'mug', model_color: '#ffffff', featured: 1, tags: 'personalizado,logo,regalo'
  },
  {
    sku: 'MG-MUG-003', slug: 'mug-corporativo-ejecutivo', name: 'Mug Corporativo Ejecutivo', category: 'mugs',
    description: 'Mug de acabado perlado con logo corporativo y caja individual. Perfecto para kits de bienvenida y eventos empresariales.',
    price: 38000, stock: 12, color: 'Perla', material: 'Cerámica premium', dimensions: '11 oz · 325 ml',
    image_url: '/assets/products/mug-corporativo-ejecutivo.png', model_type: 'mug', model_color: '#f2eee4', featured: 0, tags: 'empresas,logo,regalo corporativo'
  },
  {
    sku: 'MG-MUG-004', slug: 'mug-termico-acero', name: 'Mug Térmico de Acero', category: 'mugs',
    description: 'Mug térmico de acero inoxidable con doble pared que conserva la temperatura hasta por 6 horas. Personalización grabada o impresa.',
    price: 45000, stock: 9, color: 'Grafito', material: 'Acero inoxidable', dimensions: '14 oz · 420 ml',
    image_url: '/assets/products/mug-termico-acero.png', model_type: 'mug', model_color: '#3b4150', featured: 0, tags: 'térmico,aceros,oficina'
  },
  {
    sku: 'MG-BUZ-001', slug: 'buzo-oversize-mania', name: 'Buzo Oversize Manía', category: 'buzos',
    description: 'Buzo oversize en algodón perchado con estampado frontal de gran formato. Corte urbano y colores que no se destiñen.',
    price: 115000, stock: 14, color: 'Negro', material: 'Algodón perchado', dimensions: 'Tallas S a XXL',
    image_url: '/assets/products/buzo-oversize-mania.png', model_type: 'hoodie', model_color: '#252331', featured: 1, tags: 'oversize,urbano,algodón'
  },
  {
    sku: 'MG-BUZ-002', slug: 'hoodie-frases-bordadas', name: 'Hoodie Frases Bordadas', category: 'buzos',
    description: 'Hoodie en tono crema con bordado computarizado de frases y detalles botánicos. Acabado suave y resistente al lavado.',
    price: 125000, stock: 10, color: 'Crema', material: 'Franela premium', dimensions: 'Tallas S a XL',
    image_url: '/assets/products/hoodie-frases-bordadas.png', model_type: 'hoodie', model_color: '#efe3d0', featured: 0, tags: 'bordado,frases,premium'
  },
  {
    sku: 'MG-BUZ-003', slug: 'buzo-deportivo-neon', name: 'Buzo Deportivo Neón', category: 'buzos',
    description: 'Buzo deportivo con franjas neón reflectivas y diseño de alto contraste. Confeccionado en tela con protección UV.',
    price: 119000, stock: 8, color: 'Azul noche', material: 'Poliéster deportivo', dimensions: 'Tallas S a XXL',
    image_url: '/assets/products/buzo-deportivo-neon.png', model_type: 'hoodie', model_color: '#1d2749', featured: 0, tags: 'deportivo,neón,reflectivo'
  },
  {
    sku: 'MG-FOT-001', slug: 'foto-polaroid-retro', name: 'Foto Polaroid Retro', category: 'fotografias',
    description: 'Impresión tipo Polaroid con marco blanco clásico y acabado mate. Convierte tus recuerdos favoritos en objetos de colección.',
    price: 25000, stock: 40, color: 'Multicolor', material: 'Papel fotográfico', dimensions: '10 x 12 cm',
    image_url: '/assets/products/foto-polaroid-retro.png', model_type: 'photo', model_color: '#f4ecde', featured: 0, tags: 'recuerdos,polaroid,retro'
  },
  {
    sku: 'MG-FOT-002', slug: 'fotografia-canvas-30x40', name: 'Fotografía Canvas 30x40', category: 'fotografias',
    description: 'Impresión fine art sobre lienzo canvas con bastidor de madera. Colores vivos y textura de galería para tu pared.',
    price: 89000, stock: 7, color: 'Natural', material: 'Lienzo canvas', dimensions: '30 x 40 cm',
    image_url: '/assets/products/fotografia-canvas-30x40.png', model_type: 'photo', model_color: '#e9e1d2', featured: 0, tags: 'canvas,decoración,galería'
  },
  {
    sku: 'MG-FOT-003', slug: 'retrato-ilustrado-pop', name: 'Retrato Ilustrado Pop', category: 'fotografias',
    description: 'Tu retrato reinterpretado en ilustración pop art con paleta personalizable. Incluye archivo digital y dos impresiones.',
    price: 65000, stock: 6, color: 'Multicolor', material: 'Impresión fine art', dimensions: '20 x 30 cm',
    image_url: '/assets/products/retrato-ilustrado-pop.png', model_type: 'photo', model_color: '#f6e8f1', featured: 0, tags: 'ilustración,retrato,pop art'
  },
  {
    sku: 'MG-CAL-001', slug: 'sticker-pack-mania', name: 'Sticker Pack Manía', category: 'calcomanias',
    description: 'Pack de seis calcomanías troqueladas con diseños originales Manía Graphics. Vinilo laminado resistente al agua y al sol.',
    price: 12000, stock: 80, color: 'Multicolor', material: 'Vinilo laminado', dimensions: '6 unidades · 5 a 8 cm',
    image_url: '/assets/products/sticker-pack-mania.png', model_type: 'sticker', model_color: '#ffffff', featured: 1, tags: 'pack,sticker,original'
  },
  {
    sku: 'MG-CAL-002', slug: 'calcomania-holografica', name: 'Calcomanía Holográfica', category: 'calcomanias',
    description: 'Calcomanía con acabado holográfico iridiscente que cambia de color con la luz. Corte preciso y alta adherencia.',
    price: 9000, stock: 60, color: 'Iridiscente', material: 'Vinilo holográfico', dimensions: '7 x 7 cm',
    image_url: '/assets/products/calcomania-holografica.png', model_type: 'sticker', model_color: '#eeeaff', featured: 0, tags: 'holográfico,brillo,sticker'
  },
  {
    sku: 'MG-CAL-003', slug: 'vinilo-troquelado', name: 'Vinilo Troquelado', category: 'calcomanias',
    description: 'Vinilo troquelado a la medida de tu logo o ilustración, con laminado mate o brillante. Ideal para portátiles y termos.',
    price: 7000, stock: 100, color: 'Blanco', material: 'Vinilo troquelado', dimensions: 'Desde 5 cm',
    image_url: '/assets/products/vinilo-troquelado.png', model_type: 'sticker', model_color: '#fbfaf7', featured: 0, tags: 'logo,troquelado,vinilo'
  },
  {
    sku: 'MG-MOT-001', slug: 'kit-grafico-deportivo-r', name: 'Kit Gráfico Deportivo R', category: 'motos',
    description: 'Kit gráfico completo para moto deportiva: tanque, carenado y colín con diseño racing de alto impacto. Vinilo de fundición.',
    price: 180000, stock: 5, color: 'Rojo racing', material: 'Vinilo fundido', dimensions: 'Kit completo',
    image_url: '/assets/products/kit-grafico-deportivo-r.png', model_type: 'moto', model_color: '#d81e2c', featured: 1, tags: 'racing,kit,deportiva'
  },
  {
    sku: 'MG-MOT-002', slug: 'calcomania-tanque-racing', name: 'Calcomanía Tanque Racing', category: 'motos',
    description: 'Diseño de llamas y velocidad para el tanque de tu moto. Vinilo resistente a rayos UV y derrames de combustible.',
    price: 35000, stock: 22, color: 'Negro / Naranja', material: 'Vinilo UV', dimensions: '22 x 16 cm',
    image_url: '/assets/products/calcomania-tanque-racing.png', model_type: 'moto', model_color: '#23212b', featured: 0, tags: 'tanque,racing,llamas'
  },
  {
    sku: 'MG-MOT-003', slug: 'striping-neon-moto', name: 'Striping Neón Moto', category: 'motos',
    description: 'Líneas y franjas neón de alta visibilidad para carenado y rines. Aumenta la presencia de tu moto de día y de noche.',
    price: 42000, stock: 16, color: 'Neón / Carbono', material: 'Vinilo reflectivo', dimensions: 'Juego de 12 piezas',
    image_url: '/assets/products/striping-neon-moto.png', model_type: 'moto', model_color: '#2c2f3e', featured: 0, tags: 'neón,striping,reflectivo'
  },
  {
    sku: 'MG-CUA-001', slug: 'cuadro-acrilico-aurora', name: 'Cuadro Acrílico Aurora', category: 'cuadros',
    description: 'Cuadro impreso en acrílico de 3 mm con relieve visual y marco flotante. Una pieza luminosa que transforma cualquier espacio.',
    price: 145000, stock: 6, color: 'Marco madera clara', material: 'Acrílico + madera', dimensions: '40 x 50 cm',
    image_url: '/assets/products/cuadro-acrilico-aurora.png', model_type: 'frame', model_color: '#d7b28d', featured: 1, tags: 'acrílico,aurora,decoración'
  },
  {
    sku: 'MG-CUA-002', slug: 'cuadro-madera-frase', name: 'Cuadro Madera Frase', category: 'cuadros',
    description: 'Cuadro en madera nogal con frase calada y fondo de contraste. Fabricado a mano con acabado protector satinado.',
    price: 95000, stock: 9, color: 'Nogal', material: 'Madera MDF + nogal', dimensions: '30 x 40 cm',
    image_url: '/assets/products/cuadro-madera-frase.png', model_type: 'frame', model_color: '#7a4f33', featured: 0, tags: 'madera,frases,calado'
  },
  {
    sku: 'MG-CUA-003', slug: 'triptico-minimal', name: 'Tríptico Minimal', category: 'cuadros',
    description: 'Composición de tres paneles con formas orgánicas y paleta neutra. Se entrega listo para colgar con separadores incluidos.',
    price: 160000, stock: 4, color: 'Roble', material: 'Lienzo + marco roble', dimensions: '3 x 20 x 50 cm',
    image_url: '/assets/products/triptico-minimal.png', model_type: 'frame', model_color: '#c49b76', featured: 0, tags: 'tríptico,minimal,galería'
  },
  {
    sku: 'MG-3D-001', slug: 'llavero-3d-personalizado', name: 'Llavero 3D Personalizado', category: 'disenos-3d',
    description: 'Llavero impreso en 3D con tu nombre, logo o silueta favorita. Disponible en 12 colores y acabado mate o brillante.',
    price: 18000, stock: 50, color: 'Amarillo sol', material: 'PLA+', dimensions: '5 x 3 cm',
    image_url: '/assets/products/llavero-3d-personalizado.png', model_type: 'relief', model_color: '#ffcf5c', featured: 0, tags: 'llavero,3d,personalizado'
  },
  {
    sku: 'MG-3D-002', slug: 'letrero-neon-3d', name: 'Letrero Neón 3D', category: 'disenos-3d',
    description: 'Letrero decorativo con efecto neón y base impresa en 3D. Iluminación LED regulable con control remoto incluido.',
    price: 89000, stock: 8, color: 'Violeta neón', material: 'PLA + acrílico LED', dimensions: '25 x 12 cm',
    image_url: '/assets/products/letrero-neon-3d.png', model_type: 'relief', model_color: '#7c3aed', featured: 1, tags: 'letrero,neón,led'
  },
  {
    sku: 'MG-3D-003', slug: 'figura-low-poly', name: 'Figura Low Poly', category: 'disenos-3d',
    description: 'Figura decorativa low poly impresa en 3D con acabado facetado y pintura acrílica. Elige tu animal o personaje favorito.',
    price: 55000, stock: 11, color: 'Naranja', material: 'PLA+', dimensions: '12 cm de alto',
    image_url: '/assets/products/figura-low-poly.png', model_type: 'relief', model_color: '#ff8a3d', featured: 0, tags: 'figura,low poly,colección'
  }
];

const users = [
  {
    name: 'Manía Administrador', email: 'admin@maniagraphics.com', role: 'admin', phone: '+57 300 000 0001',
    password: process.env.MANIA_ADMIN_PASSWORD || 'Mania2026*'
  },
  {
    name: 'Laura Gestora', email: 'gestor@maniagraphics.com', role: 'gestor', phone: '+57 300 000 0002',
    password: process.env.MANIA_GESTOR_PASSWORD || 'Gestion2026*'
  }
];

const orders = [
  { code: 'MG-2026-0001', customer_name: 'Camila Rojas', customer_email: 'camila.rojas@example.com', customer_phone: '310 555 0123', product_sku: 'MG-MUG-001', quantity: 2, customization: 'Nombres Camila y Sofía en la constelación', notes: 'Entrega antes del 20 de junio', status: 'en_proceso' },
  { code: 'MG-2026-0002', customer_name: 'Andrés Pérez', customer_email: 'andres.perez@example.com', customer_phone: '311 555 0144', product_sku: 'MG-BUZ-001', quantity: 1, customization: 'Talla L, estampado frontal en blanco', notes: 'Recoger en punto físico', status: 'pendiente' },
  { code: 'MG-2026-0003', customer_name: 'Valentina Gómez', customer_email: 'valentina.gomez@example.com', customer_phone: '320 555 0198', product_sku: 'MG-CUA-001', quantity: 1, customization: 'Aurora en tonos violeta y turquesa', notes: '', status: 'listo' },
  { code: 'MG-2026-0004', customer_name: 'Julián Torres', customer_email: 'julian.torres@example.com', customer_phone: '315 555 0177', product_sku: 'MG-CAL-001', quantity: 5, customization: 'Packs para evento universitario', notes: 'Facturar a nombre de la universidad', status: 'entregado' },
  { code: 'MG-2026-0005', customer_name: 'Sofía Martínez', customer_email: 'sofia.martinez@example.com', customer_phone: '301 555 0166', product_sku: 'MG-MOT-001', quantity: 1, customization: 'Kit para Yamaha R3, número 27 en colín', notes: '', status: 'pendiente' }
];

module.exports = { categories, products, users, orders };
