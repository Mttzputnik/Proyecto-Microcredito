# Rutas del frontend

## 1. Objetivo y fuente de verdad

Este documento describe las rutas de navegación de **Microcrédito**, sus páginas y restricciones de acceso.

La fuente única de rutas canónicas es `frontend/src/routes/paths.js`. La definición y protección de páginas está en `frontend/src/routes/AppRoutes.jsx`; el menú interno consume las mismas constantes desde `frontend/src/routes/navigation.jsx`.

- Enrutador: React Router DOM 7.
- Contenedor: `BrowserRouter`, configurado en `frontend/src/App.jsx`.
- Autenticación: token y usuario de Redux (`state.auth.token`, `state.auth.user`) con estado de verificación de sesión (`state.auth.status`).
- Al iniciar la aplicación, si existe un token almacenado, se valida mediante `GET /api/autenticacion/actual` antes de permitir rutas privadas.
- Autorización: rol de Redux (`state.auth.user?.role`).
- Las rutas del frontend son navegación del navegador; los endpoints REST son contratos independientes documentados en `docs/API.md`. La API usa prefijos y acciones en español (por ejemplo, `/api/solicitudes` y `/api/prestamos`).

## 2. Guards de acceso

| Guard | Comportamiento |
|---|---|
| `ProtectedRoute` | Mientras verifica una sesión almacenada muestra carga; permite continuar solo con token y sesión confirmada. Si no existe o no es válida, redirige a `/iniciar-sesion` y conserva la ubicación solicitada en `state.from`. |
| `RoleRoute` | Permite continuar si el rol actual está autorizado. En caso contrario, redirige a `/sin-permisos`. |

Roles contemplados:

| Identificador | Descripción |
|---|---|
| `solicitante` | Solicitante autenticado. |
| `CREDIT_OFFICER`, `oficial_credito` | Oficial de crédito. |
| `analista_riesgo` | Analista de riesgo. |
| `administrativo` | Personal administrativo. |
| `comite_supervisor` | Comité supervisor. |
| `ADMIN` | Administrador. |

## 3. Rutas públicas

Estas rutas no exigen token en el enrutador. Las validaciones de cada flujo y del backend siguen aplicando.

| Ruta canónica | Página | Descripción |
|---|---|---|
| `/` | `LandingPage` | Página de inicio. |
| `/iniciar-sesion` | `LoginPage` | Inicio de sesión. |
| `/registro` | `RegisterPage` | Orienta al solicitante hacia el formulario público; no crea cuentas. |
| `/recuperar-contrasena` | `ForgotPasswordPage` | Informa que la recuperación automática aún no está habilitada; no invoca un endpoint inexistente. |
| `/nueva-solicitud` | `NewApplicationPage` | Formulario público para registrar una solicitud. |
| `/seguimiento` | `TrackApplicationPage` | Consulta segura del estado de una solicitud. |
| `/reconsideracion` | `ReconsiderationPage` | Presentación de una reconsideración mediante número de solicitud y código privado. |
| `/sin-permisos` | `UnauthorizedPage` | Acceso denegado por rol. |

## 4. Portal del solicitante

Prefijo: `/portal-solicitante`. Estas rutas siguen declaradas en el frontend, pero el backend no crea cuentas de solicitantes y el Product Owner no exige autenticación tradicional para ellos. El flujo público funcional de consulta es `/seguimiento`, mediante número de solicitud y credencial privada. No presentar el portal autenticado como un flujo disponible hasta que exista una decisión funcional y un contrato de autenticación que lo respalden.

| Ruta canónica | Página | Descripción |
|---|---|---|
| `/portal-solicitante` | `ApplicantHomePage` | Inicio del portal. |
| `/portal-solicitante/mi-solicitud` | `ApplicationPage` | Consulta de la solicitud del usuario. |
| `/portal-solicitante/mi-prestamo` | `LoanPage` | Consulta del préstamo. |
| `/portal-solicitante/cronograma-pagos` | `PaymentSchedulePage` | Cronograma de cuotas. |
| `/portal-solicitante/ayuda` | `HelpPage` | Ayuda para el solicitante. |

