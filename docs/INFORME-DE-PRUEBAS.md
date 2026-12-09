# Informe de pruebas y validación

**Proyecto:** Plataforma de Microcrédito y Decisión de Préstamos  
**Corte documental:** 9 de diciembre de 2026
**Propósito:** registrar evidencia reproducible de validación técnica y funcional.

## Estado al crear este documento

No se dispone en este corte de evidencia consolidada y verificable de una ejecución reciente de todas las pruebas, validaciones de Prisma y build del frontend sobre el estado actual de `main`.

Por tanto:
- La presencia de archivos de prueba no se interpreta como prueba ejecutada.
- La integración de una PR no se interpreta como evidencia de build o pruebas locales satisfactorias.
- Los estados de implementación de la [matriz de trazabilidad](MATRIZ-TRAZABILIDAD-PO.md) describen código integrado, no aceptación de pruebas.
- No se registran resultados, fechas, versiones o entornos que no hayan sido observados.

## Registro de ejecuciones

Completar una fila por comando ejecutado. Adjuntar salida resumida o referencia a la evidencia conservada por el equipo.

| Fecha y hora | Rama / commit | Entorno | Comando o escenario | Resultado | Evidencia / observaciones |
|---|---|---|---|---|---|
| 2026-12-09 | `sustentacion-andres-felipe-rios-castano` / cambios sin commit | Windows, Node.js 24.21.0, backend | Backend: `npm test` | 165 pruebas aprobadas, 0 fallidas | La integración PO-12 quedó omitida porque no se configuró `TEST_DATABASE_URL` con una base aislada `_test`. |
| 2026-12-09 | `sustentacion-andres-felipe-rios-castano` / cambios sin commit | Prisma 6.19.3, backend | Prisma: `prisma validate` y `prisma generate` | Aprobados | Cliente generado desde el esquema actualizado. |
| 2026-12-09 | `sustentacion-andres-felipe-rios-castano` / cambios sin commit | Colección local | Validación JSON de la colección Postman | Aprobada; solicitudes HTTP pendientes | La colección está lista para importar; todavía no se ha ejecutado contra una API conectada a base de datos. |
| Pendiente | Pendiente | Pendiente | Frontend: `npm run build` | No ejecutado en este corte | Registrar resultado |
| Pendiente | Pendiente | Base MongoDB aislada | PO-12: `node --test test/integration.flow.test.js` | Pendiente | Requiere `TEST_DATABASE_URL` con nombre terminado en `_test`; elimina esa base al finalizar |

## Validaciones dirigidas sugeridas

Ejecutar desde `backend`, según los cambios que se estén verificando:

- Autenticación y autorización: pruebas de rutas, servicios y permisos.
- Elegibilidad y políticas: pruebas de evaluación y validadores de política.
- Reconsideración: pruebas de aceptación, rechazo confirmado, reasignación y conservación de decisión original.
- Mora: límites de días, monitor y deduplicación de alertas.
- Portal de cliente: seguimiento privado, consulta de préstamo y cronograma.
- Reestructuración: validadores, dominio, permisos y conservación de cronogramas.
- Auditoría: registro de eventos, consultas e inmutabilidad.

Desde `frontend`, ejecutar `npm run build` después de cambios en la interfaz o sus dependencias.

## Seguridad del entorno de pruebas

- Revisar que `DATABASE_URL` apunte a la base de desarrollo prevista antes de ejecutar comandos que accedan a la base.
- La prueba integrada PO-12 requiere `TEST_DATABASE_URL` apuntando a una base MongoDB aislada cuyo nombre termine en `_test`.
- La prueba PO-12 elimina esa base al finalizar. No ejecutarla contra una base compartida, de desarrollo o producción y obtener autorización explícita antes de lanzarla.
- No copiar valores de archivos `.env` al informe ni a la documentación.
- No registrar tokens, contraseñas, datos personales ni credenciales en las evidencias.

## Criterio para cerrar PO-12

PO-12 solo debe marcarse como validado cuando se haya ejecutado el flujo integrado sobre una base aislada, se hayan revisado los resultados, se hayan resuelto o aceptado explícitamente los fallos y se haya conservado evidencia suficiente para reproducir la ejecución.



## Regresión de sustentación: espera después de mora saldada

**Rama:** `sustentacion-mateo-pruebas`  
**Alcance:** cambios de los PR #58 y #59 integrados en `main`.

Se añadieron escenarios automatizados para:

- Cumplimiento exacto del mínimo de días configurado.
- Incumplimiento cuando falta un día para completar la espera.
- Fecha futura de mora saldada, que debe quedar como no evaluable y requerir revisión manual.
- Política con espera de cero días.
- Orden cronológico descendente de los antecedentes de mora saldada.
- Integración del historial de pagos con `evaluateApplication`, persistencia del criterio en la evaluación y registro de auditoría.

**Archivos cubiertos:**

- `backend/test/evaluation.test.js`
- `backend/test/internalHistory.test.js`
- `backend/test/loan.service.test.js`

**Ejecución pendiente:** estos casos fueron incorporados a la rama, pero todavía deben ejecutarse en un entorno local. Desde `backend`:

```bash
node --test test/evaluation.test.js
node --test test/internalHistory.test.js
node --test test/policy.validator.test.js
node --test test/loan.service.test.js
npm test
```

Registrar aquí los resultados reales después de ejecutar los comandos. No se considera aprobada la suite por el solo hecho de haber añadido los casos.
