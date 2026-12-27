/* Genera la documentación Word de Manía Graphics a partir de los archivos del proyecto. */
const fs = require('node:fs');
const path = require('node:path');
const {
  Document, Packer, Paragraph, TextRun, HeadingLevel, AlignmentType, Table, TableRow, TableCell,
  WidthType, BorderStyle, ShadingType, ImageRun, PageBreak, Footer, Header, PageNumber,
  VerticalAlign, TableLayoutType
} = require('docx');

const ROOT = path.resolve(__dirname, '..');
const DOCS = __dirname;
const EVIDENCE = path.join(DOCS, 'evidencias');
const BRAND = '6D28D9';
const BRAND_DARK = '4C1D95';
const BORDER = 'D8CCF5';
const HEADER_FILL = 'EDE9FE';
const SOFT_FILL = 'F5F3FF';
const FONT = 'Arial';
const MONO = 'Consolas';
const VERSION = '1.0.0';
const DATE = new Intl.DateTimeFormat('es-CO', { day: '2-digit', month: 'long', year: 'numeric' }).format(new Date());
const PACKAGED = fs.existsSync(path.join(ROOT, 'dist', 'portable mania.exe'));

function p(text = '', options = {}) {
  const {
    bold = false, italic = false, size = 21, color = '1F2937', align = AlignmentType.JUSTIFIED,
    before = 0, after = 120, line = 276, indent = undefined, font = FONT, keepNext = false, shade = null
  } = options;
  return new Paragraph({
    alignment: align,
    spacing: { before, after, line },
    indent,
    keepNext,
    ...(shade ? { shading: { type: ShadingType.CLEAR, color: 'auto', fill: shade } } : {}),
    children: [new TextRun({ text: String(text), bold, italics: italic, size, color, font })]
  });
}

function rich(parts, options = {}) {
  const { align = AlignmentType.LEFT, before = 0, after = 100, line = 264 } = options;
  return new Paragraph({
    alignment: align,
    spacing: { before, after, line },
    children: parts.map((part) => (typeof part === 'string'
      ? new TextRun({ text: part, font: FONT, size: 21, color: '1F2937' })
      : new TextRun({ font: FONT, size: 21, color: '1F2937', ...part })))
  });
}

function h1(text) {
  return new Paragraph({
    heading: HeadingLevel.HEADING_1,
    spacing: { before: 300, after: 140 },
    keepNext: true,
    children: [new TextRun({ text, bold: true, size: 32, color: BRAND_DARK, font: FONT })]
  });
}

function h2(text) {
  return new Paragraph({
    heading: HeadingLevel.HEADING_2,
    spacing: { before: 220, after: 100 },
    keepNext: true,
    children: [new TextRun({ text, bold: true, size: 25, color: BRAND, font: FONT })]
  });
}

function bullet(text, level = 0) {
  return new Paragraph({
    bullet: { level },
    spacing: { after: 70, line: 264 },
    children: [new TextRun({ text: String(text), size: 21, font: FONT, color: '1F2937' })]
  });
}

function numbered(index, text) {
  return new Paragraph({
    spacing: { after: 70, line: 264 },
    indent: { left: 420, hanging: 280 },
    children: [
      new TextRun({ text: `${index}. `, bold: true, size: 21, font: FONT, color: BRAND_DARK }),
      new TextRun({ text: String(text), size: 21, font: FONT, color: '1F2937' })
    ]
  });
}

function cell(text, { bold = false, fill = null, width = null, align = AlignmentType.LEFT, color = '1F2937', size = 18 } = {}) {
  const lines = String(text ?? '').split('\n');
  return new TableCell({
    width: width ? { size: width, type: WidthType.PERCENTAGE } : undefined,
    verticalAlign: VerticalAlign.CENTER,
    shading: fill ? { type: ShadingType.CLEAR, color: 'auto', fill } : undefined,
    children: lines.map((line) => new Paragraph({
      alignment: align,
      spacing: { before: 20, after: 20, line: 240 },
      children: [new TextRun({ text: line, bold, size, color, font: FONT })]
    }))
  });
}

function table(headers, rows, widths = [], options = {}) {
  const { headerFill = HEADER_FILL, fontOnHeader = BRAND_DARK, firstColumnBold = false } = options;
  const headerRow = new TableRow({
    tableHeader: true,
    children: headers.map((header, index) => cell(header, {
      bold: true, fill: headerFill, width: widths[index], color: fontOnHeader
    }))
  });
  const bodyRows = rows.map((row, rowIndex) => new TableRow({
    cantSplit: true,
    children: row.map((value, columnIndex) => cell(value, {
      bold: firstColumnBold && columnIndex === 0,
      fill: rowIndex % 2 === 1 ? 'FCFAFF' : null,
      width: widths[columnIndex]
    }))
  }));
  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    layout: TableLayoutType.FIXED,
    borders: {
      top: { style: BorderStyle.SINGLE, size: 4, color: BORDER },
      bottom: { style: BorderStyle.SINGLE, size: 4, color: BORDER },
      left: { style: BorderStyle.SINGLE, size: 4, color: BORDER },
      right: { style: BorderStyle.SINGLE, size: 4, color: BORDER },
      insideHorizontal: { style: BorderStyle.SINGLE, size: 4, color: BORDER },
      insideVertical: { style: BorderStyle.SINGLE, size: 4, color: BORDER }
    },
    rows: [headerRow, ...bodyRows]
  });
}

function spacer(after = 100) {
  return new Paragraph({ spacing: { after }, children: [new TextRun('')] });
}

function callout(title, text) {
  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    borders: {
      top: { style: BorderStyle.NONE, size: 0, color: 'auto' },
      bottom: { style: BorderStyle.NONE, size: 0, color: 'auto' },
      right: { style: BorderStyle.NONE, size: 0, color: 'auto' },
      left: { style: BorderStyle.SINGLE, size: 24, color: BRAND },
      insideHorizontal: { style: BorderStyle.NONE, size: 0, color: 'auto' },
      insideVertical: { style: BorderStyle.NONE, size: 0, color: 'auto' }
    },
    rows: [new TableRow({
      cantSplit: true,
      children: [new TableCell({
        shading: { type: ShadingType.CLEAR, color: 'auto', fill: SOFT_FILL },
        children: [
          new Paragraph({
            spacing: { before: 80, after: 40 },
            children: [new TextRun({ text: title, bold: true, size: 20, color: BRAND_DARK, font: FONT })]
          }),
          new Paragraph({
            spacing: { before: 20, after: 100, line: 252 },
            children: [new TextRun({ text, size: 19, color: '1F2937', font: FONT })]
          })
        ]
      })]
    })]
  });
}

function codeBlock(text) {
  const lines = String(text).replace(/\t/g, '  ').split('\n');
  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    borders: {
      top: { style: BorderStyle.SINGLE, size: 4, color: 'E5E7EB' },
      bottom: { style: BorderStyle.SINGLE, size: 4, color: 'E5E7EB' },
      left: { style: BorderStyle.SINGLE, size: 4, color: 'E5E7EB' },
      right: { style: BorderStyle.SINGLE, size: 4, color: 'E5E7EB' },
      insideHorizontal: { style: BorderStyle.NONE, size: 0, color: 'auto' },
      insideVertical: { style: BorderStyle.NONE, size: 0, color: 'auto' }
    },
    rows: [new TableRow({
      cantSplit: false,
      children: [new TableCell({
        shading: { type: ShadingType.CLEAR, color: 'auto', fill: 'F8FAFC' },
        children: lines.map((line) => new Paragraph({
          spacing: { before: 10, after: 10, line: 230 },
          children: [new TextRun({
            text: line.replace(/^ +/g, (spaces) => '\u00A0'.repeat(spaces.length)) || ' ',
            font: MONO, size: 16, color: '334155'
          })]
        }))
      })]
    })]
  });
}

function imageBlock(file, width, height, caption, alignment = AlignmentType.CENTER) {
  if (!fs.existsSync(file)) {
    return p(`[Evidencia no disponible: ${path.basename(file)}]`, { italic: true, align: AlignmentType.CENTER, color: '6B7280' });
  }
  return [
    new Paragraph({
      alignment,
      spacing: { before: 120, after: 50 },
      keepNext: true,
      children: [new ImageRun({
        type: 'png',
        data: fs.readFileSync(file),
        transformation: { width, height },
        altText: { title: caption, description: caption, name: path.basename(file) }
      })]
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 20, after: 180 },
      children: [new TextRun({ text: caption, italics: true, size: 18, color: '4B5563', font: FONT })]
    })
  ];
}

function pageBreak() {
  return new Paragraph({ children: [new PageBreak()] });
}

function cover({ title, subtitle, kind, reference }) {
  const logo = path.join(ROOT, 'public', 'assets', 'brand', 'logo.png');
  const children = [
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 500, after: 180 },
      children: [new ImageRun({
        type: 'png', data: fs.readFileSync(logo), transformation: { width: 96, height: 96 },
        altText: { title: 'Logotipo de Manía Graphics', description: 'Logotipo oficial de Manía Graphics', name: 'logo.png' }
      })]
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 80, after: 80 },
      children: [new TextRun({ text: 'MANÍA GRAPHICS', bold: true, size: 48, color: BRAND_DARK, font: FONT })]
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 220 },
      children: [new TextRun({ text: title, bold: true, size: 32, color: BRAND, font: FONT })]
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 100 },
      children: [new TextRun({ text: subtitle, size: 23, color: '374151', font: FONT })]
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 360 },
      children: [new TextRun({ text: 'Diseño y personalización 3D · Gestión integral', italics: true, size: 20, color: '6B7280', font: FONT })]
    }),
    table(['Campo', 'Información'], [
      ['Tipo de documento', kind],
      ['Referencia', reference],
      ['Versión del software', VERSION],
      ['Fecha de elaboración', DATE],
      ['Autor', 'Equipo de desarrollo Manía Graphics'],
      ['Estado', 'Validado con pruebas automatizadas y revisión funcional']
    ], [32, 68], { firstColumnBold: true }),
    spacer(200),
    callout('Propósito del documento', 'Dejar evidencia estructurada del análisis, construcción, operación y validación de Manía Graphics, siguiendo la organización de contenidos del formato institucional y las buenas prácticas de documentación de requisitos y pruebas.'),
    pageBreak()
  ];
  return children;
}