La creación de solicitudes y la reconsideración son flujos públicos independientes, por lo que se declaran una sola vez fuera del portal autenticado. El portal puede enlazarlos sin duplicar sus componentes ni sus definiciones de ruta.

## 5. Portal interno

Prefijo: `/portal-interno`. Todas las rutas requieren autenticación y pertenencia a `INTERNAL_ACTORS`. Utilizan `InternalLayout`; cada subsección añade su propio control de roles.

| Ruta canónica | Página | Roles autorizados |
|---|---|---|
| `/portal-interno` | `InternalDashboardPage` | Todos los actores internos. |
| `/portal-interno/solicitudes` | `ApplicationsPage` | Oficiales de crédito. |
| `/portal-interno/solicitudes/:id` | `ApplicationDetailPage` | Oficiales de crédito. |
| `/portal-interno/solicitudes/:id/evaluacion` | `RiskEvaluationPage` | Oficiales de crédito. |
| `/portal-interno/reconsideraciones` | `ReconsiderationsPage` | Oficiales de crédito. |
| `/portal-interno/solicitantes` | `ApplicantsPage` | Oficiales de crédito. |
| `/portal-interno/solicitantes/:id` | `ApplicantDetailPage` | Oficiales de crédito. |
| `/portal-interno/politicas` | `PoliciesPage` | Analista de riesgo y oficiales de crédito. |
| `/portal-interno/prestamos` | `LoansPage` | Personal administrativo. |
| `/portal-interno/mora` | `ArrearsPage` | Personal administrativo. |
| `/portal-interno/auditoria` | `AuditPage` | Personal administrativo. |
| `/portal-interno/reestructuraciones` | `RestructuringsPage` | Administrativo, oficiales, analista de riesgo y comité supervisor. |
| `/portal-interno/reportes` | `ReportsPage` | Administrativo y comité supervisor. |

El parámetro `:id` identifica el registro correspondiente. La autorización se valida también al acceder directamente a una URL; ocultar una opción del menú no reemplaza los guards.

## 6. Compatibilidad con enlaces anteriores

Las URL anteriores se mantienen temporalmente como redirecciones, no como rutas que vuelvan a renderizar componentes:

- `/login` → `/iniciar-sesion`.
- `/solicitar` y `/applicant/application/new` → `/nueva-solicitud`.
- `/reconsiderar` y `/applicant/application/reconsideration` → `/reconsideracion`.
- Las antiguas rutas `/applicant/*` → sus equivalentes bajo `/portal-solicitante`.
- Las antiguas rutas `/internal/*` → sus equivalentes bajo `/portal-interno`.

Las rutas antiguas no aparecen en los menús ni deben utilizarse para nuevos enlaces. Se pueden retirar en una versión posterior cuando ya no existan enlaces externos o marcadores que dependan de ellas.

Cualquier ruta no reconocida vuelve a la página de inicio.

## 7. Archivos relacionados

| Archivo | Responsabilidad |
|---|---|
| `frontend/src/routes/paths.js` | Catálogo central de rutas y destinos por rol. |
| `frontend/src/routes/AppRoutes.jsx` | Declaración de páginas, guards y redirecciones de compatibilidad. |
| `frontend/src/routes/navigation.jsx` | Menú interno basado en el catálogo central. |
| `frontend/src/layouts/ApplicantLayout.jsx` | Navegación del portal del solicitante. |
| `frontend/src/layouts/InternalLayout.jsx` | Navegación del portal interno. |
| `frontend/src/App.jsx` | Configura `BrowserRouter`, escucha sesiones no autorizadas y revalida el token almacenado al iniciar. |

## 8. Mantenimiento

1. Declarar cada ruta canónica una sola vez en `paths.js`.
2. Registrar la página y sus guards en `AppRoutes.jsx`.
3. Reutilizar las constantes de `paths.js` en menús, botones y enlaces.
4. Actualizar este documento y `frontend/public/manus-routes.json` cuando cambie el catálogo.
5. Mantener separadas las rutas de navegación y las rutas REST; los endpoints del backend se consultan y mantienen en `docs/API.md`.

---

**Convención:** rutas de navegación en español, nombres de componentes y archivos en PascalCase/inglés conservados para no introducir cambios innecesarios en la estructura del código.
