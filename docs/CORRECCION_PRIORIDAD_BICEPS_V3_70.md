# Prioridad de bíceps según actividad — v3.70

La apertura automática conservaba únicamente el orden de fechas. Así podía mostrar un segundo bloque de pecho mientras seguía pendiente el trabajo directo de bíceps. La comprobación móvil anterior no incluía un lunes con pecho efectivamente realizado.

La rutina de casa ahora consulta los grupos de los ejercicios registrados de esta semana. Si ya se hizo pecho y todavía no bíceps, intercambia el bloque intacto de Espalda y bíceps con el de Pecho, hombros y tríceps cuando este último aparecía primero. Se aplica también sobre un miércoles ya preparado por v3.69.

No se cuentan como realizados los títulos ni las selecciones sin marcar. La priorización no mueve bloques con ejercicios realizados, series parciales, guardados, notas, decisiones manuales o bloqueos. El resto de la rutina conserva su orden, equipo y dosis. No se agregaron ejercicios ni fotos.

Verificación con fixtures sintéticos: historial de pecho realizado, pecho solo planificado, bíceps ya realizado, fechas fuera de la semana, sesiones manuales y registradas, migración desde las dos versiones instaladas, recarga y avance al jueves. La prueba específica fallaba antes de la corrección. Pruebas unitarias, build y recorridos móviles en Chromium y WebKit aprobados. Los datos personales de validación se conservan fuera del repositorio.