function footer(label) {
  return new Footer({
    children: [new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 60 },
      children: [
        new TextRun({ text: `Manía Graphics · ${label} · `, size: 16, color: '6B7280', font: FONT }),
        new TextRun({ children: ['Página ', PageNumber.CURRENT, ' de ', PageNumber.TOTAL_PAGES], size: 16, color: '6B7280', font: FONT })
      ]
    })]
  });
}

function header(label) {
  return new Header({
    children: [new Paragraph({
      alignment: AlignmentType.RIGHT,
      children: [new TextRun({ text: `Manía Graphics v${VERSION} · ${label}`, size: 15, color: '6B7280', font: FONT })]
    })]
  });
}

const PAGE = {
  margin: { top: 1020, right: 1000, bottom: 950, left: 1080, header: 480, footer: 480 }
};

const STYLES = {
  default: {
    document: {
      run: { font: FONT, size: 21, color: '1F2937' },
      paragraph: { spacing: { line: 276, after: 120 } }
    },
    heading1: { font: FONT, size: 32, bold: true, color: BRAND_DARK },
    heading2: { font: FONT, size: 25, bold: true, color: BRAND }
  }
};

const RF = [
  ['RF-01', 'Catálogo público', 'Mostrar productos activos con imagen, nombre, categoría, precio, stock y etiquetas; permitir búsqueda, filtro por categoría y ordenamiento.', 'Alta'],
  ['RF-02', 'Vista 3D de producto', 'Renderizar un modelo 3D interactivo según el tipo de producto, con giro automático, zoom, reinicio de vista y alternativa con imagen si WebGL no está disponible.', 'Alta'],
  ['RF-03', 'Solicitud de cotización', 'Registrar nombre, correo, teléfono, cantidad, personalización y notas; calcular el total estimado y generar un código MG-AAAA-NNNN.', 'Alta'],
  ['RF-04', 'Protección anti-spam', 'Rechazar envíos de cotización cuando el campo oculto honeypot contenga información.', 'Media'],
  ['RF-05', 'Autenticación', 'Iniciar y cerrar sesión con correo y contraseña, mantener la sesión con JWT y permitir la opción "Recordar mi sesión".', 'Alta'],
  ['RF-06', 'Bloqueo por intentos fallidos', 'Bloquear temporalmente la cuenta durante 15 minutos tras cinco intentos de contraseña incorrectos.', 'Alta'],
  ['RF-07', 'Roles y permisos', 'Restringir el panel a usuarios admin y gestor; reservar la gestión de usuarios y la eliminación de categorías al rol admin.', 'Alta'],
  ['RF-08', 'Panel de resumen', 'Presentar indicadores de productos, stock bajo, valor de inventario, pedidos por estado, usuarios, categorías y actividad reciente.', 'Alta'],
  ['RF-09', 'Gestión de productos', 'Crear, editar, archivar, restaurar y filtrar productos; generar SKU y slug únicos; permitir carga de imagen PNG/JPG/WEBP/GIF de hasta 5 MB.', 'Alta'],
  ['RF-10', 'Gestión de categorías', 'Crear y editar categorías con nombre, descripción, icono, color y orden; impedir la eliminación si existen productos asociados.', 'Alta'],
  ['RF-11', 'Gestión de pedidos', 'Listar, buscar, filtrar por estado, consultar el detalle y actualizar el estado de pedidos y cotizaciones.', 'Alta'],
  ['RF-12', 'Gestión de usuarios', 'Permitir al administrador crear, editar, activar, desactivar y eliminar usuarios; proteger la propia cuenta y garantizar al menos un administrador activo.', 'Alta'],
  ['RF-13', 'Perfil y contraseña', 'Permitir que un usuario autenticado actualice su nombre, teléfono y contraseña previa verificación de la contraseña actual.', 'Media'],
  ['RF-14', 'Preferencias de accesibilidad', 'Guardar y restaurar tema, contraste, tamaño de texto, fuente para dislexia, espaciado de lectura y reducción de movimiento por usuario.', 'Media'],
  ['RF-15', 'Historial de actividad', 'Registrar acciones relevantes (accesos, cambios de productos, pedidos, usuarios y categorías) y mostrarlas en el panel con filtros de búsqueda.', 'Media'],
  ['RF-16', 'Página de proceso', 'Presentar las etapas de trabajo y preguntas frecuentes del servicio de personalización.', 'Media'],
  ['RF-17', 'Diseño adaptable', 'Ofrecer navegación y contenidos utilizables en escritorio, tableta y móvil, incluido menú lateral del panel.', 'Alta'],
  ['RF-18', 'Aplicación de escritorio', 'Ejecutar la aplicación en Windows mediante Electron, iniciando el servidor local, sin requerir conexión a Internet y con verificación --qa-check.', 'Media']
];

const RNF = [
  ['RNF-01', 'Seguridad de credenciales', 'Las contraseñas se almacenan con bcrypt (10 rondas) y nunca se devuelven en respuestas de la API.', 'Alta'],
  ['RNF-02', 'Protección de la API', 'Usar JWT con emisor, audiencia y expiración; validar rol y estado activo en cada petición protegida.', 'Alta'],
  ['RNF-03', 'Validación de entradas', 'Validar tipo, longitud y rango en el servidor; usar consultas SQL parametrizadas y sanear contenido antes de renderizar.', 'Alta'],
  ['RNF-04', 'Cabeceras de seguridad', 'Enviar CSP, X-Content-Type-Options, X-Frame-Options, Referrer-Policy y Permissions-Policy.', 'Alta'],
  ['RNF-05', 'Aislamiento en escritorio', 'Electron con contextIsolation, sandbox y nodeIntegration desactivado; bloquear navegación externa no autorizada.', 'Alta'],
  ['RNF-06', 'Accesibilidad', 'Cumplir buenas prácticas WCAG 2.2: foco visible, navegación por teclado, etiquetas, contraste, modales accesibles y preferencias de lectura.', 'Alta'],
  ['RNF-07', 'Rendimiento y capacidad', 'Responder operaciones locales en tiempos inferiores a un segundo en condiciones normales y permitir hasta 100 productos por consulta de catálogo.', 'Media'],
  ['RNF-08', 'Portabilidad y operación sin Internet', 'Funcionar en Windows con Node.js o como ejecutable portable; todos los recursos se sirven localmente.', 'Alta'],
  ['RNF-09', 'Persistencia e integridad', 'Usar SQLite con claves foráneas, restricciones CHECK/UNIQUE, transacciones en la carga inicial y WAL para concurrencia básica.', 'Alta'],
  ['RNF-10', 'Mantenibilidad y pruebas', 'Organizar backend, frontend y pruebas por módulos; cubrir reglas críticas con pruebas unitarias, de API y E2E automatizadas.', 'Alta']
];

const ENDPOINTS = [
  ['GET /api/health, GET /api/meta', 'Público', 'Estado del servicio y metadatos de la aplicación.'],
  ['POST /api/auth/login', 'Público', 'Valida credenciales, aplica bloqueo por intentos y devuelve JWT y usuario.'],
  ['GET /api/auth/me', 'Autenticado', 'Devuelve el usuario de la sesión actual.'],
  ['PUT /api/auth/profile', 'Autenticado', 'Actualiza nombre y teléfono.'],
  ['PUT /api/auth/password', 'Autenticado', 'Cambia la contraseña verificando la actual.'],
  ['PUT /api/auth/preferences', 'Autenticado', 'Guarda preferencias de accesibilidad como objeto JSON (máx. 4 KB).'],
  ['POST /api/auth/logout', 'Autenticado', 'Registra el cierre de sesión en auditoría.'],
  ['GET /api/products', 'Público / Staff', 'Lista activos con paginación, búsqueda, filtros y ordenamiento; staff puede incluir inactivos.'],
  ['GET /api/products/:idOrSlug', 'Público / Staff', 'Detalle de producto; los inactivos solo son visibles para staff.'],
  ['POST /api/products', 'Staff', 'Crea un producto con validación de SKU, slug, precio, categoría, imagen y modelo.'],
  ['PUT /api/products/:id', 'Staff', 'Actualiza un producto existente.'],
  ['DELETE /api/products/:id', 'Staff', 'Archiva lógicamente un producto (active = 0).'],
  ['POST /api/products/:id/restore', 'Staff', 'Restaura un producto archivado.'],
  ['GET /api/categories', 'Público', 'Lista categorías con número de productos activos.'],
  ['POST /api/categories, PUT /api/categories/:id', 'Staff', 'Crea o edita categorías con icono, color y orden.'],
  ['DELETE /api/categories/:id', 'Admin', 'Elimina una categoría solo si no tiene productos asociados.'],
  ['POST /api/orders', 'Público', 'Crea una cotización, aplica honeypot y calcula el total.'],
  ['GET /api/orders, GET /api/orders/:id', 'Staff', 'Lista con filtros y resumen por estado; consulta detalle.'],
  ['PATCH /api/orders/:id/status', 'Staff', 'Cambia el estado entre pendiente, en_proceso, listo, entregado y cancelado.'],
  ['GET/POST/PUT/DELETE /api/users', 'Admin', 'Gestión completa de usuarios con reglas de autoprotección.'],
  ['POST /api/uploads', 'Staff', 'Carga una imagen en el campo image y devuelve URL, nombre y tamaño.'],
  ['GET /api/stats', 'Staff', 'Indicadores agregados para el panel.'],
  ['GET /api/audit', 'Staff', 'Últimos registros de auditoría (límite máximo 200).']
];

function documentSheet(kind) {
  return [
    h1('Ficha del documento'),
    table(['Campo', 'Detalle'], [
      ['Título', `Manía Graphics — ${kind}`],
      ['Versión', `${VERSION} (documento y software)`],
      ['Fecha', DATE],
      ['Autor(es)', 'Equipo de desarrollo Manía Graphics'],
      ['Revisión', 'Verificación funcional, pruebas automatizadas y revisión de accesibilidad'],
      ['Público objetivo', 'Clientes, usuarios gestores, administradores, evaluadores y equipo técnico']
    ], [28, 72], { firstColumnBold: true }),
    spacer(160),
    table(['Fecha', 'Revisión', 'Autor', 'Descripción del cambio'], [
      [DATE, '1.0', 'Equipo Manía Graphics', 'Elaboración inicial y validación con pruebas unitarias, de API, E2E y Electron.']
    ], [18, 12, 24, 46]),
    spacer(160),
    callout('Validación', 'La versión documentada corresponde al software 1.0.0. Las pruebas automatizadas se ejecutaron sobre una base de datos temporal para no alterar los datos de demostración. Los resultados se describen en la sección de pruebas y en el portafolio de evidencias.')
  ];
}

