# Backlog y estado de implementación según el Product Owner

**Proyecto:** Plataforma de Microcrédito y Decisión de Préstamos  
**Fuente funcional prioritaria:** [RESPUESTAS-PRODUCT-OWNER.md](RESPUESTAS-PRODUCT-OWNER.md)  
**Corte del estado del repositorio:** 3 de diciembre de 2026  
**Rama de referencia:** `main`

## Cómo interpretar este documento

- La tabla siguiente refleja el estado de integración observado en `main`; reemplaza estados de planificación antiguos que aparecían en versiones anteriores de este documento.
- **Implementado en main** significa que el código y/o la documentación correspondiente están integrados. No significa que las pruebas hayan sido ejecutadas recientemente ni que exista aceptación institucional.
- **Validación pendiente** significa que todavía no se ha incorporado evidencia de ejecución reciente en [INFORME-DE-PRUEBAS.md](INFORME-DE-PRUEBAS.md).
- Las respuestas del Product Owner prevalecen sobre mocks, supuestos y documentación histórica.
- No se deben completar parámetros financieros o reglas de negocio que el Product Owner dejó sin definir.

## Estado consolidado

| PO | Alcance | Estado en `main` | Evidencia principal |
|---|---|---|---|
| PO-01 | Actores, roles, permisos y asignación | Implementado; validación integral pendiente | `backend/src/domain/actors.js`, `roles.js`, middleware y rutas protegidas |
| PO-02 | Seguimiento seguro e integridad del expediente | Implementado; validación integral pendiente | Credencial privada separada del número de caso y snapshot original |
| PO-03 | Elegibilidad, historial interno y políticas configurables | Implementado; validación dirigida pendiente | `evaluation.service.js`, `policy.service.js`, políticas versionadas |
| PO-04 | Decisión humana y aprobación condicionada | Implementado; validación dirigida pendiente | `applicationStatus.service.js`, `ConditionalApproval` |
| PO-05 | Reconsideración única e imparcial | Implementado; validación integral pendiente | PR #50 y [implementación PO-05](IMPLEMENTACION-PO-05-RECONSIDERACION.md) |
| PO-06 | Clasificación de mora | Implementado; validación integral pendiente | Dominio de mora, servicio y monitor programado |
| PO-07 | Alertas y gestión administrativa | Implementado; validación integral pendiente | Monitor, alertas idempotentes y gestiones de cobro |
| PO-08 | Reestructuración y cronograma versionado | Implementado; validación dirigida pendiente | PR #31 y controles adicionales PR #37 |
| PO-09 | Reportes administrativos | Implementado; validación de cifras pendiente | `GET /api/reportes` y servicio de reportes |
| PO-10 | Estadísticas agregadas de supervisión | Implementado; validación de agregaciones pendiente | Servicio de reportes y permisos de supervisión |
| PO-11 | Auditoría de operaciones críticas | Implementado; validación dirigida pendiente | `GET /api/auditoria`, servicios de auditoría e inmutabilidad |
| PO-12 | Regresión y aceptación integral | Preparado; ejecución actual pendiente | `backend/test/integration.flow.test.js` |

## Reglas transversales confirmadas

- La evaluación apoya la decisión humana; el sistema no aprueba ni rechaza créditos de manera autónoma.
- Los parámetros de elegibilidad se obtienen de políticas configurables y versionadas.
- El solicitante no puede modificar el snapshot original después de presentar la solicitud.
- La credencial privada de seguimiento es independiente del número de caso.
- Una reconsideración solo puede ocurrir una vez y debe resolverla un oficial diferente.
- En reconsideración `ACCEPTED`, la solicitud pasa de `REJECTED` a `UNDER_REVIEW` y se asigna al oficial revisor. Esto no equivale a aprobar el crédito.
- En reconsideración `UPHELD`, la solicitud permanece `REJECTED` y no se reasigna.
- La mora se calcula en días calendario, con vencimiento como día 0 y zona `America/Bogota`; categorías 1–30, 31–60 y 61 o más días.
- Se generan alertas al entrar en mora y al alcanzar los umbrales definidos; las alertas deben ser idempotentes.
- El comité supervisor consulta información agregada y no realiza gestión rutinaria de casos, configuración de políticas ni registro de pagos.
- Los pagos confirmados, decisiones originales y cronogramas históricos deben conservar trazabilidad.

## Decisiones y parámetros que siguen sin estar definidos

Las siguientes cuestiones no deben resolverse mediante supuestos:

1. Evidencia institucional concreta para verificar residencia.
2. Definición institucional de retención y conservación de auditoría.
3. Representación monetaria exacta y reglas de redondeo para un uso productivo.
4. Protección frente a operaciones directas sobre MongoDB fuera del cliente Prisma.
5. Exclusión distribuida o worker único del monitor de mora cuando existan varias instancias.
6. Número máximo de reestructuraciones.
7. Campos obligatorios del acuerdo de reestructuración.
8. Tratamiento de cuotas vencidas, saldo e intereses al reestructurar, dentro de los parámetros no definidos por el Product Owner.
9. Canales y destinatarios adicionales de alertas, si se requieren más allá de lo implementado.
10. Cualquier dimensión estadística que no esté soportada por los datos y reglas confirmados.

## Validación pendiente

La integración de las funcionalidades no sustituye la ejecución de pruebas. El estado de cada comando, fecha, entorno y resultado debe registrarse en [INFORME-DE-PRUEBAS.md](INFORME-DE-PRUEBAS.md).

La suite PO-12 requiere una base MongoDB aislada cuyo nombre termine en `_test`; el flujo de integración elimina esa base al finalizar. No ejecutar contra bases de desarrollo compartidas ni producción. Antes de ejecutarla, revisar la configuración y obtener autorización explícita para esa prueba destructiva.

## Documentos relacionados

- [Respuestas del Product Owner](RESPUESTAS-PRODUCT-OWNER.md)
- [Matriz de trazabilidad](MATRIZ-TRAZABILIDAD-PO.md)
- [Arquitectura del sistema](ARQUITECTURA-SISTEMA.md)
- [API](API.md)
- [Seguridad y permisos](SEGURIDAD-Y-PERMISOS.md)
- [Implementación PO-05: reconsideración](IMPLEMENTACION-PO-05-RECONSIDERACION.md)
- [Implementación PO-07.2: portal de cliente](IMPLEMENTACION-PO-07-2-PORTAL-CLIENTE.md)
- [Políticas, aprobación condicionada y reestructuración](IMPLEMENTACION-POLITICAS-CONDICIONES-REESTRUCTURACION.md)
- [Informe de pruebas](INFORME-DE-PRUEBAS.md)
