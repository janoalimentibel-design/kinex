# Semana de viaje: incorporación de los ejercicios nuevos

Se mantienen los cinco bloques, el orden de las sesiones pendientes y el objetivo
de unos 30–35 minutos por sesión. Los cambios sustituyen ejercicios; no agregan
nuevas series a la base. No se programan aumentos automáticos de carga.

## Piernas y core

| Ejercicio | Series | Repeticiones o tiempo | Descanso |
| --- | --- | --- | --- |
| Banded squat + lateral leg | 3 | 6–8 por lado | 75–90 s |
| Single leg hip thrust | 3 | 8–10 por lado | 75–90 s |
| Elevación de talones de pie con apoyo | 2 | 12–15 | 45–60 s |
| Curl de isquios sentado con banda | 2 | 10–15 por lado | 45–60 s |
| Dead Bug | 2 | 6–8 por lado | 45–60 s |

Banded squat sustituye a Sit-to-Stand y añade el componente de abducción después
de la sentadilla. Single leg hip thrust sustituye al puente bilateral y mantiene
el empuje de cadera, con énfasis en una pierna. Necesita un banco firme.

Las variantes de glúteos permiten cambiar ese hip thrust por Quadruped kickback
(2 × 10–12 por lado, 45–60 s) cuando no hay banco, o por el puente bilateral.
Quadruped kickback es una alternativa de control con menor demanda, no una carga
equivalente al hip thrust unilateral.

Hams bridge steps puede sustituir al curl sentado: 2 × 4–6 salidas y regresos,
descansando 75 s. Cada salida y vuelta completa cuenta como una repetición. El curl
con banda permite mantener la flexión de rodilla; los pasos en puente modifican
la palanca al alejar los talones. Se elige una variante de isquios, no ambas.

## Piernas y estabilidad

| Ejercicio | Series | Repeticiones o tiempo | Descanso |
| --- | --- | --- | --- |
| Estocada hacia atrás asistida | 3 | 10–15 | 75–90 s |
| Split stance deadlift | 3 | 8–10 por lado | 75–90 s |
| Elevación de talones de pie con apoyo | 2 | 12–15 | 45–60 s |
| Pallof Press | 2 | 8–10 por lado | 45–60 s |
| Flutter kicks | 2 | 15–20 s | 60 s |

Split stance deadlift sustituye al puente repetido y añade una bisagra de cadera
con apoyo escalonado. Empezar ensayando sin carga; la ficha explica el recorrido
y las opciones de carga. Flutter kicks sustituye a Bird Dog en este bloque.
Se conserva Pallof para mantener un patrón distinto de control del tronco.

El lugar de Flutter kicks permite elegir una sola de estas variantes:

- Dead Bug: alternativa más simple.
- Side kick through: avanzado, 2 × 4–6 por lado, 60–75 s.
- Bumper dead bug: avanzado, 2 × 6–8, 60–75 s; requiere disco.
- Alt tuck ups: avanzado, 2 × 6–8 por lado, 60–75 s.

Las opciones avanzadas no entran automáticamente. Se sustituyen desde Hoy y no
se combinan entre sí en el mismo lugar de la rutina. Se mantiene la regla vigente
de probar una serie fácil y ajustar la dificultad a la calidad del movimiento.

## Esfuerzo, tiempo y continuidad

Los dos primeros ejercicios de cada bloque son los principales: mantener la
referencia existente de 2–3 repeticiones en reserva. Los complementarios conservan
3–4 y se prioriza el control del movimiento. La entrada en calor de 4–5 minutos y
los descansos forman parte del objetivo de tiempo. Agregar gimnasio puede alargar
la sesión; la interfaz lo diferencia de la base.

Ambos días mantienen un patrón de rodilla, trabajo de cadera, gemelos y tronco.
Si se omite uno, el otro conserva esos patrones aunque disminuye el volumen de
piernas y se pierde la variedad del bloque omitido. Espalda y pecho aparecen en
dos bloques superiores; bíceps, trabajo directo de tríceps y elevaciones laterales
dependen más de sus días específicos. Si solo entran cuatro sesiones, continuar
con la pendiente antes de repetir otra; no comprimir las series omitidas en un día.

## Persistencia

La revisión `2026-11-30-bandas-r5` actualiza solamente las dos listas anteriores
intactas, identificadas por su título y ejercicios, incluso si la sesión pendiente
se desplazó de fecha. Los registros, elecciones manuales, listas reordenadas,
reemplazos y extras se conservan. Las sesiones antiguas conservan su prescripción.
No se cambia el esquema de la base ni el formato de backups.

## Verificación

- 332 pruebas unitarias aprobadas en 35 archivos.
- Chromium completo: 209 escenarios aprobados y una prueba opcional omitida por requerir un backup privado.
- WebKit: 10 escenarios de viaje aprobados, incluidos carga, migración, variantes y persistencia.
- Build TypeScript/Vite y revisión visual móvil de ambos bloques aprobados.
- Seis capturas con datos ficticios en `verification/routine-v368/`.
