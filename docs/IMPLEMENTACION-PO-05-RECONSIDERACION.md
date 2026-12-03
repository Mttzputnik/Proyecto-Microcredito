# Implementación PO-05 — Reconsideración única e imparcial

**Estado:** integrada en `main`  
**Cambios de referencia:** PR #24 (flujo de reconsideración) y PR #50 (reactivación y reasignación tras aceptación).  
**Fuente funcional:** [RESPUESTAS-PRODUCT-OWNER.md](RESPUESTAS-PRODUCT-OWNER.md).

## Objetivo

Permitir que una solicitud rechazada sea reconsiderada una sola vez, con información complementaria y revisión por un oficial diferente al que tomó la decisión original. El expediente y la decisión inicial deben conservarse.

## Flujo funcional

1. El solicitante presenta la reconsideración asociada a una solicitud rechazada, usando el número de solicitud y la credencial privada.
2. El sistema registra la reconsideración vinculada al expediente original. No modifica el snapshot ni la decisión de rechazo.
3. La reconsideración se asigna a un oficial distinto del autor de la decisión original.
4. El oficial asignado registra una única resolución con resultado, justificación, responsable y fecha.
5. El resultado determina el estado posterior de la solicitud:
   - **`ACCEPTED`:** la reconsideración se acepta para continuar el trámite. La solicitud cambia de `REJECTED` a `UNDER_REVIEW`, queda asignada al oficial que resolvió la reconsideración y se actualiza `assignedAt`.
   - **`UPHELD`:** se confirma la decisión inicial. La solicitud permanece en `REJECTED` y no se reasigna.

**Importante:** `ACCEPTED` no significa que el crédito haya sido aprobado. Significa que el expediente vuelve a revisión; la decisión crediticia posterior sigue el flujo ordinario y debe ser humana y justificada.

## Integridad y auditoría

- La decisión original de rechazo y su justificación permanecen intactas.
- La resolución de reconsideración se almacena en su registro asociado.
- Para `ACCEPTED`, el cambio de estado, la reasignación y la resolución se ejecutan dentro de la misma transacción.
- Se registran los eventos `APPLICATION_STATUS_CHANGED`, `APPLICATION_REASSIGNED` y `APPLICATION_RECONSIDERATION_DECIDED`.
- Para `UPHELD`, se registra la resolución sin actualizar el estado ni el oficial asignado.
- La actualización condicional exige que la solicitud siga en `REJECTED`; si el estado ya cambió, la operación no continúa y devuelve conflicto.

## API relacionada

| Método | Endpoint | Uso |
|---|---|---|
| POST | `/api/reconsideraciones` | Presentar una reconsideración con credencial privada |
| GET | `/api/reconsideraciones/asignadas` | Consultar reconsideraciones asignadas al oficial |
| GET | `/api/reconsideraciones/asignadas/:id/documentos/:documentId` | Descargar documento autorizado, cuando corresponda |
| PATCH | `/api/reconsideraciones/:id/decision` | Registrar la resolución |

La respuesta de la resolución informa `applicationStatus`; para `ACCEPTED`, también informa `assignedOfficerId`.

## Pruebas relacionadas

- `backend/test/reconsideration.test.js`: aceptación con reactivación y reasignación; confirmación de rechazo sin reactivar; control de resolución única.
- `backend/test/integration.flow.test.js`: comprueba el estado resultante, el oficial asignado, la conservación de la decisión original y la visibilidad en las colas de oficiales.

## Validación pendiente de evidencia local

La PR #50 indica expresamente que no se ejecutaron pruebas localmente al preparar el cambio. La prueba de integración `integration.flow.test.js` requiere que `TEST_DATABASE_URL` apunte a una base MongoDB aislada cuyo nombre termine en `_test`; la prueba elimina esa base al finalizar. No ejecutarla contra bases compartidas o producción.

La implementación integrada no debe describirse como prueba de aceptación ejecutada hasta contar con resultados locales verificables.
