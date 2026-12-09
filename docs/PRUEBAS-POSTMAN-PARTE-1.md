# Pruebas de Postman - Parte 1

## Preparación

1. Verifica que `backend/.env` apunte a una base de datos local o de pruebas, nunca a producción.
2. Desde `backend`, instala dependencias, genera Prisma y prepara la base según el README. Para usar las credenciales de ejemplo, ejecuta `npm run seed:demo`.
3. Inicia el backend con `npm run dev`.
4. Importa `POSTMAN-PARTE-1.postman_collection.json` en Postman. Si tus cuentas demo usan otra contraseña, edita `riskPassword` y `officerPassword` en las variables de la colección.

## Ejecución

Ejecuta la colección en orden. Crea una política con el mínimo de 30 días, comprueba que un valor negativo devuelve HTTP 400, crea otra política omitiendo el parámetro y evalúa una solicitud asignada en estado `UNDER_REVIEW`. El listado selecciona automáticamente la primera solicitud en revisión del oficial; puedes definir `applicationId` manualmente para elegir otra.

La evaluación con política configurada comprueba que aparezca `DELINQUENCY_WAIT_PERIOD` con un detalle y estado `PASS` o `FAIL`. La colección espera `PASS` por defecto; cambia `expectedWaitStatus` a `FAIL` para un escenario con una mora saldada reciente.

## Escenarios de historial

El seed demo tiene una solicitud en revisión sin mora saldada previa, útil para verificar el caso sin antecedentes. No contiene un escenario garantizado de mora ya saldada recientemente. Para probar ese caso, prepara en la base local un préstamo histórico del mismo solicitante, salda una cuota después de su vencimiento y luego evalúa una nueva solicitud de ese solicitante. No uses una mora activa: es un criterio distinto.

Si la cuenta demo ya existía y no acepta la contraseña de ejemplo, usa las credenciales configuradas para esa cuenta o crea usuarios demo nuevos en una base local desechable.
