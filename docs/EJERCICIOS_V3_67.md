# Nueve ejercicios solicitados con fotos

Se agregan nueve fichas, con los nombres pedidos, instrucciones en español y tres
fotos por ejercicio. No se modifica la rutina programada ni las elecciones o los
registros guardados.

## Catálogo y sugerencias

| Ejercicio | Grupo | Disponibilidad automática |
| --- | --- | --- |
| Single leg hip thrust | Piernas | Sin peso |
| Hams bridge steps | Piernas | Sin peso |
| Quadruped kickback | Piernas | Sin peso |
| Flutter kicks | Core | Sin peso |
| Split stance deadlift | Piernas | Sin peso o mancuernas |
| Banded squat + lateral leg | Piernas | Con banda |
| Side kick through | Core | Avanzado, elección manual |
| Bumper dead bug | Core | Avanzado, elección manual |
| Alt tuck ups | Core | Avanzado, elección manual |

Los seis primeros participan en la rotación existente según grupo, modo, historial
y filtros. Flutter kicks comparte patrón de control de piernas boca arriba con
Dead Bug y Heel Taps para evitar redundancia en la selección automática. Se mantiene
la política de ejercicios avanzados; no se agregan nuevas excepciones automáticas.

Hams bridge steps corresponde al puente con pasos de talón de ida y vuelta.
Quadruped kickback es la patada de glúteo con rodilla flexionada sin banda.
Split stance deadlift es la bisagra B-stance con apoyo de la punta trasera.
La ficha Bumper dead bug representa la variante coordinada con disco sostenido
con ambas manos y ambas piernas juntas que se alargan y recogen al mover el disco.

## Imágenes

Generadas con la herramienta integrada ImageGen. Los prompts completos se guardan
en `assets-src/exercises/<slug>/prompt.txt`. Para Hams bridge steps,
`prompt-final.txt` registra la corrección de la postura final.

Cada `sequence.png` contiene tres tomas independientes. Se separan en tercios,
retirando dos píxeles del borde, para obtener `inicio.png`, `medio.png` y `final.png`.
Bumper dead bug usa los límites reales de los paneles (0, 690, 1418 y 2206 píxeles)
porque la fuente tiene paneles de distinta anchura.
En Hams bridge steps se conservaron Inicio y Medio originales y se reemplazó solo
Final con el panel corregido. La galería sirve fotos individuales, sin texto ni
separadores. Las fotos de Flutter kicks muestran la variante con cabeza y hombros
levemente elevados; la ficha también permite apoyar la cabeza.

Regeneración:

```sh
npm run images -- single-leg-hip-thrust hams-bridge-steps quadruped-kickback flutter-kicks side-kick-through split-stance-deadlift banded-squat-lateral-leg bumper-dead-bug alt-tuck-ups
```

Las pruebas nuevas verifican aparición real de los seis ejercicios elegibles con
el catálogo completo, historial de sesiones y modos compatibles; conservación de
selección y series; búsqueda móvil, fotos, ampliación, cierre y agregado persistente.

## Validación

- Vitest: 310/310 pruebas aprobadas.
- Chromium: 204 escenarios aprobados; una prueba opcional omitida por requerir un backup privado.
- WebKit: las nueve altas aprobadas; Bumper revalidado después de corregir el recorte.
- Build y control de assets aprobados: 671 archivos referenciados sin duplicados por hash.
- Revisión visual de las nueve secuencias y capturas móviles en `verification/a3-fase2/`.
