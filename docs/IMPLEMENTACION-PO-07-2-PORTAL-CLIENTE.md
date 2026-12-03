# Implementación PO-07.2 — Consulta pública del crédito y cronograma

## Objetivo

Permitir que el solicitante consulte el crédito asociado a su solicitud mediante el número de solicitud y el código privado de seguimiento, sin crear una cuenta ni iniciar sesión.

## Endpoint

`POST /api/solicitudes/seguimiento/prestamo`

Entrada:

```json
{
  "applicationNumber": "MC-2026-XXXXXXXX",
  "accessToken": "<código privado>"
}
```

El código se envía en el cuerpo JSON, nunca en la URL. El endpoint aplica el mismo limitador de intentos del seguimiento y responde con `Cache-Control: no-store, private`.

## Información expuesta

Cuando existe un préstamo, la respuesta incluye exclusivamente:

- Identificador público del préstamo, monto, tasa, plazo, estado y fecha de desembolso.
- Cuotas del cronograma vigente: fecha, capital, interés, total, abonos, saldo pendiente y estado visible.
- Saldo pendiente agregado y próxima cuota.
- Pagos confirmados: fecha, importe y estado.
- Versiones anteriores del cronograma como historial de solo lectura.

No se exponen datos personales del solicitante, notas internas, referencias privadas de pago, usuario que registró el pago, asignación del expediente ni registros de auditoría.

Si todavía no existe un préstamo formalizado, la respuesta devuelve `loan: null`. Si existe el préstamo pero no se ha generado el cronograma, la interfaz informa que estará disponible tras el desembolso.

## Cálculos y versiones

- El saldo mostrado se calcula con la suma de `totalDue - paidAmount` de las cuotas vigentes, limitado a cero por cuota.
- La próxima cuota es la primera cuota vigente con saldo pendiente.
- Los días de retraso se calculan con la función de calendario existente y se muestran sin modificar la base de datos.
- Solo las cuotas `isCurrent: true` forman el cronograma actual.
- Las cuotas anteriores (`isCurrent: false`) se agrupan por `scheduleVersion`; permanecen disponibles como historial y no se mezclan con el saldo vigente.
- El historial de pagos incluye únicamente pagos con estado `CONFIRMED`.

## Interfaz

La consulta se realiza desde `/seguimiento`. Tras validar las credenciales, la pantalla muestra el estado de la solicitud y, cuando existe, el crédito, el cronograma, el historial de pagos y los cronogramas anteriores. La opción **Imprimir / Guardar PDF** utiliza el diálogo de impresión del navegador.

## Archivos

- `backend/src/services/publicLoanPortal.service.js`
- `backend/src/routes/application.routes.js`
- `backend/test/publicLoanPortal.test.js`
- `frontend/src/components/PublicLoanPortalPanel.jsx`
- `frontend/src/pages/public/TrackApplicationPage.jsx`
- `frontend/src/services/applicationService.js`
- `docs/API.md`

## Estado de integración

La implementación fue integrada en `main` mediante la PR #48. La integración en la rama principal no acredita por sí sola que las pruebas o el build se hayan ejecutado correctamente en el entorno local actual.

## Validación local pendiente

Desde `backend`:

```bash
node --test test/publicLoanPortal.test.js test/applicationTracking.test.js
npm test
```

Desde `frontend`:

```bash
npm run build
```

La suite de integración PO-12 debe ejecutarse únicamente contra una base MongoDB aislada cuyo nombre termine en `_test`. No ejecutar pruebas destructivas contra bases de desarrollo compartidas ni producción.

La implementación está integrada en `main`. La validación local indicada arriba permanece pendiente de evidencia; no se afirma que haya sido ejecutada.
