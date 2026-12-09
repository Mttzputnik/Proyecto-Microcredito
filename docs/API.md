# API REST

## Convenciones

- Base local: `http://localhost:3001`.
- Prefijo común: `/api`.
- Los nombres de recursos y acciones de las URL se expresan en español, en minúsculas y con guiones cuando corresponda.
- Los identificadores dinámicos se representan como `:id`; los endpoints protegidos requieren `Authorization: Bearer <JWT>`.
- La autorización se aplica en el backend mediante los permisos existentes. Este cambio de nomenclatura no modifica actores, permisos, reglas de negocio, payloads ni respuestas.
- La fuente de verdad de los prefijos es `backend/src/app.js`; las rutas relativas están declaradas en `backend/src/routes`.

## Salud y autenticación

| Método | Ruta | Acceso | Propósito |
|---|---|---|---|
| GET | `/api/health` | Público | Estado del servidor |
| POST | `/api/autenticacion/iniciar-sesion` | Público + límite de intentos | Inicio de sesión |
| GET | `/api/autenticacion/actual` | JWT | Consultar la sesión actual |

## Solicitantes y solicitudes

| Método | Ruta | Acceso | Propósito |
|---|---|---|---|
| POST | `/api/solicitudes` | Público + límite de intentos | Registrar una solicitud |
| POST | `/api/solicitudes/seguimiento` | Público + límite de intentos + credencial privada | Consultar seguimiento mínimo (estado y fechas) |
| POST | `/api/solicitudes/seguimiento/prestamo` | Público + límite de intentos + credencial privada | Consultar crédito propio, cronograma vigente/versiones anteriores y pagos confirmados |
| GET | `/api/solicitantes` | `readApplicants` | Listar solicitantes dentro del alcance |
| GET | `/api/solicitantes/:id` | `readApplicants` | Consultar solicitante |
| PATCH | `/api/solicitantes/:id` | `editApplicants` | Editar datos permitidos; el permiso está vacío actualmente |
| GET | `/api/solicitudes` | `readApplications` | Listar expedientes asignados |
| GET | `/api/solicitudes/:id` | `readApplications` | Consultar expediente asignado |
| PATCH | `/api/solicitudes/:id/estado` | `changeApplicationStatus` | Cambiar estado con justificación |
| PATCH | `/api/solicitudes/:id/aprobacion-condicionada/verificar` | `changeApplicationStatus` | Verificar condiciones de aprobación |
| GET | `/api/solicitudes/:id/historial` | `readApplications` | Consultar historial limitado |
| POST | `/api/solicitudes/:id/evaluaciones` | `evaluateApplications` | Ejecutar evaluación |
| GET | `/api/solicitudes/:id/evaluaciones` | `readApplications` | Consultar evaluaciones |
| POST | `/api/solicitudes/:id/verificaciones/residencia` | `evaluateApplications` | Registrar verificación de residencia |

## Reconsideraciones

| Método | Ruta | Acceso | Propósito |
|---|---|---|---|
| POST | `/api/reconsideraciones` | Público + límite de intentos + credencial privada | Presentar reconsideración |
| GET | `/api/reconsideraciones/asignadas` | `readApplications` | Consultar reconsideraciones asignadas |
| GET | `/api/reconsideraciones/asignadas/:id/documentos/:documentId` | `readApplications` | Descargar documento autorizado |
| PATCH | `/api/reconsideraciones/:id/decision` | `changeApplicationStatus` | Registrar decisión; `ACCEPTED` reactiva la solicitud en `UNDER_REVIEW` y la reasigna al oficial que resuelve; `UPHELD` conserva `REJECTED` |

La respuesta de la decisión incluye el resultado de reconsideración y el estado resultante de la solicitud (`applicationStatus`). En `ACCEPTED` también informa `assignedOfficerId`. La aceptación solo habilita que el expediente continúe en revisión; no representa aprobación crediticia. La decisión original de rechazo permanece conservada.

## Políticas

| Método | Ruta | Acceso | Propósito |
|---|---|---|---|
| GET | `/api/politicas` | `readPolicies` | Listar políticas de crédito |
| GET | `/api/politicas/vigente` | `readPolicies` | Consultar política vigente |
| POST | `/api/politicas` | `managePolicies` | Crear una versión de política |

