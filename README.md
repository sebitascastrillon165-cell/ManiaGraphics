# Manía Graphics

Aplicación web y de escritorio para el emprendimiento **Manía Graphics**: catálogo público de productos personalizados con vista 3D interactiva, cotizaciones en línea y panel administrativo para productos, categorías, pedidos, usuarios y auditoría.

![Página de inicio de Manía Graphics](docs/evidencias/captura-home.png)

## Características

- **Catálogo público**: 7 categorías y 22 productos de demostración, búsqueda, filtros, ordenamiento, paginación y detalle con modelo 3D interactivo (Three.js) o imagen de respaldo.
- **Cotizaciones sin pagos en línea**: formulario con validación, protección honeypot y código de seguimiento `MG-AAAA-NNNN`.
- **Autenticación y roles**: JWT con sesión recordada, bloqueo temporal tras 5 intentos fallidos y roles `admin` / `gestor`.
- **Panel administrativo**:
  - Resumen con indicadores de inventario, pedidos, usuarios y actividad reciente.
  - Productos: búsqueda, filtros, creación, edición, carga de imagen (hasta 5 MB), archivado y restauración.
  - Categorías: creación, edición y eliminación protegida si tiene productos asociados.
  - Pedidos: búsqueda, pestañas por estado y cambio de estado con registro de auditoría.
  - Usuarios (solo `admin`): alta, edición, cambio de contraseña, activación y eliminación con protecciones para la propia cuenta.
  - Actividad: historial de auditoría con búsqueda y filtros.
- **Accesibilidad**: navegación por teclado, skip link, foco visible, modales atrapando foco, temas claro/oscuro, alto contraste, perfiles de visión, tamaño de texto, fuente para dislexia, espaciado de lectura y reducción de movimiento.
- **Aplicación de escritorio**: Electron inicia el servidor Express embebido en `127.0.0.1` y abre una ventana segura, incluso sin conexión a Internet.
- **Empaquetado**: ejecutable portable de Windows con `electron-builder`.

## Tecnologías

| Capa | Tecnologías |
| --- | --- |
| Backend | Node.js, Express 5, `node:sqlite`, JWT (`jsonwebtoken`), `bcryptjs`, `multer` |
| Frontend | HTML5, CSS3, JavaScript ES Modules (SPA con hash router), Three.js, SweetAlert2 |
| Escritorio | Electron y `electron-builder` |
| Pruebas | `node:test`, Playwright (Microsoft Edge / Chromium) |
| Documentación | `docx` (documentos Word con formato IEEE/SENA) y `sharp` para recursos gráficos |

## Requisitos

- Node.js 22.5 o superior (probado con Node.js 26.13 y npm 11.20).
- Windows 10/11 para el ejecutable portable; en otros sistemas se puede ejecutar con `npm start` o `npm run electron`.

## Instalación y uso

```bash
npm install
npm start
```

Abre `http://127.0.0.1:3000`. Para desarrollo con recarga del servidor usa `npm run dev`.

La primera ejecución crea automáticamente `data/mania.db` con los datos de demostración. Para regenerar la base:

```bash
npm run seed
```

### Credenciales de demostración

| Rol | Correo | Contraseña |
| --- | --- | --- |
| Administrador | `admin@maniagraphics.com` | `Mania2026*` |
| Gestor | `gestor@maniagraphics.com` | `Gestion2026*` |

> Cambia estas credenciales y define `MANIA_JWT_SECRET` antes de usar la aplicación en producción.

### Aplicación de escritorio

```bash
npm run electron
npx electron . --qa-check   # verificación automatizada de arranque
npm run dist                # genera "dist/portable mania.exe"
```

El ejecutable portable acepta `--qa-check` para comprobar salud del backend y render de la página de inicio sin abrir ventana visible.

## Scripts

| Script | Descripción |
| --- | --- |
| `npm start` | Inicia el servidor web en `http://127.0.0.1:3000` |
| `npm run dev` | Servidor con recarga automática |
| `npm run seed` | Reinicia la base de datos y carga los datos de demostración |
| `npm test` | Pruebas unitarias y de API con `node:test` |
| `npm run test:e2e` | Prueba E2E con Playwright y capturas de evidencia |
| `npm run test:all` | Ejecuta todas las pruebas |
| `npm run electron` | Abre la aplicación de escritorio |
| `npm run docs` | Genera los documentos Word en `docs/` |
| `npm run dist` | Genera el ejecutable portable en `dist/` |

## Estructura del proyecto

```text
ManiaGraphics/
├── electron/            # Proceso principal de Electron y QA de arranque
├── server/              # API Express, base de datos, autenticación y rutas
│   ├── routes/          # auth, catalog, orders, users, upload, stats, audit
│   ├── schema.sql       # Esquema SQLite
│   ├── seed-data.js     # Datos de demostración
│   └── scripts/seed.js  # Script de reinicio de datos
├── public/              # SPA: HTML, CSS, módulos JS y recursos
│   ├── assets/          # Marca, productos, fuentes e iconos
│   ├── css/             # styles.css, admin.css, a11y.css
│   └── js/              # app.js, módulos públicos y módulos del panel
├── tests/               # unit, api y e2e
├── docs/                # Generador y documentos Word + evidencias
├── scripts/             # Generador de recursos gráficos
├── build/               # Recursos de empaquetado (icono)
└── package.json
```