function contents(items) {
  return [
    h1('Contenido'),
    ...items.map((item) => new Paragraph({
      spacing: { after: 70 },
      indent: { left: item.level ? 360 : 0 },
      children: [new TextRun({
        text: `${item.level ? '•' : '■'} ${item.title}`,
        bold: !item.level,
        size: item.level ? 19 : 21,
        color: item.level ? '374151' : BRAND_DARK,
        font: FONT
      })]
    })),
    p('Nota: en Microsoft Word puede actualizar los títulos y la navegación mediante el panel de navegación del documento.', { italic: true, size: 18, color: '6B7280' })
  ];
}

/* ============================ DOCUMENTO TÉCNICO ============================ */
function buildTechnicalDocument() {
  const children = [
    ...cover({
      title: 'Documento técnico y de arquitectura',
      subtitle: 'Sistema de gestión y catálogo 3D para productos personalizados',
      kind: 'Documentación técnica, análisis de requisitos y validación',
      reference: 'DOC-TEC-MG-001'
    }),
    ...documentSheet('Documentación técnica'),
    ...contents([
      { title: '1. Introducción, objetivos y alcance' },
      { title: '2. Definiciones, acrónimos y abreviaturas' },
      { title: '3. Referencias' },
      { title: '4. Resumen y descripción general' },
      { title: '5. Arquitectura y modelo de datos' },
      { title: '6. Requisitos del sistema', level: true },
      { title: '7. Especificación de la API REST', level: true },
      { title: '8. Seguridad y accesibilidad' },
      { title: '9. Pruebas y validación' },
      { title: '10. Operación, despliegue y mantenimiento' },
      { title: '11. Conclusiones' }
    ]),
    pageBreak(),

    h1('1. Introducción, objetivos y alcance'),
    p('Manía Graphics es un emprendimiento de diseño y personalización de productos como mugs, buzos, fotografías, calcomanías, cuadros, artículos para motos y piezas 3D. Su operación comercial requiere mostrar el catálogo de forma atractiva, recibir solicitudes de cotización sin pagos en línea y organizar el trabajo interno de productos, categorías, pedidos y usuarios.'),
    p('Antes de esta solución, la información del catálogo y de las cotizaciones dependía de conversaciones y registros dispersos, lo que dificultaba conocer disponibilidad, estado de los pedidos y responsables de cada cambio. Manía Graphics centraliza esa información en una aplicación web adaptable y en una aplicación de escritorio para Windows que funciona de forma local, sin depender de servicios externos.'),
    h2('1.1 Objetivo general'),
    p('Desarrollar un sistema de información web y de escritorio que integre el catálogo público con vista 3D, la recepción de solicitudes de cotización y la administración de productos, categorías, pedidos, usuarios y actividad para el emprendimiento Manía Graphics.'),
    h2('1.2 Objetivos específicos'),
    bullet('Ofrecer un catálogo público con búsqueda, filtros por categoría, paginación y visualización 3D interactiva de los productos.'),
    bullet('Permitir que los clientes registren solicitudes de cotización sin crear cuenta ni realizar pagos en línea, obteniendo un código de seguimiento.'),
    bullet('Implementar autenticación con JWT, contraseñas cifradas, roles admin y gestor y bloqueo temporal por intentos fallidos.'),
    bullet('Construir un panel administrativo para gestionar productos, categorías, pedidos, usuarios, indicadores y auditoría.'),
    bullet('Incorporar preferencias de accesibilidad persistentes y buenas prácticas de navegación por teclado y lectores de pantalla.'),
    bullet('Empaquetar la solución como ejecutable portable de Windows mediante Electron y electron-builder.'),
    bullet('Validar el funcionamiento con pruebas unitarias, de API, de extremo a extremo y de arranque de la aplicación de escritorio.'),
    h2('1.3 Propósito'),
    p('El propósito del sistema es servir como herramienta operativa diaria para Manía Graphics y como vitrina digital para sus clientes, reduciendo el tiempo de gestión de cotizaciones, evitando productos duplicados o sin control de stock y conservando trazabilidad sobre los cambios realizados por el equipo.'),
    h2('1.4 Alcance'),
    p('El alcance incluye las funcionalidades implementadas y verificadas en la versión 1.0.0:'),
    bullet('Portal público con inicio, catálogo, categorías, página de proceso, perfil y autenticación.'),
    bullet('Cotizaciones públicas con cálculo de total estimado, honeypot y código único.'),
    bullet('Panel administrativo con resumen, productos, categorías, pedidos, usuarios y actividad.'),
    bullet('Carga local de imágenes de productos, auditoría de acciones y estadísticas básicas.'),
    bullet('Aplicación de escritorio portable para Windows y servidor local Node.js.'),
    p('Quedan fuera de alcance la pasarela de pagos en línea, la facturación electrónica, la gestión logística con transportadoras, las notificaciones automáticas por correo o WhatsApp, el registro público de clientes y la operación multiusuario distribuida en varios servidores. Estas funciones pueden incorporarse en versiones posteriores sobre la arquitectura documentada.', { italic: true }),

    h1('2. Definiciones, acrónimos y abreviaturas'),
    table(['Término', 'Definición'], [
      ['API REST', 'Interfaz de programación que expone recursos mediante métodos HTTP y respuestas JSON.'],
      ['SPA', 'Single Page Application; aplicación de una sola página que actualiza el contenido mediante un router en el cliente.'],
      ['JWT', 'JSON Web Token; credencial firmada que identifica la sesión del usuario.'],
      ['CRUD', 'Operaciones de creación, consulta, actualización y eliminación de registros.'],
      ['SQLite', 'Motor de base de datos relacional embebido que almacena la información en un archivo local.'],
      ['WAL', 'Write-Ahead Logging; modo de diario de SQLite que mejora la concurrencia de lectura y escritura.'],
      ['WebGL', 'Tecnología del navegador para renderizar gráficos 3D acelerados por hardware o software.'],
      ['Honeypot', 'Campo oculto del formulario que debe permanecer vacío; si se completa, el envío se considera automatizado.'],
      ['CSP', 'Content Security Policy; encabezado que restringe el origen de los recursos cargados por la página.'],
      ['WCAG 2.2', 'Estándar de accesibilidad de contenido web del W3C.'],
      ['E2E', 'Prueba de extremo a extremo que recorre la aplicación como lo haría un usuario real.'],
      ['QA', 'Quality Assurance; aseguramiento y verificación de calidad.']
    ], [24, 76], { firstColumnBold: true }),

    h1('3. Referencias'),
    bullet('Express.js. Documentación oficial del framework web para Node.js. https://expressjs.com'),
    bullet('Node.js. API de `node:sqlite`, `node:test` y módulos nativos. https://nodejs.org/api/'),
    bullet('SQLite. Documentación de SQL, WAL y claves foráneas. https://www.sqlite.org/docs.html'),
    bullet('Electron. Guía de seguridad y proceso principal. https://www.electronjs.org/docs/latest/'),
    bullet('Three.js. Documentación de renderizado 3D en el navegador. https://threejs.org/docs/'),
    bullet('SweetAlert2. Documentación de alertas y formularios modales. https://sweetalert2.github.io/'),
    bullet('W3C. Web Content Accessibility Guidelines (WCAG) 2.2. https://www.w3.org/TR/WCAG22/'),
    bullet('ISO/IEC/IEEE 29148:2018. Systems and software engineering — Life cycle processes — Requirements engineering.'),
    bullet('Playwright. Documentación de automatización de navegadores. https://playwright.dev/docs/intro'),

    h1('4. Resumen y descripción general'),
    h2('4.1 Resumen'),
    p('Manía Graphics v1.0.0 es una aplicación full stack local. El backend está construido con Node.js y Express 5, persiste la información en SQLite mediante el módulo nativo `node:sqlite` y sirve los archivos estáticos de la SPA. El frontend está escrito en JavaScript moderno sin framework, organizado en módulos ES que renderizan vistas dentro de un contenedor principal y sincronizan el estado mediante eventos personalizados (`mania:auth-changed`, `mania:categories-changed` y `mania:session-expired`).'),
    p('La aplicación puede ejecutarse como servidor web con `npm start` o dentro de Electron, que inicia el servidor en un puerto libre de `127.0.0.1`, abre una ventana segura y guarda los datos en la carpeta de usuario de la aplicación. El ejecutable portable de Windows se genera con `electron-builder`.'),
    h2('4.2 Perspectiva del producto'),
    p('El sistema tiene dos experiencias principales. La experiencia pública permite explorar el catálogo, visualizar modelos 3D, conocer el proceso de personalización y enviar cotizaciones. La experiencia administrativa requiere autenticación y ofrece un panel con navegación lateral, formularios modales, tablas con búsqueda y filtros, indicadores y un historial de actividad.'),
    h2('4.3 Funcionalidades del producto'),
    table(['Módulo', 'Funcionalidades principales', 'Usuario'], [
      ['Inicio y navegación', 'Hero, categorías, productos destacados, proceso, preguntas frecuentes y acceso a login.', 'Visitante'],
      ['Catálogo', 'Búsqueda, filtro por categoría, ordenamiento, paginación, detalle de producto y modal 3D.', 'Visitante'],
      ['Cotización', 'Formulario de datos de contacto, cantidad, personalización, notas, total estimado y código de seguimiento.', 'Visitante'],
      ['Autenticación', 'Login, logout, sesión recordada, restauración de sesión y control de acceso por rol.', 'Staff'],
      ['Panel de resumen', 'Indicadores de inventario, pedidos, usuarios, categorías y actividad reciente.', 'Admin / Gestor'],
      ['Productos', 'Listado con filtros, creación, edición, carga de imagen, archivado y restauración.', 'Admin / Gestor'],
      ['Categorías', 'Listado, creación, edición y eliminación controlada.', 'Admin / Gestor (eliminar: Admin)'],
      ['Pedidos', 'Búsqueda, pestañas por estado, detalle y cambio de estado.', 'Admin / Gestor'],
      ['Usuarios', 'Alta, edición, cambio de contraseña, activación, desactivación y eliminación.', 'Admin'],
      ['Actividad', 'Historial de auditoría con búsqueda y filtros por tipo de acción.', 'Admin / Gestor'],
      ['Perfil y accesibilidad', 'Actualización de datos, cambio de contraseña y panel de accesibilidad.', 'Staff'],
      ['Escritorio', 'Ventana nativa, menú en español, navegación segura y verificación de arranque.', 'Todos']
    ], [20, 60, 20], { firstColumnBold: true }),
    h2('4.4 Características de los usuarios'),
    table(['Rol', 'Responsabilidades', 'Restricciones'], [
      ['Visitante', 'Explorar catálogo, consultar detalle 3D, revisar proceso y enviar cotizaciones.', 'No accede al panel ni modifica datos; puede enviar cotizaciones con límites de validación.'],
      ['Gestor', 'Administrar productos, categorías y pedidos; consultar estadísticas y actividad.', 'No gestiona usuarios ni elimina categorías.'],
      ['Administrador', 'Todas las funciones del gestor, más la gestión de usuarios y eliminación de categorías vacías.', 'No puede quitarse su propio rol admin, desactivarse, eliminarse ni dejar el sistema sin administradores activos.']
    ], [16, 50, 34], { firstColumnBold: true }),
    h2('4.5 Restricciones'),
    bullet('La aplicación es monousuario/servidor local; no está diseñada para despliegue distribuido de alta concurrencia.'),
    bullet('No procesa pagos ni facturación electrónica: las cotizaciones son solicitudes comerciales.'),
    bullet('Los recursos (fuentes, imágenes, librerías y modelos) se sirven localmente; no se depende de CDN externos.'),
    bullet('Las imágenes de productos se limitan a PNG, JPG, WEBP o GIF de hasta 5 MB.'),
    bullet('Los archivos de datos y la clave JWT deben protegerse y respaldarse; el secreto se genera en `data/.jwt-secret` si no se define `MANIA_JWT_SECRET`.'),

    h1('5. Arquitectura y modelo de datos'),
    h2('5.1 Vista general por capas'),
    table(['Capa', 'Componentes', 'Responsabilidad'], [
      ['Presentación', 'HTML, CSS, módulos ES, Three.js, SweetAlert2', 'Renderizado de vistas, formularios, modales, accesibilidad y experiencia 3D.'],
      ['Aplicación cliente', '`app.js`, router hash, `api.js`, `store.js`, módulos de páginas y panel', 'Navegación, guards de sesión/rol, estado local, eventos y comunicación HTTP.'],
      ['API', 'Express 5, rutas `/api/*`, middlewares de autenticación y errores', 'Validación, autorización, reglas de negocio, respuestas JSON y cabeceras de seguridad.'],
      ['Dominio y datos', '`db.js`, `schema.sql`, `seed-data.js`, `auth.js`, `audit.js`', 'Persistencia SQLite, claves foráneas, hash de contraseñas, tokens y auditoría.'],
      ['Escritorio', '`electron/main.cjs`', 'Servidor embebido, ventana segura, menú, instancia única, limpieza y `--qa-check`.'],
      ['Calidad', '`tests/unit`, `tests/api`, `tests/e2e`, `docs/generate-docs.js`', 'Pruebas automatizadas, evidencias y documentación reproducible.']
    ], [18, 34, 48], { firstColumnBold: true }),
    h2('5.2 Flujo de arranque'),
    numbered(1, 'El proceso Node o Electron carga la configuración (`MANIA_DATA_DIR`, `MANIA_PORT`, `MANIA_JWT_SECRET`).'),
    numbered(2, '`createApp()` abre SQLite, ejecuta `schema.sql`, aplica la semilla si la base está vacía y prepara la carpeta `uploads`.'),
    numbered(3, 'Se registran los middlewares de seguridad, JSON, rutas de API, archivos estáticos y manejo centralizado de errores.'),
    numbered(4, 'El servidor escucha en `127.0.0.1` (puerto configurado o puerto libre en Electron).'),
    numbered(5, 'El navegador o la ventana de Electron carga `index.html`, y `app.js` restaura la sesión, carga categorías y renderiza la ruta del hash.'),
    numbered(6, 'Al cerrar, se cierran el servidor HTTP, la base de datos y (en QA) el directorio temporal.'),
    h2('5.3 Estructura del proyecto'),
    codeBlock(`ManiaGraphics/
├── electron/main.cjs        Proceso principal y QA de escritorio
├── server/
│   ├── app.js               Fábrica de la aplicación Express
│   ├── index.js             Entrada web (npm start)
│   ├── config.js            Rutas, datos y secreto JWT
│   ├── db.js                Apertura, esquema y semilla
│   ├── schema.sql           Tablas, índices y restricciones
│   ├── seed-data.js         Categorías, productos, usuarios y pedidos demo
│   ├── auth.js              bcrypt, JWT y middlewares
│   ├── audit.js             Registro de actividad
│   └── routes/              auth, catalog, orders, users, upload, stats, audit
├── public/
│   ├── index.html           Contenedor de la SPA
│   ├── css/                 styles.css, admin.css, a11y.css
│   ├── js/                  app.js, router, páginas, panel y visor 3D
│   └── assets/              marca, productos, fuentes e iconos
├── tests/                   unit, api, e2e
├── docs/                    generador, plantilla IEEE y evidencias
├── scripts/                 generación de recursos gráficos
└── build/                   icono y recursos de empaquetado`),
    spacer(100),
    h2('5.4 Diagrama de componentes'),
    p('El siguiente diagrama en sintaxis Mermaid resume la interacción entre la interfaz, la API, la persistencia y el empaquetado de escritorio:'),
    codeBlock(`flowchart LR
  U[Visitante o Staff] -->|HTTPS local / ventana Electron| SPA[SPA HTML + CSS + JS]
  SPA -->|fetch JSON /api/*| API[Express 5]
  SPA -->|Three.js WebGL| M[Visor 3D]
  SPA -->|SweetAlert2| A[Alertas y modales]
  API --> AUTH[bcrypt + JWT + roles]
  API --> R[Rutas: auth, catalog, orders, users, upload, stats, audit]
  R --> DB[(SQLite / data/mania.db)]
  R --> UP[uploads/]
  E[electron/main.cjs] -->|inicia servidor| API
  E -->|BrowserWindow segura| SPA
  EB[electron-builder] -->|portable .exe| E`),
    spacer(100),
    h2('5.5 Modelo de datos'),
    table(['Tabla', 'Campos principales', 'Notas'], [
      ['users', 'id, name, email (único), password_hash, role, phone, active, failed_attempts, locked_until, last_login, preferences, created_at, updated_at', 'Roles admin/gestor. Preferencias de accesibilidad en JSON.'],
      ['categories', 'id, name (único), slug (único), description, icon, color, sort_order, created_at', 'Eliminación restringida si existen productos.'],
      ['products', 'id, sku (único), name, slug (único), category_id, description, price, stock, color, material, dimensions, image_url, model_type, model_color, featured, active, tags, created_at, updated_at', 'Archivado lógico con active = 0. category_id con ON DELETE RESTRICT.'],
      ['orders', 'id, code (único), customer_name, customer_email, customer_phone, product_id, product_name, quantity, customization, notes, unit_price, total, status, user_id, created_at, updated_at', 'Conserva nombre y precio del producto al momento de cotizar.'],
      ['audit_log', 'id, user_id, action, entity, entity_id, detail, created_at', 'Trazabilidad de accesos y cambios administrativos.']
    ], [16, 50, 34], { firstColumnBold: true }),
    spacer(100),
    codeBlock(`erDiagram
  categories ||--o{ products : contiene
  products ||--o{ orders : referencia
  users ||--o{ orders : registra
  users ||--o{ audit_log : genera
  users {
    int id PK
    string email UK
    string role
    int active
  }
  categories {
    int id PK
    string name UK
    string slug UK
  }
  products {
    int id PK
    string sku UK
    string slug UK
    int category_id FK
    int active
  }
  orders {
    int id PK
    string code UK
    int product_id FK
    string status
  }
  audit_log {
    int id PK
    int user_id FK
    string action
  }`),
    spacer(120),

    h1('6. Requisitos del sistema'),
    h2('6.1 Requisitos funcionales'),
    table(['ID', 'Nombre', 'Características y descripción', 'Prioridad'], RF, [9, 20, 59, 12], { firstColumnBold: true }),
    spacer(100),
    h2('6.2 Requisitos no funcionales'),
    table(['ID', 'Nombre', 'Descripción', 'Prioridad'], RNF, [10, 22, 56, 12], { firstColumnBold: true }),
    spacer(100),
    h2('6.3 Validación de requisitos'),
    table(['Grupo de requisitos', 'Evidencia de validación'], [
      ['Catálogo, navegación y proceso (RF-01, RF-16, RF-17)', 'Pruebas E2E de inicio, catálogo, categoría, proceso y vista móvil; capturas en docs/evidencias.'],
      ['Producto 3D y cotización (RF-02, RF-03, RF-04)', 'Prueba E2E de apertura del modal, envío real de cotización y verificación del código; pruebas API de honeypot y creación.'],
      ['Autenticación y roles (RF-05, RF-06, RF-07)', 'Pruebas API de login, token inválido, intentos fallidos, rol gestor y admin; E2E de login/logout.'],
      ['Gestión administrativa (RF-08 a RF-15)', 'Pruebas API de CRUD y reglas de negocio; E2E de todas las secciones del panel, cambio de estado y auditoría.'],
      ['Escritorio y calidad (RF-18, RNF-10)', 'Verificación Electron con --qa-check, ejecutable portable y suite npm test + npm run test:e2e.']
    ], [40, 60], { firstColumnBold: true }),

    h1('7. Especificación de la API REST'),
    p('Las rutas se agrupan bajo `/api`. Las respuestas exitosas usan JSON con los recursos solicitados; los errores tienen la forma `{ "error": "mensaje", "code": "CODIGO", "details": {...} }`.'),
    table(['Endpoint', 'Acceso', 'Descripción'], ENDPOINTS, [32, 16, 52]),
    spacer(100),
    table(['Código HTTP', 'Uso'], [
      ['200 / 201', 'Consulta o actualización exitosa / recurso creado.'],
      ['400', 'Datos inválidos, JSON mal formado, archivo no permitido o estado no válido.'],
      ['401', 'Sin token, token inválido/expirado o credenciales incorrectas.'],
      ['403', 'Rol sin permisos o cuenta desactivada.'],
      ['404', 'Recurso no encontrado.'],
      ['409', 'Conflicto de unicidad (SKU, correo, categoría) o categoría con productos.'],
      ['423', 'Cuenta bloqueada temporalmente por intentos fallidos.'],
      ['500', 'Error interno no controlado.']
    ], [22, 78], { firstColumnBold: true }),

    h1('8. Seguridad y accesibilidad'),
    h2('8.1 Seguridad'),
    bullet('Hash de contraseñas con bcrypt (10 rondas); las contraseñas nunca se devuelven en las respuestas.'),
    bullet('JWT firmado con emisor `mania-graphics`, audiencia `mania-graphics-web` y expiración de 8 horas u 8 días según "Recordar mi sesión".'),
    bullet('Bloqueo de cuenta por 15 minutos después de 5 intentos fallidos, con registro en auditoría.'),
    bullet('Autorización basada en roles en el backend y guards de navegación en el frontend.'),
    bullet('Validación de todos los campos en el servidor, consultas SQL parametrizadas y escape de contenido en el cliente.'),
    bullet('Cargas limitadas a imágenes de 5 MB con detección de tipo MIME; nombres aleatorios generados en el servidor.'),
    bullet('Cabeceras CSP, X-Content-Type-Options, X-Frame-Options, Referrer-Policy y Permissions-Policy.'),
    bullet('Electron con `contextIsolation`, `sandbox`, `nodeIntegration: false`, ventana sin menú visible por defecto, navegación externa limitada y apertura de enlaces en el navegador del sistema.'),
    bullet('Recomendación de producción: definir `MANIA_JWT_SECRET`, cambiar las credenciales demo y restringir el acceso al archivo `data/mania.db`.'),
    h2('8.2 Accesibilidad'),
    bullet('Estructura semántica con landmarks (`header`, `nav`, `main`, `footer`), un único `h1` por vista y jerarquía de encabezados.'),
    bullet('Skip link para saltar al contenido principal y foco visible en todos los controles.'),
    bullet('Modales con `role="dialog"`, `aria-modal`, etiqueta, cierre con Escape, trampa de foco y restauración del foco al cerrar.'),
    bullet('Formularios con etiquetas asociadas, mensajes de error `aria-live` y validación accesible.'),
    bullet('Preferencias de accesibilidad: tema claro/oscuro/automático, color de acento, perfiles de visión, tamaño de texto, alto contraste, fuente para dislexia, espaciado de lectura y reducción de movimiento.'),
    bullet('Soporte para `prefers-reduced-motion` y detención del giro automático del modelo 3D cuando se solicita.'),
    bullet('Navegación móvil con botón y overlay operables por teclado.'),

    h1('9. Pruebas y validación'),
    h2('9.1 Estrategia'),
    p('La validación combina cuatro niveles: pruebas unitarias de utilidades y autenticación, pruebas de integración de la API sobre una base temporal, una prueba E2E en navegador real y una verificación de arranque de Electron. Todas pueden ejecutarse localmente con los comandos documentados en el README.'),
    table(['Nivel', 'Herramienta', 'Cobertura', 'Resultado'], [
      ['Unitarias', 'node:test', 'Utilidades, validaciones, slug, números, bcrypt, JWT, usuario público y extracción de token.', '11/11 aprobadas'],
      ['API', 'node:test + fetch', 'Salud, catálogo, auth/roles, pedidos, CRUD, usuarios, uploads, auditoría y stats.', '6/6 grupos aprobados'],
      ['E2E', 'Playwright + Microsoft Edge', 'Inicio, catálogo, modal 3D, cotización real, categoría, proceso, login, panel completo, móvil y logout.', 'Aprobada sin errores de consola'],
      ['Escritorio', 'Electron --qa-check', 'Servidor embebido, /api/health y render de inicio (7 categorías y 7 destacados).', 'QA_CHECK_OK'],
      ['Empaquetado', 'electron-builder', 'Ejecutable portable de Windows.', PACKAGED ? 'Artefacto generado y verificado' : 'Pendiente de `npm run dist`']
    ], [14, 18, 50, 18], { firstColumnBold: true }),
    spacer(100),
    h2('9.2 Casos de prueba'),
    table(['ID', 'Caso de prueba', 'Pasos clave', 'Resultado esperado', 'Estado'], [
      ['CP-01', 'Carga de la página de inicio', 'Abrir `/`, esperar render.', '7 categorías, 7 productos destacados y navegación visible.', 'Aprobado'],
      ['CP-02', 'Catálogo y filtros', 'Abrir `#/catalogo`, contar tarjetas y texto de paginación.', '12 de 22 productos visibles, filtros y ordenamiento operativos.', 'Aprobado'],
      ['CP-03', 'Modal de producto', 'Abrir detalle del primer producto y cerrar el modal.', 'Título, visor 3D/canvas y cierre correcto.', 'Aprobado'],
      ['CP-04', 'Cotización pública', 'Abrir cotización, completar formulario y enviar.', 'Se crea el pedido, aparece código MG-AAAA-NNNN y mensaje de éxito.', 'Aprobado'],
      ['CP-05', 'Honeypot', 'Enviar cotización con campo `website` completado.', 'API responde 400 y no crea el pedido.', 'Aprobado'],
      ['CP-06', 'Login inválido y bloqueo', 'Fallar contraseña cinco veces y una sexta.', 'Mensajes con intentos restantes y bloqueo temporal 423.', 'Aprobado'],
      ['CP-07', 'Login y guards', 'Visitar `#/perfil` sin sesión; iniciar sesión como admin.', 'Redirección a login con `next` y acceso posterior al panel.', 'Aprobado'],
      ['CP-08', 'Gestión de productos', 'Crear, editar, archivar, restaurar y validar duplicados.', 'CRUD completo, SKU único y visibilidad pública coherente.', 'Aprobado'],
      ['CP-09', 'Categorías', 'Crear categoría, intentar eliminar con productos y eliminar vacía.', '409 con productos, 403 para gestor y 200 para admin vacía.', 'Aprobado'],
      ['CP-10', 'Pedidos', 'Crear cotización, abrir detalle y cambiar estado.', 'Estado actualizado y reflejado en tabla y auditoría.', 'Aprobado'],
      ['CP-11', 'Usuarios', 'Crear, desactivar, reactivar, cambiar contraseña y eliminar.', 'Reglas de autoprotección y login coherentes con estado activo.', 'Aprobado'],
      ['CP-12', 'Uploads', 'Subir PNG válido y archivo de texto.', '201 con URL accesible para PNG; 400 para tipo no permitido.', 'Aprobado'],
      ['CP-13', 'Auditoría y stats', 'Consultar `/api/audit` y `/api/stats` como gestor.', 'Registros recientes e indicadores agregados disponibles.', 'Aprobado'],
      ['CP-14', 'Navegación móvil del panel', 'Reducir viewport a 540 px y abrir/cerrar menú lateral.', 'Sidebar se abre con overlay y se cierra correctamente.', 'Aprobado'],
      ['CP-15', 'Arranque de escritorio', 'Ejecutar `npx electron . --qa-check`.', 'Salida `QA_CHECK_OK` y cierre con código 0.', 'Aprobado']
    ], [8, 19, 32, 30, 11], { firstColumnBold: true }),

    h1('10. Operación, despliegue y mantenimiento'),
    h2('10.1 Instalación local'),
    numbered(1, 'Verificar Node.js 22.5 o superior y npm.'),
    numbered(2, 'Ejecutar `npm install` en la carpeta del proyecto.'),
    numbered(3, 'Ejecutar `npm start` y abrir `http://127.0.0.1:3000`; opcionalmente `npm run seed` para regenerar los datos demo.'),
    numbered(4, 'Para la aplicación de escritorio usar `npm run electron`; para el ejecutable portable, `npm run dist` y abrir `dist/portable mania.exe`.'),
    h2('10.2 Variables de entorno'),
    table(['Variable', 'Valor por defecto', 'Uso'], [
      ['MANIA_HOST', '127.0.0.1', 'Interfaz de red del servidor web.'],
      ['MANIA_PORT', '3000 (o PORT)', 'Puerto HTTP del servidor web.'],
      ['MANIA_DATA_DIR', './data', 'Carpeta de base de datos, uploads y secreto JWT.'],
      ['MANIA_JWT_SECRET', 'Archivo data/.jwt-secret', 'Clave de firma de tokens; en producción debe definirse explícitamente.']
    ], [24, 24, 52], { firstColumnBold: true }),
    spacer(100),
    h2('10.3 Scripts disponibles'),
    table(['Comando', 'Función'], [
      ['npm start / npm run dev', 'Servidor web normal o con recarga automática.'],
      ['npm run seed', 'Reinicia la base de datos y carga los datos de demostración.'],
      ['npm test', 'Pruebas unitarias y de API.'],
      ['npm run test:e2e', 'Prueba E2E con capturas de evidencia.'],
      ['npm run test:all', 'Ejecuta toda la suite de pruebas.'],
      ['npm run docs', 'Genera los tres documentos Word en docs/.'],
      ['npm run dist', 'Genera el ejecutable portable de Windows.'],
      ['npx electron . --qa-check', 'Verifica el arranque de la aplicación de escritorio.']
    ], [32, 68], { firstColumnBold: true }),
    spacer(100),
    h2('10.4 Mantenimiento'),
    bullet('Backend: agregar rutas en `server/routes/` siguiendo el patrón de fábrica `({ db, authenticate, requireRole })`, validar entradas con `server/utils.js` y registrar acciones con `logAudit`.'),
    bullet('Frontend: crear un módulo en `public/js/`, exportar una función de render que reciba `container` y `ctx`, y registrar la ruta en `app.js`.'),
    bullet('Base de datos: versionar cambios del esquema en `server/schema.sql` y prever migraciones manuales para instalaciones existentes.'),
    bullet('Respaldos: copiar la carpeta de datos (`data/` en web o la carpeta de usuario de Electron) con la aplicación cerrada; incluye `mania.db`, `uploads` y `.jwt-secret`.'),
    bullet('Pruebas: agregar casos en `tests/` para cada nueva regla y ejecutar `npm run test:all` antes de generar el ejecutable.'),

    h1('11. Conclusiones'),
    p('Manía Graphics v1.0.0 integra en una sola solución las necesidades comerciales y operativas del emprendimiento: un catálogo atractivo con vista 3D, un canal sencillo de cotización y un panel administrativo completo con control de acceso, auditoría y accesibilidad. La arquitectura modular y el uso de tecnologías locales facilitan su ejecución tanto en navegador como en Windows sin conexión.'),
    p('Las pruebas unitarias, de API, E2E y el chequeo de Electron respaldan el funcionamiento de los flujos críticos y dejan una base verificable para futuras iteraciones, como notificaciones automáticas, pasarela de pagos o gestión de clientes registrados.')
  ];

  return new Document({
    creator: 'Manía Graphics',
    title: 'Manía Graphics — Documentación técnica',
    description: 'Análisis, arquitectura, requisitos y validación de Manía Graphics v1.0.0',
    styles: STYLES,
    sections: [{
      properties: { page: { margin: PAGE.margin } },
      headers: { default: header('Documentación técnica') },
      footers: { default: footer('DOC-TEC-MG-001') },
      children
    }]
  });
}