Al crear una política, `minimumDelinquencyWaitDays` es opcional y acepta únicamente enteros no negativos. Si está definido, la evaluación agrega el criterio `DELINQUENCY_WAIT_PERIOD`, que compara los días calendario desde la última mora saldada con el mínimo configurado. Sin antecedentes de mora saldada, el criterio se cumple; si el parámetro se omite, la evaluación conserva los criterios anteriores.

## Préstamos, pagos, mora y reestructuraciones

| Método | Ruta | Acceso | Propósito |
|---|---|---|---|
| GET | `/api/prestamos` | `readLoans` | Listar préstamos |
| GET | `/api/prestamos/solicitudes-pendientes-formalizacion` | `manageLoans` | Listar solicitudes aprobadas sin préstamo para formalizar |
| GET | `/api/prestamos/:id` | `readLoans` | Consultar préstamo, pagos y cronograma |
| POST | `/api/prestamos` | `manageLoans` | Formalizar préstamo |
| POST | `/api/prestamos/:id/desembolso` | `manageLoans` | Registrar desembolso y generar cronograma |
| POST | `/api/prestamos/:id/pagos` | `registerPayments` | Registrar pago |
| POST | `/api/prestamos/:id/actualizar-mora` | `manageLoans` | Actualizar mora manualmente |
| GET | `/api/prestamos/mora` | `readArrears` | Consultar cartera en mora |
| GET | `/api/prestamos/alertas` | `readArrears` | Consultar alertas |
| PATCH | `/api/prestamos/alertas/:id/leida` | `manageLoans` | Marcar alerta como leída |
| POST | `/api/prestamos/:id/gestiones-cobro` | `manageLoans` | Registrar gestión de cobro |
| POST | `/api/prestamos/:id/castigo` | `writeOffLoans` | Registrar castigo; el permiso está vacío actualmente |
| GET | `/api/prestamos/politicas-reestructuracion` | `readPolicies` | Consultar políticas de reestructuración |
| POST | `/api/prestamos/politicas-reestructuracion` | `managePolicies` | Crear política de reestructuración |
| GET | `/api/prestamos/reestructuraciones` | `readRestructurings` | Listar reestructuraciones |
| GET | `/api/prestamos/:id/reestructuraciones` | `readRestructurings` | Consultar historial de reestructuración de un préstamo |
| POST | `/api/prestamos/:id/reestructuraciones` | `createRestructurings` | Solicitar reestructuración |
| PATCH | `/api/prestamos/reestructuraciones/:id/decision` | `decideRestructurings` | Registrar decisión |
| POST | `/api/prestamos/reestructuraciones/:id/aceptacion` | `acceptRestructurings` | Registrar aceptación |

## Reportes, auditoría y usuarios

| Método | Ruta | Acceso | Propósito |
|---|---|---|---|
| GET | `/api/reportes` | `readPortfolioReports` | Consultar reportes agregados |
| GET | `/api/auditoria` | `readAuditEvents` | Consultar eventos detallados de auditoría |
| GET | `/api/usuarios` | `manageUsers` | Listar usuarios internos |
| POST | `/api/usuarios` | `manageUsers` | Crear usuario interno |

## Compatibilidad y migración

Las URL anteriores en inglés dejan de ser las rutas canónicas. Los consumidores deben actualizarse a los endpoints en español indicados en esta referencia. No se mantienen alias en inglés para evitar duplicar contratos y prolongar la mezcla de convenciones.

Los nombres de propiedades JSON, parámetros de negocio, roles técnicos, permisos, modelos, servicios y nombres de archivos no se renombran como parte de esta refactorización: hacerlo implicaría cambios de contrato o de persistencia distintos a la nomenclatura de las URL.

## Respuestas y errores

Las respuestas conservan el contrato JSON existente, normalmente con `success`, `data` y/o `message`. Los errores de validación o negocio usan códigos HTTP 4xx; los errores inesperados responden 500 con un mensaje genérico.

Para los esquemas completos de entrada y salida, consultar `backend/src/validators` y `backend/src/services`.
