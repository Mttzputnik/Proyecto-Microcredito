# Rutas del frontend

## 1. Objetivo

Este documento describe las rutas de navegación declaradas en el frontend de **Microcrédito**, los componentes que renderiza cada ruta y las restricciones de acceso por autenticación y rol.

La fuente de verdad de esta documentación es `frontend/src/routes/AppRoutes.jsx`. El menú lateral del módulo interno se define por separado en `frontend/src/routes/navigation.jsx`.

## 2. Configuración del enrutamiento

- Biblioteca: **React Router DOM**.
- Enrutador principal: `BrowserRouter`, configurado en `frontend/src/App.jsx`.
- Definición de rutas: `frontend/src/routes/AppRoutes.jsx`.
- Navegación del módulo interno: `frontend/src/routes/navigation.jsx`.
- Las rutas protegidas consultan el token almacenado en Redux (`state.auth.token`).
- Las rutas por rol consultan `state.auth.user?.role`.

### 2.1. Guards de acceso

| Guard | Comportamiento |
|---|---|
| `ProtectedRoute` | Permite continuar si existe un token. Si no existe, redirige a `/login` y conserva la ubicación solicitada en `state.from`. |
| `RoleRoute` | Permite continuar si el rol actual está incluido en la lista de roles autorizados. En caso contrario, redirige a `/sin-permisos`. |

Roles utilizados en las rutas:

| Identificador | Descripción funcional |
|---|---|
| `solicitante` | Solicitante autenticado. |
| `CREDIT_OFFICER` | Oficial de crédito. |
| `oficial_credito` | Identificador alternativo contemplado para el oficial de crédito. |
| `analista_riesgo` | Analista de riesgo. |
| `administrativo` | Personal administrativo. |
| `comite_supervisor` | Comité supervisor. |
| `ADMIN` | Administrador. |

En el código, `CREDIT_OFFICERS` agrupa `CREDIT_OFFICER` y `oficial_credito`. `INTERNAL_ACTORS` agrupa `ADMIN`, ambos roles de oficial, `analista_riesgo`, `administrativo` y `comite_supervisor`.

## 3. Rutas públicas

Estas rutas se encuentran declaradas fuera del bloque `ProtectedRoute`.

| Método de acceso | Ruta | Página / componente | Descripción |
|---|---|---|---|
| Navegación web | `/` | `LandingPage` | Página de inicio. |
| Navegación web | `/login` | `LoginPage` | Inicio de sesión. |
| Navegación web | `/registro` | `RegisterPage` | Registro de usuario. |
| Navegación web | `/recuperar-contrasena` | `ForgotPasswordPage` | Recuperación de contraseña. |
| Navegación web | `/solicitar` | `NewApplicationPage` | Formulario para iniciar una solicitud. |
| Navegación web | `/seguimiento` | `TrackApplicationPage` | Consulta del estado de una solicitud. |
| Navegación web | `/reconsiderar` | `ReconsiderationPage` | Acceso al flujo de reconsideración. |
| Navegación web | `/sin-permisos` | `UnauthorizedPage` | Página mostrada cuando el rol no tiene autorización. |

**Importante:** que una ruta esté fuera de `ProtectedRoute` significa que el enrutador no exige el token de sesión en este nivel. Las validaciones propias de cada página y del backend siguen siendo independientes.

## 4. Portal del solicitante

Prefijo: `/applicant`

Todas las rutas de esta sección están dentro de `ProtectedRoute` y requieren el rol `solicitante`. Utilizan `ApplicantLayout` como contenedor.

| Ruta completa | Página / componente | Descripción |
|---|---|---|
| `/applicant` | `ApplicantHomePage` | Página principal del solicitante (ruta índice). |
| `/applicant/application` | `ApplicationPage` | Consulta de la solicitud del solicitante. |
| `/applicant/application/new` | `NewApplicationPage` | Creación de una nueva solicitud desde el portal. |
| `/applicant/application/reconsideration` | `ReconsiderationPage` | Presentación de información para reconsideración. |
| `/applicant/loan` | `LoanPage` | Consulta del préstamo. |
| `/applicant/loan/schedule` | `PaymentSchedulePage` | Consulta del cronograma de pagos. |
| `/applicant/help` | `HelpPage` | Ayuda para el solicitante. |

## 5. Portal interno

Prefijo: `/internal`

Todas las rutas de esta sección requieren autenticación y, como mínimo, pertenecer a `INTERNAL_ACTORS`. Utilizan `InternalLayout`.

### 5.1. Rutas generales

| Ruta completa | Página / componente | Roles autorizados |
|---|---|---|
| `/internal` | `InternalDashboardPage` | `ADMIN`, oficiales de crédito, `analista_riesgo`, `administrativo`, `comite_supervisor` |

### 5.2. Solicitudes y solicitantes

Estas rutas están restringidas a los roles de oficial de crédito (`CREDIT_OFFICER` y `oficial_credito`).

