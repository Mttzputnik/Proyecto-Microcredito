# Rutas del frontend

## 1. Objetivo y fuente de verdad

Este documento describe las rutas de navegación de **Microcrédito**, sus páginas y restricciones de acceso.

La fuente única de rutas canónicas es `frontend/src/routes/paths.js`. La definición y protección de páginas está en `frontend/src/routes/AppRoutes.jsx`; el menú interno consume las mismas constantes desde `frontend/src/routes/navigation.jsx`.

- Enrutador: React Router DOM 7.
- Contenedor: `BrowserRouter`, configurado en `frontend/src/App.jsx`.
- Autenticación: token y usuario de Redux (`state.auth.token`, `state.auth.user`) con estado de verificación de sesión (`state.auth.status`).
- Al iniciar la aplicación, si existe un token almacenado, se valida mediante `GET /api/autenticacion/actual` antes de permitir rutas privadas.
- Autorización: rol de Redux (`state.auth.user?.role`).
- Las rutas de navegación son independientes de las rutas REST, documentadas en `docs/API.md`.

## 2. Guards de acceso

| Guard | Comportamiento |
|---|---|
| `ProtectedRoute` | Mientras verifica una sesión almacenada muestra carga; permite continuar solo con token y sesión confirmada. Si no existe o no es válida, redirige a `/iniciar-sesion` y conserva la ubicación solicitada en `state.from`. |
| `RoleRoute` | Permite continuar si el rol actual está autorizado. En caso contrario, redirige a `/sin-permisos`. |

## 3. Rutas públicas

| Ruta canónica | Página | Descripción |
|---|---|---|
| `/` | `LandingPage` | Página de inicio. |
| `/iniciar-sesion` | `LoginPage` | Inicio de sesión. |
| `/registro` | `RegisterPage` | Orienta al solicitante hacia el formulario público; no crea cuentas. |
| `/recuperar-contrasena` | `ForgotPasswordPage` | Informa que la recuperación automática aún no está habilitada. |
| `/nueva-solicitud` | `NewApplicationPage` | Formulario público para registrar una solicitud. |
| `/seguimiento` | `TrackApplicationPage` | Consulta segura del estado de una solicitud. |
| `/reconsideracion` | `ReconsiderationPage` | Presentación de una reconsideración mediante número de solicitud y código privado. |
| `/sin-permisos` | `UnauthorizedPage` | Acceso denegado por rol. |

## 4. Portal del solicitante

Prefijo: `/portal-solicitante`. Estas rutas siguen declaradas en el frontend, pero el backend no crea cuentas de solicitantes y el Product Owner no exige autenticación tradicional para ellos. El flujo público funcional de consulta es `/seguimiento`, mediante número de solicitud y credencial privada.

| Ruta canónica | Página | Descripción |
|---|---|---|
| `/portal-solicitante` | `ApplicantHomePage` | Inicio del portal. |
| `/portal-solicitante/mi-solicitud` | `ApplicationPage` | Consulta de la solicitud del usuario. |
| `/portal-solicitante/mi-prestamo` | `LoanPage` | Consulta del préstamo. |
| `/portal-solicitante/cronograma-pagos` | `PaymentSchedulePage` | Cronograma de cuotas. |
| `/portal-solicitante/ayuda` | `HelpPage` | Ayuda para el solicitante. |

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
| `/portal-interno/usuarios` | `UsersPage` | Exclusivamente `ADMIN`. |

La pantalla de usuarios consume `GET /api/usuarios` y `POST /api/usuarios`. El backend aplica autenticación y autorización `manageUsers` (solo `ADMIN`); el guard del frontend y la visibilidad del menú son controles complementarios, no sustitutos de la autorización del servidor. La creación solicita nombres, apellidos, correo, rol y contraseña inicial.

## 6. Compatibilidad con enlaces anteriores

Las URL anteriores se mantienen temporalmente como redirecciones, no como rutas que vuelvan a renderizar componentes:

- `/login` → `/iniciar-sesion`.
- `/solicitar` y `/applicant/application/new` → `/nueva-solicitud`.
- `/reconsiderar` y `/applicant/application/reconsideration` → `/reconsideracion`.
- Las antiguas rutas `/applicant/*` → sus equivalentes bajo `/portal-solicitante`.
- Las antiguas rutas `/internal/*` → sus equivalentes bajo `/portal-interno`.

Las rutas antiguas no aparecen en los menús ni deben utilizarse para nuevos enlaces. Cualquier ruta no reconocida vuelve a la página de inicio.

## 7. Archivos relacionados

| Archivo | Responsabilidad |
|---|---|
| `frontend/src/routes/paths.js` | Catálogo central de rutas y destinos por rol. |
| `frontend/src/routes/AppRoutes.jsx` | Declaración de páginas, guards y redirecciones. |
| `frontend/src/routes/navigation.jsx` | Menú interno basado en el catálogo central. |
| `frontend/src/layouts/InternalLayout.jsx` | Navegación del portal interno. |
| `frontend/src/pages/internal/UsersPage.jsx` | Consulta y creación de usuarios internos desde la interfaz ADMIN. |
| `frontend/src/services/userService.js` | Consumo de los endpoints de usuarios. |
| `frontend/src/App.jsx` | Configura el enrutador y revalida la sesión almacenada. |

## 8. Mantenimiento

1. Declarar cada ruta canónica una sola vez en `paths.js`.
2. Registrar la página y sus guards en `AppRoutes.jsx`.
3. Reutilizar las constantes de `paths.js` en menús, botones y enlaces.
4. Actualizar este documento y `frontend/public/manus-routes.json` cuando cambie el catálogo.
5. Mantener separadas las rutas de navegación y las rutas REST; los endpoints del backend se consultan y mantienen en `docs/API.md`.
