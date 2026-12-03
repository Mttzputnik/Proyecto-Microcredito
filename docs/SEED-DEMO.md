# Datos demostrativos

## Ejecución

Desde la carpeta `backend`:

```bash
npm install
npx prisma generate
npm run seed:demo
```

El script carga datos de demostración en la base indicada por `DATABASE_URL`. Está bloqueado cuando `NODE_ENV=production`, no elimina documentos y no actualiza registros que ya existan. Sus claves de identificación usan el prefijo `DEMO` o correos `@microcredito.local`; puede ejecutarse nuevamente para completar una carga interrumpida sin duplicar los registros que identifica.

Antes de ejecutarlo, verifica que `DATABASE_URL` apunta a tu base local de desarrollo. No compartas su URI. Si quieres cambiar la contraseña inicial de las cuentas demo nuevas, define `DEMO_SEED_PASSWORD` en el entorno antes de ejecutar. La contraseña predeterminada es `DemoMicrocredito2026!`. Las cuentas demo preexistentes conservan su contraseña y estado; el script no las reactiva ni restablece credenciales.

## Cuentas funcionales creadas

| Rol | Correo |
|---|---|
| Oficial de crédito | `demo.oficial1@microcredito.local` |
| Segundo oficial de crédito | `demo.oficial2@microcredito.local` |
| Analista de riesgo | `demo.riesgo@microcredito.local` |
| Área administrativa | `demo.administrativo@microcredito.local` |
| Comité supervisor | `demo.comite@microcredito.local` |

La contraseña inicial común solo aplica a las cuentas creadas por primera vez por este script. El script no crea ni modifica el usuario `ADMIN`; ese usuario se administra por separado mediante `npm run admin:bootstrap`.

## Escenarios incluidos

- Solicitud asignada en estado `UNDER_REVIEW`, con verificación de residencia demostrativa.
- Solicitud rechazada con decisión justificada y reconsideración pendiente asignada a un oficial diferente.
- Solicitud aprobada con decisión, préstamo activo, cronograma generado con la función financiera del proyecto, pago parcial, clasificación de mora y alertas creadas por el monitor real.
- Registros de auditoría asociados a los datos demostrativos.

La política de crédito de referencia se crea inactiva y se identifica expresamente como demostrativa. Las evaluaciones asociadas son registros históricos ilustrativos: no son resultado de ejecutar el motor de elegibilidad y no habilitan nuevas evaluaciones. Para probar una evaluación real debe registrarse una política institucional vigente, completa y aprobada, siguiendo las reglas de PO.

No se crea una política de reestructuración ni acuerdos de reestructuración porque los parámetros de dicha política deben proceder de una definición aprobada; el script no inventa esos valores. Una vez exista esa definición, el escenario correspondiente podrá agregarse respetando el servicio de reestructuración.

## Seguridad y límites

- No ejecutar contra producción ni contra una base que contenga información real.
- El script no limpia ni reinicia la base.
- Los correos, documentos, números de solicitud y pagos creados son ficticios.
- Los datos de seguimiento son credenciales demostrativas; no deben utilizarse fuera del entorno local.
- Las operaciones se hacen directamente con Prisma para preparar escenarios de prueba; por eso no deben interpretarse como evidencia de que cada flujo fue ejecutado mediante su API HTTP.