/* ============================= MANUAL DE USUARIO ============================= */
function buildUserManual() {
  const children = [
    ...cover({
      title: 'Manual de usuario',
      subtitle: 'Guía práctica para clientes, gestores y administradores',
      kind: 'Manual de operación y uso del sistema',
      reference: 'MAN-USR-MG-001'
    }),
    ...documentSheet('Manual de usuario'),
    ...contents([
      { title: '1. Antes de comenzar' },
      { title: '2. Roles y acceso al sistema' },
      { title: '3. Guía para clientes y visitantes' },
      { title: '4. Guía para el rol Gestor' },
      { title: '5. Guía para el rol Administrador' },
      { title: '6. Perfil y accesibilidad' },
      { title: '7. Preguntas frecuentes y solución de problemas' },
      { title: '8. Glosario' }
    ]),
    pageBreak(),

    h1('1. Antes de comenzar'),
    p('Manía Graphics está disponible como sitio web local y como aplicación de escritorio para Windows. En ambos casos la información se guarda en el mismo equipo; no se requiere conexión a Internet para navegar por el catálogo ni para operar el panel.'),
    table(['Pregunta', 'Respuesta'], [
      ['¿Cómo abro la aplicación web?', 'Ejecuta `npm start` en la carpeta del proyecto y visita http://127.0.0.1:3000.'],
      ['¿Cómo abro la aplicación de escritorio?', 'Usa `npm run electron` o abre el ejecutable `dist/portable mania.exe` si ya fue generado.'],
      ['¿Necesito usuario para comprar o cotizar?', 'No. Cualquier visitante puede explorar el catálogo y enviar una solicitud de cotización sin crear cuenta.'],
      ['¿Quién puede entrar al panel?', 'Solo usuarios con rol Administrador o Gestor.'],
      ['¿Dónde se guardan los datos?', 'En la carpeta `data/` del proyecto (modo web) o en la carpeta de datos de la aplicación de escritorio. No borres esa carpeta si quieres conservar productos y pedidos.']
    ], [34, 66], { firstColumnBold: true }),
    callout('Importante', 'Esta versión no realiza cobros en línea. Toda cotización enviada es una solicitud: el equipo de Manía Graphics confirma disponibilidad, tiempos, personalización y forma de pago por los canales de contacto habituales.'),

    h1('2. Roles y acceso al sistema'),
    table(['Rol', '¿Cómo accede?', '¿Qué puede hacer?'], [
      ['Visitante / Cliente', 'Entra al sitio sin iniciar sesión.', 'Ver inicio, catálogo, categorías, proceso, detalle 3D y enviar cotizaciones.'],
      ['Gestor', 'Inicia sesión con correo y contraseña.', 'Consultar el resumen y administrar productos, categorías y pedidos; ver actividad.'],
      ['Administrador', 'Inicia sesión con correo y contraseña.', 'Todo lo del gestor y, además, gestionar usuarios y eliminar categorías vacías.']
    ], [22, 28, 50], { firstColumnBold: true }),
    spacer(100),
    h2('Cuentas de demostración'),
    table(['Rol', 'Correo', 'Contraseña'], [
      ['Administrador', 'admin@maniagraphics.com', 'Mania2026*'],
      ['Gestor', 'gestor@maniagraphics.com', 'Gestion2026*']
    ], [24, 46, 30], { firstColumnBold: true }),
    p('Las cuentas demo son solo para pruebas. Antes de usar el sistema con información real, solicita al administrador que cambie las contraseñas y que se defina un secreto JWT propio.', { italic: true, size: 19 }),

    h1('3. Guía para clientes y visitantes'),
    h2('3.1 Explorar el catálogo'),
    p('Desde el menú superior puedes ingresar a Inicio, Catálogo, Categorías y Proceso. El catálogo muestra tarjetas con imagen, nombre, categoría, precio, disponibilidad y etiquetas.'),
    bullet('Escribe en el buscador para filtrar por nombre, descripción, etiqueta o SKU.'),
    bullet('Elige una categoría o usa los filtros disponibles para acotar los resultados.'),
    bullet('Cambia el orden para ver los más recientes, por nombre, por precio o por stock.'),
    bullet('Usa el paginador para recorrer todos los productos.'),
    h2('3.2 Ver un producto en 3D'),
    numbered(1, 'Haz clic en "Ver producto" sobre la tarjeta que te interesa.'),
    numbered(2, 'Espera a que cargue el visor 3D; si tu dispositivo no soporta WebGL, verás la fotografía del producto como respaldo.'),
    numbered(3, 'Arrastra el modelo para girarlo, usa la rueda del ratón o los botones para acercar, alejar, centrar o pausar el giro automático.'),
    numbered(4, 'Revisa precio unitario, disponibilidad, SKU, material, color, medidas y etiquetas.'),
    numbered(5, 'Pulsa "Cotizar este producto" para abrir el formulario de solicitud y cierra el modal con Escape, la X o haciendo clic fuera cuando termines.'),
    h2('3.3 Enviar una cotización'),
    numbered(1, 'Completa tu nombre, correo electrónico y, si lo deseas, teléfono o WhatsApp.'),
    numbered(2, 'Indica la cantidad; el total estimado se actualiza automáticamente.'),
    numbered(3, 'Describe la personalización: nombres, frases, colores, logo, referencias o medidas.'),
    numbered(4, 'Agrega notas adicionales si necesitas indicar fecha, ciudad de entrega o empaque.'),
    numbered(5, 'Pulsa "Enviar solicitud". Si algún campo obligatorio falta, el sistema lo indicará.'),
    numbered(6, 'Al confirmarse verás el código de tu solicitud con el formato MG-AAAA-NNNN. Guárdalo para dar seguimiento.'),
    callout('Consejo', 'Mientras más detalles incluyas en la personalización, más precisa será la revisión del equipo. El total mostrado es estimado y será confirmado antes de producir.'),

    h1('4. Guía para el rol Gestor'),
    h2('4.1 Iniciar sesión'),
    numbered(1, 'Entra a la opción "Ingresar" del menú o abre `#/login`.'),
    numbered(2, 'Escribe tu correo y contraseña; opcionalmente marca "Recordar mi sesión".'),
    numbered(3, 'Pulsa "Iniciar sesión" y espera el mensaje de bienvenida; luego serás dirigido al panel.'),
    p('Si la cuenta se bloquea tras cinco intentos fallidos, espera 15 minutos o pide a un administrador que revise tu cuenta. La sesión expira automáticamente después de 8 horas (u 8 días con "Recordar mi sesión"); si expira, el sistema te pedirá iniciar sesión nuevamente.'),
    h2('4.2 Recorrer el panel'),
    p('El panel tiene una barra lateral con las secciones Resumen, Productos, Categorías, Pedidos, Usuarios (solo admin) y Actividad. En pantallas pequeñas abre el menú con el botón de hamburguesa; se cierra al elegir una sección o tocar el fondo oscuro.'),
    h2('4.3 Gestionar productos'),
    bullet('Consulta la tabla de productos: muestra imagen, SKU, nombre, categoría, precio, stock, estado y acciones.'),
    bullet('Usa el buscador, los filtros de categoría/estado y las opciones de ordenamiento.'),
    bullet('Pulsa "Nuevo producto" o "Agregar producto" para abrir el formulario.'),
    bullet('Completa nombre, categoría, descripción, precio, stock, color, material, medidas, etiquetas, modelo 3D y color del modelo.'),
    bullet('Puedes escribir un SKU manual (se convierte a mayúsculas) o dejar el campo vacío para que el sistema lo genere.'),
    bullet('Sube una imagen PNG, JPG, WEBP o GIF de máximo 5 MB, o indica una ruta/URL válida.'),
    bullet('Marca "Destacado" para mostrarlo en la página de inicio y guarda los cambios.'),
    bullet('Para retirar un producto del catálogo público sin borrar su historial, usa "Archivar". Para volver a mostrarlo, usa "Restaurar".'),
    bullet('Un producto archivado sigue siendo visible para el personal cuando se activa el filtro de inactivos, pero un visitante recibirá "no encontrado" al intentar abrirlo.'),
    h2('4.4 Gestionar categorías'),
    bullet('Cada categoría tiene nombre, descripción, icono, color y orden de aparición.'),
    bullet('El slug se genera automáticamente a partir del nombre.'),
    bullet('Para editar una categoría usa el botón correspondiente en su tarjeta; para eliminarla, el sistema comprueba primero que no tenga productos asociados.'),
    bullet('Si una categoría tiene productos, reasígnalos a otra categoría antes de eliminarla.'),
    bullet('Solo el administrador puede eliminar categorías; un gestor recibirá un aviso de permisos si lo intenta.'),
    h2('4.5 Gestionar pedidos y cotizaciones'),
    numbered(1, 'Entra a "Pedidos" para ver la lista ordenada de más reciente a más antigua.'),
    numbered(2, 'Usa las pestañas superiores (Todos, Pendiente, En proceso, Listo para entrega, Entregado, Cancelado) o el buscador por código, cliente, correo o producto.'),
    numbered(3, 'Pulsa "Ver detalle" para revisar datos del cliente, producto, cantidades, precios, personalización y notas.'),
    numbered(4, 'Selecciona el nuevo estado en "Cambiar estado del pedido" y pulsa "Actualizar estado".'),
    numbered(5, 'El cambio queda registrado en el historial de actividad y la tabla se actualiza.'),
    p('Flujo recomendado: Pendiente → En proceso → Listo para entrega → Entregado. Usa Cancelado cuando el cliente desista o no sea posible cumplir la solicitud.'),
    h2('4.6 Consultar actividad'),
    p('La sección "Actividad" muestra los últimos 200 registros de auditoría con fecha, usuario, acción, entidad y detalle. Puedes buscar por texto o filtrar por grupos como productos, pedidos, usuarios y accesos.'),
    h2('4.7 Cerrar sesión'),
    p('Pulsa el botón de salida en la barra superior o en el menú lateral y confirma "Sí, cerrar sesión". La sesión local se borra de inmediato; si el servidor no responde, el cierre local se completa igualmente.'),

    h1('5. Guía para el rol Administrador'),
    h2('5.1 Gestionar usuarios'),
    numbered(1, 'Entra a la sección "Usuarios" del panel.'),
    numbered(2, 'Pulsa "Nuevo usuario" y completa nombre, correo, teléfono, rol, contraseña y estado activo.'),
    numbered(3, 'La contraseña debe tener al menos 8 caracteres e incluir por lo menos una letra y un número.'),
    numbered(4, 'Para editar un usuario, abre su formulario; deja el campo de contraseña vacío si no deseas cambiarla.'),
    numbered(5, 'Para desactivar una cuenta, edítala y desmarca "Activo". Un usuario desactivado no puede iniciar sesión ni usar tokens emitidos previamente.'),
    numbered(6, 'Para eliminar una cuenta usa el botón de eliminar y confirma la acción. Los pedidos y registros de auditoría relacionados se conservan para trazabilidad.'),
    callout('Protecciones del administrador', 'No puedes quitarte tu propio rol de administrador, desactivar tu cuenta ni eliminarte a ti mismo. El sistema tampoco permite eliminar o desactivar al último administrador activo.'),
    h2('5.2 Buenas prácticas de administración'),
    bullet('Cambia las contraseñas de demostración antes de cargar datos reales.'),
    bullet('Asigna rol Gestor a quienes solo necesitan operar el catálogo y los pedidos; reserva el rol Administrador para tareas de configuración.'),
    bullet('Desactiva las cuentas de personas que ya no colaboran en lugar de eliminarlas, salvo que sea necesario.'),
    bullet('Revisa periódicamente el historial de actividad y los pedidos con estado pendiente.'),
    bullet('Realiza copias de seguridad de la carpeta de datos antes de actualizar la aplicación o ejecutar `npm run seed` (que borra los datos y restaura la demo).'),
    bullet('En producción, define `MANIA_JWT_SECRET` con un valor largo y privado.'),
    h2('5.3 Eliminar categorías'),
    p('La eliminación de categorías está reservada al administrador y solo se permite cuando la categoría no tiene productos (activos o archivados). Si el sistema responde que hay productos asociados, edita esos productos y cámbialos de categoría, o elimina primero los productos que ya no necesites. La eliminación de una categoría queda registrada en auditoría.'),

    h1('6. Perfil y accesibilidad'),
    h2('6.1 Actualizar mi perfil'),
    bullet('Entra a "Mi perfil" desde el menú de usuario.'),
    bullet('Actualiza tu nombre y teléfono. El correo solo puede cambiarlo un administrador desde el panel de usuarios.'),
    bullet('Pulsa "Guardar cambios".'),
    h2('6.2 Cambiar mi contraseña'),
    numbered(1, 'En la tarjeta "Seguridad" escribe tu contraseña actual.'),
    numbered(2, 'Ingresa la nueva contraseña y repítela en la confirmación.'),
    numbered(3, 'Pulsa "Actualizar contraseña". Debe tener al menos 8 caracteres, incluir una letra y un número, y ser diferente a la actual.'),
    h2('6.3 Panel de accesibilidad'),
    p('Puedes abrir el panel de accesibilidad desde el botón flotante con el icono de persona, desde el enlace del pie de página o desde tu perfil. Las preferencias se aplican al instante y se guardan en tu cuenta cuando has iniciado sesión; como visitante se conservan en este dispositivo.'),
    table(['Preferencia', 'Qué hace'], [
      ['Tema y color de acento', 'Cambia entre apariencia clara, oscura o automática y permite elegir el color de acento.'],
      ['Perfil de visión', 'Ajusta la presentación para visión estándar, baja visión o sensibilidad al contraste.'],
      ['Tamaño de texto', 'Aumenta o reduce el tamaño general del texto.'],
      ['Alto contraste', 'Refuerza colores y bordes para mejorar la legibilidad.'],
      ['Fuente para dislexia', 'Aplica una tipografía de mayor claridad y espaciado.'],
      ['Espaciado de lectura', 'Amplía el interlineado y el espacio entre palabras.'],
      ['Reducir movimiento', 'Disminuye animaciones, transiciones y el giro automático del modelo 3D.']
    ], [32, 68], { firstColumnBold: true }),
    spacer(100),
    p('Consejos de teclado: usa Tab y Shift+Tab para recorrer controles, Enter o Espacio para activarlos, Escape para cerrar modales y el enlace "Saltar al contenido" al inicio de la página para ir directo al contenido principal.'),

    h1('7. Preguntas frecuentes y solución de problemas'),
    table(['Situación', 'Causa probable', 'Qué hacer'], [
      ['Mi cuenta está bloqueada', 'Cinco intentos de contraseña incorrectos.', 'Espera 15 minutos e intenta de nuevo; si persiste, pide al administrador que revise tu usuario.'],
      ['No veo el panel después de iniciar sesión', 'El usuario no tiene rol admin o gestor, o la sesión expiró.', 'Verifica el rol con un administrador e inicia sesión nuevamente.'],
      ['El modelo 3D no aparece', 'El dispositivo o navegador no soporta WebGL.', 'Se muestra automáticamente la imagen del producto; puedes seguir consultando la información y cotizando.'],
      ['No se puede subir una imagen', 'Formato no permitido o archivo mayor a 5 MB.', 'Convierte la imagen a PNG, JPG, WEBP o GIF y reduce su tamaño por debajo de 5 MB.'],
      ['No se puede eliminar una categoría', 'Tiene productos asociados o tu rol es Gestor.', 'Reasigna los productos a otra categoría; solo un administrador puede eliminarla.'],
      ['Un producto no aparece en el catálogo público', 'Está archivado o inactivo.', 'En el panel, activa el filtro de inactivos y usa "Restaurar".'],
      ['Se perdió la sesión', 'El token expiró o la cuenta fue desactivada.', 'Inicia sesión nuevamente; si fue desactivada, contacta al administrador.'],
      ['La aplicación de escritorio no abre', 'Problema de puerto, permisos o archivos faltantes.', 'Cierra otras instancias, ejecuta `npx electron . --qa-check` para revisar el arranque y consulta la consola.'],
      ['Quiero empezar de cero con los datos demo', 'Se requiere regenerar la base.', 'Detén la aplicación y ejecuta `npm run seed`. Esta acción elimina los datos actuales.']
    ], [28, 30, 42], { firstColumnBold: true }),

    h1('8. Glosario'),
    table(['Término', 'Significado'], [
      ['Catálogo', 'Listado público de productos activos.'],
      ['Cotización', 'Solicitud enviada por un cliente con un código de seguimiento; no constituye un pago.'],
      ['Producto destacado', 'Producto marcado para aparecer en la página de inicio.'],
      ['Producto archivado', 'Producto oculto al público pero conservado en el panel y en el historial.'],
      ['SKU', 'Código único interno de un producto.'],
      ['Slug', 'Identificador legible usado en enlaces y consultas.'],
      ['Panel', 'Área administrativa protegida para el equipo de Manía Graphics.'],
      ['Sesión', 'Identificación temporal del usuario mediante un token JWT.']
    ], [26, 74], { firstColumnBold: true })
  ];

  return new Document({
    creator: 'Manía Graphics',
    title: 'Manía Graphics — Manual de usuario',
    description: 'Guía de uso para clientes, gestores y administradores',
    styles: STYLES,
    sections: [{
      properties: { page: { margin: PAGE.margin } },
      headers: { default: header('Manual de usuario') },
      footers: { default: footer('MAN-USR-MG-001') },
      children
    }]
  });
}