| Ruta completa | Página / componente | Descripción |
|---|---|---|
| `/internal/applications` | `ApplicationsPage` | Listado de solicitudes. |
| `/internal/applications/:id` | `ApplicationDetailPage` | Detalle de una solicitud identificada por `id`. |
| `/internal/applications/:id/review` | `RiskEvaluationPage` | Evaluación/revisión de una solicitud identificada por `id`. |
| `/internal/reconsiderations` | `ReconsiderationsPage` | Gestión de reconsideraciones. |
| `/internal/applicants` | `ApplicantsPage` | Listado de solicitantes. |
| `/internal/applicants/:id` | `ApplicantDetailPage` | Detalle de un solicitante identificado por `id`. |

### 5.3. Políticas de crédito

| Ruta completa | Página / componente | Roles autorizados |
|---|---|---|
| `/internal/policies` | `PoliciesPage` | `analista_riesgo`, oficiales de crédito (`CREDIT_OFFICER`, `oficial_credito`) |

### 5.4. Préstamos, pagos y mora

| Ruta completa | Página / componente | Roles autorizados |
|---|---|---|
| `/internal/loans` | `LoansPage` | `administrativo` |
| `/internal/arrears` | `ArrearsPage` | `administrativo` |

### 5.5. Auditoría

| Ruta completa | Página / componente | Roles autorizados |
|---|---|---|
| `/internal/audit` | `AuditPage` | `administrativo` |

### 5.6. Reestructuraciones

| Ruta completa | Página / componente | Roles autorizados |
|---|---|---|
| `/internal/restructurings` | `RestructuringsPage` | `administrativo`, oficiales de crédito (`CREDIT_OFFICER`, `oficial_credito`), `analista_riesgo`, `comite_supervisor` |

### 5.7. Reportes

| Ruta completa | Página / componente | Roles autorizados |
|---|---|---|
| `/internal/reports` | `ReportsPage` | `administrativo`, `comite_supervisor` |

## 6. Rutas dinámicas y redirecciones

| Patrón | Comportamiento |
|---|---|
| `/internal/applications/:id` | `:id` representa el identificador de la solicitud. |
| `/internal/applications/:id/review` | `:id` representa la solicitud que se va a revisar. |
| `/internal/applicants/:id` | `:id` representa el identificador del solicitante. |
| `*` | Cualquier ruta no declarada redirige a `/`. |
| Acceso sin token a una ruta protegida | Redirige a `/login`. |
| Acceso con rol no autorizado | Redirige a `/sin-permisos`. |

La ruta índice de `/applicant` y la ruta índice de `/internal` renderizan sus respectivos dashboards.

## 7. Menú de navegación interno

El menú lateral se configura en `frontend/src/routes/navigation.jsx`, mediante el arreglo `internalNavigation`. Sus entradas se muestran según los roles indicados en cada elemento:

| Elemento del menú | Ruta | Roles configurados |
|---|---|---|
| Resumen | `/internal` | Todos los actores internos. |
| Solicitudes | `/internal/applications` | Oficiales de crédito. |
| Reconsideraciones | `/internal/reconsiderations` | Oficiales de crédito. |
| Solicitantes | `/internal/applicants` | Oficiales de crédito. |
| Políticas | `/internal/policies` | Analista de riesgo y oficiales de crédito. |
| Préstamos y pagos | `/internal/loans` | Administrativo. |
| Reestructuraciones | `/internal/restructurings` | Administrativo, oficiales de crédito, analista de riesgo y comité supervisor. |
| Cartera en mora | `/internal/arrears` | Administrativo. |
| Auditoría | `/internal/audit` | Administrativo. |
| Reportes | `/internal/reports` | Administrativo y comité supervisor. |

La visibilidad de una opción del menú no sustituye los guards de `AppRoutes.jsx`; la autorización de la ruta se valida también al intentar acceder directamente a ella.

## 8. Archivos relacionados

| Archivo | Responsabilidad |
|---|---|
| `frontend/src/App.jsx` | Configura `BrowserRouter` y monta `AppRoutes`. |
| `frontend/src/routes/AppRoutes.jsx` | Declara las rutas, páginas, guards y roles autorizados. |
| `frontend/src/routes/navigation.jsx` | Declara las opciones del menú interno y la función `roleHome`. |
| `frontend/src/layouts/ApplicantLayout.jsx` | Estructura visual compartida del portal del solicitante. |
| `frontend/src/layouts/InternalLayout.jsx` | Estructura visual compartida del portal interno. |

## 9. Mantenimiento

Cuando se agregue, elimine o modifique una ruta:

1. Actualizar la definición en `frontend/src/routes/AppRoutes.jsx`.
2. Revisar si corresponde agregar o modificar su entrada en `frontend/src/routes/navigation.jsx`.
3. Verificar el guard de autenticación y los roles permitidos.
4. Actualizar este documento para mantenerlo sincronizado con la implementación.

---

**Fuente técnica:** configuración vigente en la rama `main` del repositorio, archivos `frontend/src/routes/AppRoutes.jsx` y `frontend/src/routes/navigation.jsx`.
