# Informe de pruebas y validación

**Fecha de corte documental:** 1 de diciembre de 2026

**Propósito:** registrar resultados reproducibles y distinguir las comprobaciones ejecutadas de las no ejecutadas.

## 1. Alcance de pruebas del backend

El proyecto usa el ejecutor nativo `node:test` mediante:

```bash
cd backend
npm test
```

La carpeta `backend/test` contiene pruebas para, entre otros, los siguientes módulos:

| Área | Archivos de prueba identificados |
|---|---|
| Solicitudes y seguimiento | `applicantSubmission.test.js`, `application.validator.test.js`, `applicationTracking.test.js`, `applicationAssignment.test.js` |
| Autorización y estados | `authorize.test.js`, `applicationStatus.test.js`, `states.test.js` |
| Evaluación y políticas | `evaluation.test.js`, `evaluation.po03.test.js`, `policy.validator.test.js` |
| Reconsideración e historial | `reconsideration.test.js`, `internalHistory.test.js` |
| Mora y pagos | `arrears.test.js`, `arrearsMonitoring.test.js`, `payments.test.js`, `finance.test.js`, `loan.service.test.js` |
| Reestructuración | `restructuring.domain.test.js`, `restructuring.permissions.test.js`, `restructuring.validator.test.js` |
| Reportes y auditoría | `report.service.test.js`, `audit.service.test.js`, `auditQuery.service.test.js`, `immutability.test.js` |
| Integración | `integration.flow.test.js` |

## 2. Prueba de integración PO-12

`backend/test/integration.flow.test.js` recorre un flujo real de API contra MongoDB. Incluye autenticación, permisos, solicitud pública, asignación, evaluación, decisión, formalización, desembolso, cronograma, mora, pagos, historial, reconsideración, reestructuración y restricciones de castigo.

La prueba está condicionada a que `TEST_DATABASE_URL` apunte a una base cuyo nombre termine en `_test`. Al finalizar ejecuta `dropDatabase` sobre esa base. Por seguridad:

- No ejecutar con la URI de desarrollo o producción.
- No usar una base compartida.
- Confirmar el nombre de la base antes de ejecutar.
- Si no se configura una URI con sufijo `_test`, la prueba queda omitida.

## 3. Evidencia de ejecución (1 de diciembre de 2026)

Ejecuciones realizadas sobre la revisión base `af3f04b` de la rama `main`, con el árbol de trabajo sin commit. Versiones observadas: Node.js `v24.21.0` y npm `11.19.0`.

| Comando / destino | Resultado observado |
|---|---|
| `npm.cmd test` con `TEST_DATABASE_URL` apuntando a `microcredito_test` | Código de salida 0; 168 pruebas aprobadas, 0 fallidas, 0 canceladas y 0 omitidas. Incluye los 13 casos de la integración PO-12. |
| `npm.cmd test` sin `TEST_DATABASE_URL` | Código de salida 0; 155 pruebas aprobadas, 0 fallidas y 0 canceladas. La suite de integración PO-12 se omitió como está configurado. |

La URI no se registra en este informe. Se verificó el clúster y el nombre `microcredito_test` antes de la ejecución; el hook de integración elimina esa base de pruebas al finalizar.

## 4. Procedimiento recomendado para cerrar validación

### Backend: pruebas unitarias y de servicio

```bash
cd backend
npm test
```

Registrar fecha, versión de Node.js, cantidad de pruebas aprobadas/fallidas/omitidas y salida de errores.

### Prisma

```bash
cd backend
npx prisma format
npx prisma validate
npx prisma generate
```

Ejecutar `db push` únicamente cuando el equipo lo requiera y contra la base correcta; no forma parte de una prueba inocua de documentación.

### Integración PO-12

Configurar `TEST_DATABASE_URL` en el entorno local con una base MongoDB desechable cuyo nombre termine en `_test`, verificar la URI y ejecutar la prueba. La suite puede eliminar esa base al finalizar.

### Frontend

```bash
cd frontend
npm run build
```

## 5. Alcance de esta ejecución

Esta validación cubrió la suite backend con y sin MongoDB de pruebas. No se ejecutaron `prisma validate`, `prisma generate` ni `npm run build` del frontend; esos comandos permanecen como comprobaciones opcionales para una validación de entrega más amplia.

## 6. Criterio de cierre

Los criterios de cierre de las pruebas backend y de la integración PO-12 se cumplen con las ejecuciones reproducibles registradas en la sección 3. Los resultados corresponden a la revisión base indicada y a los cambios sin commit del árbol de trabajo; cualquier nueva modificación requiere volver a ejecutar las pruebas pertinentes.