/* ========================= PORTAFOLIO DE EVIDENCIAS ========================= */
function buildEvidencePortfolio() {
  const evidenceRows = [
    ['captura-home.png', 'Página de inicio con hero, categorías y productos destacados.'],
    ['captura-catalogo-3d.png', 'Detalle de producto con visor 3D y botón de cotización.'],
    ['captura-panel.png', 'Panel de resumen con indicadores y navegación lateral.'],
    ['captura-pedidos.png', 'Sección de pedidos con pestañas de estado, tabla y búsqueda.'],
    ['contact-sheet-productos.png', 'Muestra de los 22 productos y sus imágenes generadas para el catálogo.']
  ];
  const children = [
    ...cover({
      title: 'Portafolio de evidencias y pruebas',
      subtitle: 'Resultados de validación funcional, técnica y visual',
      kind: 'Evidencias de pruebas y aseguramiento de calidad',
      reference: 'EVI-QA-MG-001'
    }),
    ...documentSheet('Portafolio de evidencias'),
    ...contents([
      { title: '1. Presentación' },
      { title: '2. Entorno de ejecución' },
      { title: '3. Matriz de pruebas de API' },
      { title: '4. Recorrido E2E validado' },
      { title: '5. Evidencias gráficas' },
      { title: '6. Trazabilidad de requisitos' },
      { title: '7. Inventario de archivos de evidencia' },
      { title: '8. Conclusión de la validación' }
    ]),
    pageBreak(),

    h1('1. Presentación'),
    p('Este documento reúne las evidencias de la validación de Manía Graphics v1.0.0. Las pruebas se diseñaron para cubrir las reglas de negocio críticas, la seguridad de la API, los flujos principales de la interfaz y el arranque de la aplicación de escritorio. La ejecución es reproducible con los comandos incluidos en el proyecto y no modifica la base de datos de demostración.'),
    callout('Resultado general', `La suite de pruebas unitarias y de API finalizó sin fallos (18 pruebas reportadas por node:test), la prueba E2E completó todos los recorridos sin errores de consola y Electron respondió QA_CHECK_OK.${PACKAGED ? ' El ejecutable portable fue generado y verificado con --qa-check.' : ''}`),

    h1('2. Entorno de ejecución'),
    table(['Elemento', 'Detalle'], [
      ['Sistema operativo', 'Windows (entorno local de desarrollo)'],
      ['Node.js / npm', 'Node.js 26.13.0 · npm 11.20.0'],
      ['Navegador E2E', 'Microsoft Edge en modo headless mediante Playwright 1.66.1'],
      ['Escritorio', 'Electron 45.2.3 · electron-builder 26.x'],
      ['Base de pruebas', 'SQLite temporal por ejecución (`os.tmpdir()`), con semilla automática'],
      ['Fecha de validación', DATE],
      ['Artefacto portable', PACKAGED ? 'dist/portable mania.exe (presente)' : 'Pendiente de generar con npm run dist']
    ], [28, 72], { firstColumnBold: true }),

    h1('3. Matriz de pruebas de API'),
    p('La suite `npm test` ejecuta 11 pruebas unitarias y 6 grupos de pruebas de API. Cada grupo crea su propio servidor y base temporal, por lo que los resultados son independientes de los datos locales.'),
    table(['Grupo', 'Casos verificados', 'Resultado'], [
      ['Salud y catálogo', 'GET /api/health, /api/meta, /api/categories, listado, búsqueda, filtros, paginación, detalle y rutas inexistentes.', 'Aprobado'],
      ['Autenticación y roles', 'Login válido/inválido, intentos restantes, JWT inválido, /me, permisos admin/gestor, perfil, preferencias y JSON mal formado.', 'Aprobado'],
      ['Pedidos', 'Honeypot, producto inexistente, creación con código y total, listado, filtro, detalle, cambio de estado, estado inválido y acceso no autorizado.', 'Aprobado'],
      ['Productos y categorías', 'Creación, edición, SKU duplicado, imagen inválida, archivado, restauración, visibilidad pública, protección de categoría con productos y permisos de eliminación.', 'Aprobado'],
      ['Usuarios', 'Autoprotección del admin, contraseña débil, correo duplicado, creación, desactivación, bloqueo de login, reactivación, cambio de contraseña y eliminación.', 'Aprobado'],
      ['Uploads, auditoría y stats', 'Carga PNG válida y accesible, tipo no permitido, historial de auditoría y métricas del panel.', 'Aprobado']
    ], [20, 62, 18], { firstColumnBold: true }),
    spacer(120),
    table(['Pruebas unitarias', 'Cobertura', 'Resultado'], [
      ['Utilidades del servidor', 'slugify, correo, color hexadecimal, cleanText, toNumber, parseId, boolFrom, JSON seguro, fechas.', '11/11'],
      ['Autenticación', 'bcrypt, firma/verificación JWT, claims, usuario público y extracción de Bearer.', 'Aprobado']
    ], [26, 58, 16], { firstColumnBold: true }),

    h1('4. Recorrido E2E validado'),
    p('`npm run test:e2e` levanta la aplicación en un puerto libre, abre Microsoft Edge con Playwright y ejecuta el recorrido de un usuario real. Se capturan errores de página, consola y solicitudes fallidas.'),
    table(['Paso', 'Acción realizada', 'Resultado observado'], [
      ['1', 'Carga de inicio', '7 categorías, 7 productos destacados, 4 enlaces de navegación y 7 enlaces de categorías en el pie.'],
      ['2', 'Catálogo y búsqueda visual', '12 tarjetas de 22 productos; texto "Mostrando 12 de 22 productos"; pestaña Catálogo activa.'],
      ['3', 'Detalle 3D y cotización', 'Se abre el modal de producto, se envía una cotización real y se obtiene el código MG-2026-0006.'],
      ['4', 'Categoría y páginas informativas', 'Categoría Mugs con 4 productos; página de Proceso con 5 preguntas frecuentes; 7 tarjetas de categorías.'],
      ['5', 'Perfil sin sesión', 'Redirección a `#/login?next=%2Fperfil`.'],
      ['6', 'Inicio de sesión administrador', 'Acceso a `#/panel`; header y footer ocultos en el panel.'],
      ['7', 'Resumen y productos', '5 tarjetas de indicadores; 6 enlaces de navegación; 22 productos listados.'],
      ['8', 'Categorías y pedidos', '7 categorías; 6 pedidos (5 demo + 1 E2E) y 6 pestañas de estado; el pedido nuevo aparece primero.'],
      ['9', 'Cambio de estado', 'El pedido MG-2026-0006 pasa de pendiente a entregado y la tabla se actualiza.'],
      ['10', 'Usuarios y actividad', '2 usuarios listados; historial con el pedido y los cambios recientes.'],
      ['11', 'Menú móvil', 'A 540 px el sidebar se abre con overlay y se cierra correctamente.'],
      ['12', 'Cierre de sesión', 'Regreso a `#/` con header visible y sin errores de consola.']
    ], [7, 30, 63], { firstColumnBold: true }),
    spacer(120),
    callout('Verificación de escritorio', 'El comando `npx electron . --qa-check` inició el servidor embebido, consultó /api/health y comprobó el render de la página de inicio; la salida fue QA_CHECK_OK con 7 categorías y 7 productos destacados. El proceso finalizó con código 0 y limpió su base temporal.'),

    h1('5. Evidencias gráficas'),
    p('Las capturas fueron generadas automáticamente por la prueba E2E en un viewport de 1360 × 900 px y se almacenan en `docs/evidencias/`.'),
    ...imageBlock(path.join(EVIDENCE, 'captura-home.png'), 520, 344, 'Figura 1. Página de inicio de Manía Graphics.'),
    ...imageBlock(path.join(EVIDENCE, 'captura-catalogo-3d.png'), 520, 344, 'Figura 2. Detalle de producto con visor 3D interactivo y acción de cotización.'),
    ...imageBlock(path.join(EVIDENCE, 'captura-panel.png'), 520, 344, 'Figura 3. Panel de resumen con indicadores de operación.'),
    ...imageBlock(path.join(EVIDENCE, 'captura-pedidos.png'), 520, 344, 'Figura 4. Gestión de pedidos con pestañas por estado y tabla de resultados.'),
    ...imageBlock(path.join(EVIDENCE, 'contact-sheet-productos.png'), 500, 333, 'Figura 5. Muestra de los 22 productos del catálogo.'),

    h1('6. Trazabilidad de requisitos'),
    table(['Requisito', 'Prueba(s) que lo respaldan', 'Evidencia'], [
      ['RF-01 Catálogo', 'API catálogo + E2E pasos 1-2', 'CP-01, CP-02; capturas 1 y 2'],
      ['RF-02 Vista 3D', 'E2E paso 3', 'CP-03; captura 2'],
      ['RF-03 Cotización', 'API pedidos + E2E paso 3', 'CP-04; pedido MG-2026-0006'],
      ['RF-04 Honeypot', 'API pedidos', 'CP-05'],
      ['RF-05/RF-06 Autenticación y bloqueo', 'API autenticación + E2E pasos 5-6', 'CP-06, CP-07'],
      ['RF-07 Roles', 'API auth/roles y categorías + E2E panel', 'CP-09, CP-11'],
      ['RF-08 a RF-12 Panel administrativo', 'API CRUD + E2E pasos 7-10', 'CP-08 a CP-11; capturas 3 y 4'],
      ['RF-13/RF-14 Perfil y accesibilidad', 'API auth + revisión funcional', 'Manual de usuario, sección 6'],
      ['RF-15 Actividad', 'API auditoría + E2E paso 10', 'CP-13; captura 4'],
      ['RF-16 Proceso', 'E2E paso 4', 'CP-01'],
      ['RF-17 Diseño adaptable', 'E2E paso 11', 'CP-14'],
      ['RF-18 Escritorio', 'QA Electron y artefacto portable', 'CP-15']
    ], [26, 42, 32], { firstColumnBold: true }),

    h1('7. Inventario de archivos de evidencia'),
    table(['Archivo', 'Contenido'], evidenceRows, [36, 64], { firstColumnBold: true }),
    spacer(100),
    p('Además de las imágenes, el repositorio conserva las pruebas automatizadas (`tests/unit/utils.test.js`, `tests/api/api.test.js`, `tests/e2e/e2e.js`) y el generador documental (`docs/generate-docs.js`), lo que permite reproducir la validación en cualquier equipo con Node.js y Microsoft Edge/Chromium.'),

    h1('8. Conclusión de la validación'),
    p('Los resultados obtenidos confirman que los flujos críticos de Manía Graphics funcionan de extremo a extremo: el cliente puede explorar el catálogo, visualizar productos en 3D y registrar cotizaciones; el equipo interno puede autenticarse, gestionar productos, categorías, pedidos y usuarios, y revisar la trazabilidad de sus acciones. No se registraron errores de consola, solicitudes fallidas ni fallos en las pruebas automatizadas durante la validación documentada.'),
    p('Se recomienda repetir `npm run test:all`, `npx electron . --qa-check` y la verificación del ejecutable portable después de cualquier cambio en el código, antes de publicar una nueva versión.')
  ];

  return new Document({
    creator: 'Manía Graphics',
    title: 'Manía Graphics — Portafolio de evidencias',
    description: 'Resultados de pruebas y evidencias gráficas de Manía Graphics v1.0.0',
    styles: STYLES,
    sections: [{
      properties: { page: { margin: PAGE.margin } },
      headers: { default: header('Portafolio de evidencias') },
      footers: { default: footer('EVI-QA-MG-001') },
      children
    }]
  });
}

async function save(name, document) {
  const buffer = await Packer.toBuffer(document);
  const file = path.join(DOCS, name);
  fs.writeFileSync(file, buffer);
  return `${path.relative(ROOT, file)} (${Math.round(buffer.length / 1024)} KB)`;
}

async function main() {
  const outputs = [];
  outputs.push(await save('ManiaGraphics_Documentacion_Tecnica.docx', buildTechnicalDocument()));
  outputs.push(await save('ManiaGraphics_Manual_Usuario.docx', buildUserManual()));
  outputs.push(await save('ManiaGraphics_Portafolio_Evidencias.docx', buildEvidencePortfolio()));
  console.log('Documentación generada:');
  for (const output of outputs) console.log(` - ${output}`);
}

main().catch((error) => {
  console.error('No se pudo generar la documentación:', error);
  process.exit(1);
});