## Variables de entorno

| Variable | Valor predeterminado | Descripción |
| --- | --- | --- |
| `MANIA_HOST` | `127.0.0.1` | Interfaz de red del servidor (`server/index.js`) |
| `MANIA_PORT` | `3000` | Puerto HTTP (`PORT` se usa como alternativa) |
| `MANIA_DATA_DIR` | `./data` | Carpeta de la base SQLite, `.jwt-secret` y `uploads/` |
| `MANIA_JWT_SECRET` | Secreto aleatorio persistido en `data/.jwt-secret` | Clave para firmar tokens JWT |

En Electron los datos se guardan en `%APPDATA%/Manía Graphics/data` salvo que se defina `MANIA_DATA_DIR`.

## API REST

Todas las respuestas son JSON. Las rutas protegidas requieren `Authorization: Bearer <token>`.

| Método y ruta | Acceso | Descripción |
| --- | --- | --- |
| `GET /api/health`, `GET /api/meta` | Público | Salud del servicio y metadatos |
| `POST /api/auth/login` | Público | Inicio de sesión (`email`, `password`, `remember`) |
| `GET /api/auth/me` | Autenticado | Usuario actual |
| `PUT /api/auth/profile`, `/password`, `/preferences` | Autenticado | Perfil, contraseña y accesibilidad |
| `POST /api/auth/logout` | Autenticado | Registra cierre de sesión |
| `GET /api/products`, `GET /api/products/:idOrSlug` | Público | Catálogo activo con búsqueda, filtros y paginación |
| `POST/PUT/DELETE /api/products`, `POST /api/products/:id/restore` | Staff | Gestión de productos y archivado lógico |
| `GET /api/categories`, `POST/PUT /api/categories` | Público / Staff | Categorías y conteo de productos |
| `DELETE /api/categories/:id` | Admin | Eliminación solo si no tiene productos |
| `POST /api/orders` | Público (opcional autenticado) | Crear cotización |
| `GET /api/orders`, `GET /api/orders/:id`, `PATCH /api/orders/:id/status` | Staff | Consulta y cambio de estado |
| `/api/users/*` | Admin | Gestión de usuarios |
| `POST /api/uploads` | Staff | Subir imagen PNG/JPG/WEBP/GIF (máx. 5 MB) |
| `GET /api/stats` | Staff | Indicadores del panel |
| `GET /api/audit` | Staff | Historial de auditoría |

## Seguridad y accesibilidad

- Contraseñas cifradas con bcrypt; tokens JWT con emisor, audiencia y expiración.
- Bloqueo temporal de cuentas tras intentos fallidos y validación de contraseña (mínimo 8 caracteres, letra y número).
- Validación y saneamiento de entradas en el servidor; consultas SQL parametrizadas; control de MIME y tamaño en cargas.
- Encabezados CSP, `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy` y `Permissions-Policy`.
- Electron con `contextIsolation`, `sandbox`, `nodeIntegration: false`, navegación externa restringida y apertura de enlaces en el navegador.
- Interfaz conforme a buenas prácticas WCAG: landmarks, etiquetas, `aria-live`, foco gestionado, atajos de teclado y preferencias de accesibilidad persistidas por usuario.

## Pruebas

```bash
npm test
npm run test:e2e
npm run test:all
```

- `npm test` ejecuta 11 pruebas unitarias y 6 grupos de pruebas de API (18 pruebas en total) sobre una base temporal: catálogo, autenticación, roles, pedidos, CRUD, cargas, auditoría y métricas.
- `npm run test:e2e` inicia el servidor en un puerto libre, abre Microsoft Edge en modo headless con Playwright y recorre inicio, catálogo, cotización real, categoría, proceso, login, todas las secciones del panel, cambio de estado de un pedido, menú móvil y cierre de sesión. Guarda capturas en `docs/evidencias/`.
- `npx electron . --qa-check` imprime `QA_CHECK_OK` si el backend y la interfaz cargan correctamente. Con `MANIA_QA_OUT=ruta.json` guarda el reporte en un archivo, útil para verificar el ejecutable portable.

## Documentación

```bash
npm run docs
```

Genera en `docs/` los documentos Word:

- `ManiaGraphics_Documentacion_Tecnica.docx`: análisis, arquitectura, modelo de datos, requisitos, API, seguridad, accesibilidad, pruebas y operación.
- `ManiaGraphics_Manual_Usuario.docx`: guía paso a paso para clientes, gestores y administradores.
- `ManiaGraphics_Portafolio_Evidencias.docx`: matriz de pruebas y evidencias gráficas del sistema.

La plantilla institucional `IEEE.V.8.30.docx` y las capturas de `docs/evidencias/` se conservan como anexos de referencia.

## Autor y licencia

Proyecto de software para el emprendimiento **Manía Graphics**. Licencia MIT.
