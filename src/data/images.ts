// Mapa de imágenes por ejercicio y fase.
// Los WebP se generan con `npm run images` desde los originales de assets-src/
// (archivados fuera del bundle). Validación: `npm run check:assets`.
// Rutas como literales a propósito: scripts/check-assets.mjs las parsea estáticamente.
export interface ExerciseImages {
  thumb: string;
  phases: { Inicio: string; Medio: string; Final: string };
  /** Los isométricos muestran una postura útil, no tres fotogramas artificiales. */
  display?: 'sequence' | 'hold';
  /** Solo las fases que aportan información; permite omitir intermedios redundantes. */
  visiblePhases?: ('Inicio' | 'Medio' | 'Final')[];
  note?: string;
  instructions?: Partial<Record<'Inicio' | 'Medio' | 'Final' | 'Posición', string>>;
}

export const REAL_IMAGES: Record<string, ExerciseImages> = {
  bent_over_dumbbell_row: {
    thumb: './assets/exercises/bent-over-dumbbell-row-v372/thumb.webp',
    phases: {
      Inicio: './assets/exercises/bent-over-dumbbell-row-v372/inicio.webp',
      Medio: './assets/exercises/bent-over-dumbbell-row-v372/medio.webp',
      Final: './assets/exercises/bent-over-dumbbell-row-v372/final.webp',
    },
    instructions: {
      Inicio: 'Incliná el torso desde la cadera, con rodillas suaves y espalda neutra. Dejá las pesas debajo de los hombros.',
      Medio: 'Llevá los codos hacia atrás, cerca del cuerpo, sin cambiar la inclinación del tronco.',
      Final: 'Terminá con las pesas junto a las costillas bajas y los hombros lejos de las orejas. Volvé lentamente.',
    },
  },
  bumper_dead_bug: {
    thumb: './assets/exercises/bumper-dead-bug/thumb.webp',
    phases: {
      Inicio: './assets/exercises/bumper-dead-bug/inicio.webp',
      Medio: './assets/exercises/bumper-dead-bug/medio.webp',
      Final: './assets/exercises/bumper-dead-bug/final.webp',
    },
    instructions: {
      Inicio: 'Boca arriba con la cabeza apoyada, sostené el disco sobre el pecho y juntá las piernas con rodillas a 90 grados.',
      Medio: 'Llevá el disco hacia atrás mientras alargás ambas piernas juntas en diagonal, sin despegar la zona lumbar.',
      Final: 'Extendé brazos y piernas solo hasta donde controles la pelvis; regresá el disco sobre el pecho y ambas rodillas juntas a 90 grados.',
    },
  },
  single_leg_hip_thrust: {
    thumb: './assets/exercises/single-leg-hip-thrust/thumb.webp',
    phases: {
      Inicio: './assets/exercises/single-leg-hip-thrust/inicio.webp',
      Medio: './assets/exercises/single-leg-hip-thrust/medio.webp',
      Final: './assets/exercises/single-leg-hip-thrust/final.webp',
    },
    instructions: {
      Inicio: 'Apoyá la parte alta de la espalda en el banco y dejá un solo pie firme en el suelo.',
      Medio: 'Empujá con el pie de apoyo y elevá la pelvis sin girarla.',
      Final: 'Alineá hombros, cadera y rodilla de apoyo; bajá despacio y repetí del otro lado.',
    },
  },
  hams_bridge_steps: {
    thumb: './assets/exercises/hams-bridge-steps/thumb.webp',
    phases: {
      Inicio: './assets/exercises/hams-bridge-steps/inicio.webp',
      Medio: './assets/exercises/hams-bridge-steps/medio.webp',
      Final: './assets/exercises/hams-bridge-steps/final.webp',
    },
    instructions: {
      Inicio: 'Armá un puente con hombros en el suelo, talones cerca y cadera elevada.',
      Medio: 'Alejá un talón con un paso corto y después adelantá el otro.',
      Final: 'Frená con las rodillas todavía algo flexionadas y regresá con pasos cortos sin dejar caer la pelvis.',
    },
  },
  quadruped_kickback: {
    thumb: './assets/exercises/quadruped-kickback/thumb.webp',
    phases: {
      Inicio: './assets/exercises/quadruped-kickback/inicio.webp',
      Medio: './assets/exercises/quadruped-kickback/medio.webp',
      Final: './assets/exercises/quadruped-kickback/final.webp',
    },
    instructions: {
      Inicio: 'Colocá manos bajo hombros y rodillas bajo caderas, con la espalda estable.',
      Medio: 'Elevá una pierna hacia atrás manteniendo la rodilla flexionada.',
      Final: 'Frená cuando el muslo se alinee con el torso; volvé sin arquear la espalda y alterná lados.',
    },
  },
  flutter_kicks: {
    thumb: './assets/exercises/flutter-kicks/thumb.webp',
    phases: {
      Inicio: './assets/exercises/flutter-kicks/inicio.webp',
      Medio: './assets/exercises/flutter-kicks/medio.webp',
      Final: './assets/exercises/flutter-kicks/final.webp',
    },
    instructions: {
      Inicio: 'Acostate boca arriba y elevá ambas piernas hasta poder mantener la pelvis estable.',
      Medio: 'Bajá un poco una pierna mientras la otra queda más alta.',
      Final: 'Intercambiá la altura de las piernas con patadas cortas, sin arquear la zona lumbar.',
    },
  },
  side_kick_through: {
    thumb: './assets/exercises/side-kick-through/thumb.webp',
    phases: {
      Inicio: './assets/exercises/side-kick-through/inicio.webp',
      Medio: './assets/exercises/side-kick-through/medio.webp',
      Final: './assets/exercises/side-kick-through/final.webp',
    },
    instructions: {
      Inicio: 'Empezá en cuadrupedia con las rodillas apenas despegadas del suelo.',
      Medio: 'Levantá una mano y pasá la pierna contraria por debajo del cuerpo, girando sobre el pie de apoyo.',
      Final: 'Extendé esa pierna hacia el costado sin sentarte; deshacé el giro y alterná lados.',
    },
  },
  split_stance_deadlift: {
    thumb: './assets/exercises/split-stance-deadlift/thumb.webp',
    phases: {
      Inicio: './assets/exercises/split-stance-deadlift/inicio.webp',
      Medio: './assets/exercises/split-stance-deadlift/medio.webp',
      Final: './assets/exercises/split-stance-deadlift/final.webp',
    },
    instructions: {
      Inicio: 'Adelantá un pie y apoyá la punta del otro algo atrás, con las mancuernas junto a los muslos.',
      Medio: 'Llevá la cadera hacia atrás y bajá las cargas cerca de la pierna delantera.',
      Final: 'Frená la bajada antes de perder la espalda neutra y volvé de pie empujando con el pie delantero.',
    },
  },
  banded_squat_lateral_leg: {
    thumb: './assets/exercises/banded-squat-lateral-leg/thumb.webp',
    phases: {
      Inicio: './assets/exercises/banded-squat-lateral-leg/inicio.webp',
      Medio: './assets/exercises/banded-squat-lateral-leg/medio.webp',
      Final: './assets/exercises/banded-squat-lateral-leg/final.webp',
    },
    instructions: {
      Inicio: 'Con la minibanda por encima de las rodillas, bajá a una sentadilla de profundidad cómoda.',
      Medio: 'Volvé de pie manteniendo las rodillas alineadas con los pies.',
      Final: 'Separá una pierna hacia el costado sin inclinar el torso; apoyá y alterná el lado en la siguiente repetición.',
    },
  },
  alt_tuck_ups: {
    thumb: './assets/exercises/alt-tuck-ups/thumb.webp',
    phases: {
      Inicio: './assets/exercises/alt-tuck-ups/inicio.webp',
      Medio: './assets/exercises/alt-tuck-ups/medio.webp',
      Final: './assets/exercises/alt-tuck-ups/final.webp',
    },
    instructions: {
      Inicio: 'Acostate boca arriba con las piernas largas y los brazos extendidos detrás de la cabeza.',
      Medio: 'Elevá el torso y acercá una rodilla mientras llevás las manos hacia esa pierna.',
      Final: 'Completá el acercamiento sin impulso, volvé despacio al suelo y repetí con la otra rodilla.',
    },
  },
  kettlebell_sit_to_stand: {
    thumb: './assets/exercises/kettlebell-sit-to-stand-v365/thumb.webp',
    phases: {
      Inicio: './assets/exercises/kettlebell-sit-to-stand-v365/inicio.webp',
      Medio: './assets/exercises/kettlebell-sit-to-stand-v365/medio.webp',
      Final: './assets/exercises/kettlebell-sit-to-stand-v365/final.webp',
    },
  },
  supported_kettlebell_row: {
    thumb: './assets/exercises/supported-kettlebell-row-v365/thumb.webp',
    phases: {
      Inicio: './assets/exercises/supported-kettlebell-row-v365/inicio.webp',
      Medio: './assets/exercises/supported-kettlebell-row-v365/medio.webp',
      Final: './assets/exercises/supported-kettlebell-row-v365/final.webp',
    },
  },
  seated_band_leg_curl: {
    thumb: './assets/exercises/seated-band-leg-curl-v363/thumb.webp',
    phases: {
      Inicio: './assets/exercises/seated-band-leg-curl-v363/inicio.webp',
      Medio: './assets/exercises/seated-band-leg-curl-v363/medio.webp',
      Final: './assets/exercises/seated-band-leg-curl-v363/final.webp',
    },
    instructions: {
      Inicio: 'Empezá con el talón adelantado y el otro pie firme.',
      Medio: 'Doblá la rodilla manteniendo el muslo quieto.',
      Final: 'Llevá el talón debajo del asiento y volvé despacio.',
    },
  },
  supine_band_pullover: {
    thumb: './assets/exercises/supine-band-pullover-v363/thumb.webp',
    phases: {
      Inicio: './assets/exercises/supine-band-pullover-v363/inicio.webp',
      Medio: './assets/exercises/supine-band-pullover-v363/medio.webp',
      Final: './assets/exercises/supine-band-pullover-v363/final.webp',
    },
    instructions: {
      Inicio: 'Acostate con el anclaje bajo detrás de la cabeza.',
      Medio: 'Pasá las manos por encima del pecho con los codos apenas flexionados.',
      Final: 'Llevá las manos hacia los muslos sin arquear la espalda.',
    },
  },
  concentration_curl: {
    thumb: './assets/exercises/concentration-curl-v354/thumb.webp',
    phases: {
      Inicio: './assets/exercises/concentration-curl-v354/inicio.webp',
      Medio: './assets/exercises/concentration-curl-v354/medio.webp',
      Final: './assets/exercises/concentration-curl-v354/final.webp',
    },
    instructions: {
      Inicio: 'Sentado, brazo apoyado por dentro del muslo y mancuerna abajo.',
      Medio: 'Doblá el codo sin despegar el brazo del muslo.',
      Final: 'Acercá la mancuerna al hombro y después bajá despacio.',
    },
  },
  cable_overhead_triceps: {
    thumb: './assets/exercises/cable-overhead-triceps-v354/thumb.webp',
    phases: {
      Inicio: './assets/exercises/cable-overhead-triceps-v354/inicio.webp',
      Medio: './assets/exercises/cable-overhead-triceps-v354/medio.webp',
      Final: './assets/exercises/cable-overhead-triceps-v354/final.webp',
    },
    instructions: {
      Inicio: 'Polea baja detrás; manos detrás de la cabeza y codos hacia arriba.',
      Medio: 'Extendé los codos manteniendo los brazos junto a la cabeza.',
      Final: 'Terminá con los brazos extendidos arriba; volvé doblando los codos.',
    },
  },
  decline_barbell_press: {
    thumb: './assets/exercises/decline-barbell-press-v354/thumb.webp',
    phases: {
      Inicio: './assets/exercises/decline-barbell-press-v354/inicio.webp',
      Medio: './assets/exercises/decline-barbell-press-v354/medio.webp',
      Final: './assets/exercises/decline-barbell-press-v354/final.webp',
    },
    instructions: {
      Inicio: 'Cabeza más baja que la cadera, pies sujetos y barra cerca del pecho bajo.',
      Medio: 'Empujá la barra hacia arriba sin despegar la espalda del banco.',
      Final: 'Extendé los brazos sin bloquear fuerte los codos y bajá controlando.',
    },
  },
  neutral_lat_pulldown: {
    thumb: './assets/exercises/neutral-lat-pulldown-v354/thumb.webp',
    phases: {
      Inicio: './assets/exercises/neutral-lat-pulldown-v354/inicio.webp',
      Medio: './assets/exercises/neutral-lat-pulldown-v354/medio.webp',
      Final: './assets/exercises/neutral-lat-pulldown-v354/final.webp',
    },
    instructions: {
      Inicio: 'Sentado con muslos sujetos, palmas enfrentadas y brazos arriba.',
      Medio: 'Bajá los codos sin balancear el torso.',
      Final: 'Acercá el agarre al pecho alto y volvé despacio.',
    },
  },
  front_raise_db: {
    thumb: './assets/exercises/front-raise-db-v354/thumb.webp',
    phases: {
      Inicio: './assets/exercises/front-raise-db-v354/inicio.webp',
      Medio: './assets/exercises/front-raise-db-v354/medio.webp',
      Final: './assets/exercises/front-raise-db-v354/final.webp',
    },
    instructions: {
      Inicio: 'De pie, mancuernas delante de los muslos.',
      Medio: 'Elevá los brazos al frente sin impulsarte con el torso.',
      Final: 'Llegá aproximadamente a la altura de los hombros y bajá despacio.',
    },
  },
  seated_calf_raise_db: {
    thumb: './assets/exercises/seated-calf-raise-db-v354/thumb.webp',
    phases: {
      Inicio: './assets/exercises/seated-calf-raise-db-v354/inicio.webp',
      Medio: './assets/exercises/seated-calf-raise-db-v354/medio.webp',
      Final: './assets/exercises/seated-calf-raise-db-v354/final.webp',
    },
    instructions: {
      Inicio: 'Sentado, rodillas dobladas y mancuernas sobre los muslos.',
      Medio: 'Elevá los talones manteniendo el antepié apoyado.',
      Final: 'Pausá con los talones arriba y bajá sin rebotar.',
    },
  },
  kneeling_cable_crunch: {
    thumb: './assets/exercises/kneeling-cable-crunch-v354/thumb.webp',
    phases: {
      Inicio: './assets/exercises/kneeling-cable-crunch-v354/inicio.webp',
      Medio: './assets/exercises/kneeling-cable-crunch-v354/medio.webp',
      Final: './assets/exercises/kneeling-cable-crunch-v354/final.webp',
    },
    instructions: {
      Inicio: 'De rodillas frente a la polea alta, sujetá la cuerda junto a la cabeza.',
      Medio: 'Acercá las costillas a la pelvis al curvar el tronco.',
      Final: 'Terminá la contracción sin sentarte sobre los talones y volvé despacio.',
    },
  },
  decline_bench_crunch: {
    thumb: './assets/exercises/decline-bench-crunch-v344/thumb.webp',
    visiblePhases: ['Inicio', 'Final'],
    phases: {
      Inicio: './assets/exercises/decline-bench-crunch-v344/apoyado.webp',
      Medio: './assets/exercises/decline-bench-crunch-v344/elevado.webp',
      Final: './assets/exercises/decline-bench-crunch-v344/elevado.webp',
    },
    instructions: {
      Inicio: 'Espalda alta y hombros apoyados en la colchoneta. Brazos cruzados; pelvis apoyada.',
      Final: 'Despegá los hombros y la espalda alta al exhalar. La pelvis sigue apoyada: no te sientes. Después bajá despacio.',
    },
    note: 'Mirá el espacio bajo los hombros: apoyados al empezar, separados al contraer. El movimiento es del tronco, no solo del cuello. Banco inclinado, sin peso.',
  },
  decline_bench_reach: {
    thumb: './assets/exercises/decline-bench-reach-v344/thumb.webp',
    visiblePhases: ['Inicio', 'Final'],
    phases: {
      Inicio: './assets/exercises/decline-bench-reach-v344/apoyado.webp',
      Medio: './assets/exercises/decline-bench-reach-v344/elevado.webp',
      Final: './assets/exercises/decline-bench-reach-v344/elevado.webp',
    },
    instructions: {
      Inicio: 'Espalda alta y hombros apoyados. Brazos estirados hacia las rodillas, sin agarrarlas.',
      Final: 'Despegá los hombros al exhalar y acercá las manos hacia las rodillas. La pelvis no se levanta. Bajá despacio.',
    },
    note: 'Los brazos acompañan el crunch: no alcanza con mover las manos. No hace falta tocar las rodillas ni llegar a sentarte.',
  },
  decline_bench_hold: {
    thumb: './assets/exercises/decline-bench-hold-v344/thumb.webp',
    display: 'hold',
    phases: {
      Inicio: './assets/exercises/decline-bench-hold-v344/sosten.webp',
      Medio: './assets/exercises/decline-bench-hold-v344/sosten.webp',
      Final: './assets/exercises/decline-bench-hold-v344/sosten.webp',
    },
    instructions: { Posición: 'Mantené los hombros separados de la colchoneta durante 8–12 segundos, con pelvis apoyada y respiración continua. No sigas subiendo y bajando.' },
    note: 'Es una pausa: sostené la postura de la foto y después bajá despacio. Son segundos, no repeticiones. No es una incorporación completa.',
  },
  standing_calf_raise: {
    thumb: './assets/exercises/standing-calf-raise-v343/thumb.webp',
    visiblePhases: ['Inicio', 'Final'],
    phases: {
      Inicio: './assets/exercises/standing-calf-raise-v343/inicio.webp',
      Medio: './assets/exercises/standing-calf-raise-v343/medio.webp',
      Final: './assets/exercises/standing-calf-raise-v343/final.webp',
    },
    instructions: {
      Inicio: 'Pies paralelos en el suelo y una mano en un apoyo firme. Podés empezar sin mancuerna.',
      Medio: 'Levantá ambos talones sin doblar las rodillas ni saltar.',
      Final: 'Pausá sobre el antepié y bajá despacio hasta apoyar los talones.',
    },
  },
  tibialis: {
    thumb: './assets/exercises/tibialis-v3/thumb.webp',
    phases: {
      Inicio: './assets/exercises/tibialis-v3/inicio.webp',
      Medio: './assets/exercises/tibialis-v3/medio.webp',
      Final: './assets/exercises/tibialis-v3/final.webp',
    },
  },
  lat_pulldown_back: {
    thumb: './assets/exercises/lat-pulldown-back/thumb.webp',
    phases: {
      Inicio: './assets/exercises/lat-pulldown-back/inicio.webp',
      Medio: './assets/exercises/lat-pulldown-back/medio.webp',
      Final: './assets/exercises/lat-pulldown-back/final.webp',
    },
  },
  serratus: {
    visiblePhases: ['Inicio', 'Final'],
    note: 'Movimiento corto de escápulas: codos estirados; empujá el piso para separar los omóplatos.',
    thumb: './assets/exercises/serratus-pushup/thumb.webp',
    phases: {
      Inicio: './assets/exercises/serratus-pushup/inicio.webp',
      Medio: './assets/exercises/serratus-pushup/medio.webp',
      Final: './assets/exercises/serratus-pushup/final.webp',
    },
  },
  chin_assist: {
    thumb: './assets/exercises/chinup-assisted/thumb.webp',
    phases: {
      Inicio: './assets/exercises/chinup-assisted/inicio.webp',
      Medio: './assets/exercises/chinup-assisted/medio.webp',
      Final: './assets/exercises/chinup-assisted/final.webp',
    },
  },
  chin_iso: {
    display: 'hold',
    thumb: './assets/exercises/chinup-isometric/thumb.webp',
    phases: {
      Inicio: './assets/exercises/chinup-isometric/inicio.webp',
      Medio: './assets/exercises/chinup-isometric/medio.webp',
      Final: './assets/exercises/chinup-isometric/final.webp',
    },
  },
  diamond_tri: {
    thumb: './assets/exercises/diamond-triceps/thumb.webp',
    phases: {
      Inicio: './assets/exercises/diamond-triceps/inicio.webp',
      Medio: './assets/exercises/diamond-triceps/medio.webp',
      Final: './assets/exercises/diamond-triceps/final.webp',
    },
  },
  tri_iso: {
    display: 'hold',
    thumb: './assets/exercises/triceps-isometric/thumb.webp',
    phases: {
      Inicio: './assets/exercises/triceps-isometric/inicio.webp',
      Medio: './assets/exercises/triceps-isometric/medio.webp',
      Final: './assets/exercises/triceps-isometric/final.webp',
    },
  },
  dips_assist: {
    thumb: './assets/exercises/dips-assisted/thumb.webp',
    phases: {
      Inicio: './assets/exercises/dips-assisted/inicio.webp',
      Medio: './assets/exercises/dips-assisted/medio.webp',
      Final: './assets/exercises/dips-assisted/final.webp',
    },
  },
  rot_expl: {
    thumb: './assets/exercises/rotations-explosive/thumb.webp',
    phases: {
      Inicio: './assets/exercises/rotations-explosive/inicio.webp',
      Medio: './assets/exercises/rotations-explosive/medio.webp',
      Final: './assets/exercises/rotations-explosive/final.webp',
    },
  },
  sissy_squat: {
    thumb: './assets/exercises/sissy-squat/thumb.webp',
    phases: {
      Inicio: './assets/exercises/sissy-squat/inicio.webp',
      Medio: './assets/exercises/sissy-squat/medio.webp',
      Final: './assets/exercises/sissy-squat/final.webp',
    },
  },
  top_hold: {
    display: 'hold',
    thumb: './assets/exercises/top-hold/thumb.webp',
    phases: {
      Inicio: './assets/exercises/top-hold/inicio.webp',
      Medio: './assets/exercises/top-hold/medio.webp',
      Final: './assets/exercises/top-hold/final.webp',
    },
  },
  hollow_reg: {
    display: 'hold',
    thumb: './assets/exercises/hollow-regressed/thumb.webp',
    phases: {
      Inicio: './assets/exercises/hollow-regressed/inicio.webp',
      Medio: './assets/exercises/hollow-regressed/medio.webp',
      Final: './assets/exercises/hollow-regressed/final.webp',
    },
  },
  bracing_90: {
    display: 'hold',
    thumb: './assets/exercises/bracing-90/thumb.webp',
    phases: {
      Inicio: './assets/exercises/bracing-90/inicio.webp',
      Medio: './assets/exercises/bracing-90/medio.webp',
      Final: './assets/exercises/bracing-90/final.webp',
    },
  },
  curl_iso: {
    display: 'hold',
    thumb: './assets/exercises/curl-isometric/thumb.webp',
    phases: {
      Inicio: './assets/exercises/curl-isometric/inicio.webp',
      Medio: './assets/exercises/curl-isometric/medio.webp',
      Final: './assets/exercises/curl-isometric/final.webp',
    },
  },
  supine_hang: {
    thumb: './assets/exercises/supine-hang-v358/thumb.webp',
    phases: {
      Inicio: './assets/exercises/supine-hang-v358/inicio.webp',
      Medio: './assets/exercises/supine-hang-v358/medio.webp',
      Final: './assets/exercises/supine-hang-v358/final.webp',
    },
    instructions: {
      Inicio: 'Preparación: pies sobre un cajón firme, brazos estirados y las dos palmas mirando hacia tu cara.',
      Medio: 'Sostén: despegá los pies y quedate quieto, sin subir como en una dominada ni balancearte.',
      Final: 'Salida: con ambos pies y todo el peso apoyados en el cajón, soltá la barra de una mano y luego de la otra.',
    },
    note: 'Es un ejercicio isométrico: no hay repeticiones de subida y bajada. Estas fotos muestran preparación, sostén y salida.',
  },
  towel_hold: {
    display: 'hold',
    thumb: './assets/exercises/towel-hold/thumb.webp',
    phases: {
      Inicio: './assets/exercises/towel-hold/inicio.webp',
      Medio: './assets/exercises/towel-hold/medio.webp',
      Final: './assets/exercises/towel-hold/final.webp',
    },
  },
  pushup: {
    thumb: './assets/exercises/pushup/thumb.webp',
    phases: {
      Inicio: './assets/exercises/pushup/inicio.webp',
      Medio: './assets/exercises/pushup/medio.webp',
      Final: './assets/exercises/pushup/final.webp',
    },
  },
  pullup: {
    thumb: './assets/exercises/pullup/thumb.webp',
    phases: {
      Inicio: './assets/exercises/pullup/inicio.webp',
      Medio: './assets/exercises/pullup/medio.webp',
      Final: './assets/exercises/pullup/final.webp',
    },
  },
  step_bajo: {
    thumb: './assets/exercises/step-up-bajo/thumb.webp',
    phases: {
      Inicio: './assets/exercises/step-up-bajo/inicio.webp',
      Medio: './assets/exercises/step-up-bajo/medio.webp',
      Final: './assets/exercises/step-up-bajo/final.webp',
    },
  },
  dead_bug: {
    thumb: './assets/exercises/dead-bug/thumb.webp',
    phases: {
      Inicio: './assets/exercises/dead-bug/inicio.webp',
      Medio: './assets/exercises/dead-bug/medio.webp',
      Final: './assets/exercises/dead-bug/final.webp',
    },
  },
  bird_dog: {
    thumb: './assets/exercises/bird-dog/thumb.webp',
    phases: {
      Inicio: './assets/exercises/bird-dog/inicio.webp',
      Medio: './assets/exercises/bird-dog/medio.webp',
      Final: './assets/exercises/bird-dog/final.webp',
    },
  },
  wall_sit: {
    thumb: './assets/exercises/wall-sit/thumb.webp',
    phases: {
      Inicio: './assets/exercises/wall-sit/inicio.webp',
      Medio: './assets/exercises/wall-sit/medio.webp',
      Final: './assets/exercises/wall-sit/final.webp',
    },
  },
  balance_1: {
    thumb: './assets/exercises/balance-una-pierna/thumb.webp',
    phases: {
      Inicio: './assets/exercises/balance-una-pierna/inicio.webp',
      Medio: './assets/exercises/balance-una-pierna/medio.webp',
      Final: './assets/exercises/balance-una-pierna/final.webp',
    },
  },
  leg_ext: {
    thumb: './assets/exercises/extension-cuadriceps/thumb.webp',
    phases: {
      Inicio: './assets/exercises/extension-cuadriceps/inicio.webp',
      Medio: './assets/exercises/extension-cuadriceps/medio.webp',
      Final: './assets/exercises/extension-cuadriceps/final.webp',
    },
  },
  calf_machine: {
    thumb: './assets/exercises/gemelos-maquina/thumb.webp',
    phases: {
      Inicio: './assets/exercises/gemelos-maquina/inicio.webp',
      Medio: './assets/exercises/gemelos-maquina/medio.webp',
      Final: './assets/exercises/gemelos-maquina/final.webp',
    },
  },
  active_hang: {
    display: 'hold',
    thumb: './assets/exercises/active-hang/thumb.webp',
    phases: {
      Inicio: './assets/exercises/active-hang/inicio.webp',
      Medio: './assets/exercises/active-hang/medio.webp',
      Final: './assets/exercises/active-hang/final.webp',
    },
  },
  band_pulldown: {
    thumb: './assets/exercises/band-lat-pulldown/thumb.webp',
    phases: {
      Inicio: './assets/exercises/band-lat-pulldown/inicio.webp',
      Medio: './assets/exercises/band-lat-pulldown/medio.webp',
      Final: './assets/exercises/band-lat-pulldown/final.webp',
    },
  },
  pull_apart_back: {
    thumb: './assets/exercises/band-pull-apart-espalda/thumb.webp',
    phases: {
      Inicio: './assets/exercises/band-pull-apart-espalda/inicio.webp',
      Medio: './assets/exercises/band-pull-apart-espalda/medio.webp',
      Final: './assets/exercises/band-pull-apart-espalda/final.webp',
    },
  },
  plank_short: {
    display: 'hold',
    thumb: './assets/exercises/plank-full-v2/thumb.webp',
    phases: {
      Inicio: './assets/exercises/plank-full-v2/inicio.webp',
      Medio: './assets/exercises/plank-full-v2/medio.webp',
      Final: './assets/exercises/plank-full-v2/final.webp',
    },
  },
  side_plank: {
    display: 'hold',
    thumb: './assets/exercises/side-plank-full-v2/thumb.webp',
    phases: {
      Inicio: './assets/exercises/side-plank-full-v2/inicio.webp',
      Medio: './assets/exercises/side-plank-full-v2/medio.webp',
      Final: './assets/exercises/side-plank-full-v2/final.webp',
    },
  },
  reverse_crunch: {
    thumb: './assets/exercises/reverse-crunch-v2/thumb.webp',
    phases: {
      Inicio: './assets/exercises/reverse-crunch-v2/inicio.webp',
      Medio: './assets/exercises/reverse-crunch-v2/medio.webp',
      Final: './assets/exercises/reverse-crunch-v2/final.webp',
    },
  },
  face_pull: {
    thumb: './assets/exercises/face-pull/thumb.webp',
    phases: {
      Inicio: './assets/exercises/face-pull/inicio.webp',
      Medio: './assets/exercises/face-pull/medio.webp',
      Final: './assets/exercises/face-pull/final.webp',
    },
  },
  band_sh_press: {
    thumb: './assets/exercises/band-sh-press/thumb.webp',
    phases: {
      Inicio: './assets/exercises/band-sh-press/inicio.webp',
      Medio: './assets/exercises/band-sh-press/medio.webp',
      Final: './assets/exercises/band-sh-press/final.webp',
    },
  },
  pallof: {
    instructions: {
      Inicio: "Manos al pecho y banda anclada a un costado. Tronco de frente.",
      Medio: "Alejá las manos sin dejar que la banda te haga girar.",
      Final: "Brazos extendidos frente al pecho. Resistís la rotación; no girás.",
    },
    thumb: './assets/exercises/pallof-press-v342/thumb.webp',
    phases: {
      Inicio: './assets/exercises/pallof-press-v342/inicio.webp',
      Medio: './assets/exercises/pallof-press-v342/medio.webp',
      Final: './assets/exercises/pallof-press-v342/final.webp',
    },
  },
  heel_taps: {
    instructions: {
      Inicio: "Ambas piernas a 90°, cabeza y espalda apoyadas.",
      Medio: "Bajá una pierna doblada; la otra queda quieta arriba.",
      Final: "Tocá suavemente con el talón, volvé y alterná. Evitá arquear la espalda.",
    },
    thumb: './assets/exercises/heel-taps-v342/thumb.webp',
    phases: {
      Inicio: './assets/exercises/heel-taps-v342/inicio.webp',
      Medio: './assets/exercises/heel-taps-v342/medio.webp',
      Final: './assets/exercises/heel-taps-v342/final.webp',
    },
  },
  curl_band: {
    thumb: './assets/exercises/curl-band/thumb.webp',
    phases: {
      Inicio: './assets/exercises/curl-band/inicio.webp',
      Medio: './assets/exercises/curl-band/medio.webp',
      Final: './assets/exercises/curl-band/final.webp',
    },
  },
  pressdown_band: {
    thumb: './assets/exercises/pressdown-band/thumb.webp',
    phases: {
      Inicio: './assets/exercises/pressdown-band/inicio.webp',
      Medio: './assets/exercises/pressdown-band/medio.webp',
      Final: './assets/exercises/pressdown-band/final.webp',
    },
  },
  back_squat: {
    thumb: './assets/exercises/back-squat/thumb.webp',
    phases: {
      Inicio: './assets/exercises/back-squat/inicio.webp',
      Medio: './assets/exercises/back-squat/medio.webp',
      Final: './assets/exercises/back-squat/final.webp',
    },
  },
  hip_thrust: {
    thumb: './assets/exercises/hip-thrust/thumb.webp',
    phases: {
      Inicio: './assets/exercises/hip-thrust/inicio.webp',
      Medio: './assets/exercises/hip-thrust/medio.webp',
      Final: './assets/exercises/hip-thrust/final.webp',
    },
  },
  romanian_deadlift: {
    thumb: './assets/exercises/romanian-deadlift/thumb.webp',
    phases: {
      Inicio: './assets/exercises/romanian-deadlift/inicio.webp',
      Medio: './assets/exercises/romanian-deadlift/medio.webp',
      Final: './assets/exercises/romanian-deadlift/final.webp',
    },
  },
  goblet_squat: {
    thumb: './assets/exercises/goblet-squat/thumb.webp',
    phases: {
      Inicio: './assets/exercises/goblet-squat/inicio.webp',
      Medio: './assets/exercises/goblet-squat/medio.webp',
      Final: './assets/exercises/goblet-squat/final.webp',
    },
  },
  leg_press_incline: {
    thumb: './assets/exercises/leg-press-incline/thumb.webp',
    phases: {
      Inicio: './assets/exercises/leg-press-incline/inicio.webp',
      Medio: './assets/exercises/leg-press-incline/medio.webp',
      Final: './assets/exercises/leg-press-incline/final.webp',
    },
  },
  deadlift_conventional: {
    thumb: './assets/exercises/deadlift-conventional/thumb.webp',
    phases: {
      Inicio: './assets/exercises/deadlift-conventional/inicio.webp',
      Medio: './assets/exercises/deadlift-conventional/medio.webp',
      Final: './assets/exercises/deadlift-conventional/final.webp',
    },
  },
  bulgarian_split_squat: {
    thumb: './assets/exercises/bulgarian-split-squat/thumb.webp',
    phases: {
      Inicio: './assets/exercises/bulgarian-split-squat/inicio.webp',
      Medio: './assets/exercises/bulgarian-split-squat/medio.webp',
      Final: './assets/exercises/bulgarian-split-squat/final.webp',
    },
  },
  reverse_lunge_db: {
    thumb: './assets/exercises/reverse-lunge-db/thumb.webp',
    phases: {
      Inicio: './assets/exercises/reverse-lunge-db/inicio.webp',
      Medio: './assets/exercises/reverse-lunge-db/medio.webp',
      Final: './assets/exercises/reverse-lunge-db/final.webp',
    },
  },
  bench_press: {
    thumb: './assets/exercises/bench-press/thumb.webp',
    phases: {
      Inicio: './assets/exercises/bench-press/inicio.webp',
      Medio: './assets/exercises/bench-press/medio.webp',
      Final: './assets/exercises/bench-press/final.webp',
    },
  },
  dumbbell_row: {
    thumb: './assets/exercises/one-arm-row-db/thumb.webp',
    phases: {
      Inicio: './assets/exercises/one-arm-row-db/inicio.webp',
      Medio: './assets/exercises/one-arm-row-db/medio.webp',
      Final: './assets/exercises/one-arm-row-db/final.webp',
    },
  },
  dumbbell_shoulder_press: {
    thumb: './assets/exercises/dumbbell-shoulder-press/thumb.webp',
    phases: {
      Inicio: './assets/exercises/dumbbell-shoulder-press/inicio.webp',
      Medio: './assets/exercises/dumbbell-shoulder-press/medio.webp',
      Final: './assets/exercises/dumbbell-shoulder-press/final.webp',
    },
  },
  incline_bench_press: {
    thumb: './assets/exercises/incline-bench-press/thumb.webp',
    phases: {
      Inicio: './assets/exercises/incline-bench-press/inicio.webp',
      Medio: './assets/exercises/incline-bench-press/medio.webp',
      Final: './assets/exercises/incline-bench-press/final.webp',
    },
  },
  dumbbell_fly: {
    thumb: './assets/exercises/dumbbell-fly/thumb.webp',
    phases: {
      Inicio: './assets/exercises/dumbbell-fly/inicio.webp',
      Medio: './assets/exercises/dumbbell-fly/medio.webp',
      Final: './assets/exercises/dumbbell-fly/final.webp',
    },
  },
  crunch: {
    thumb: './assets/exercises/crunch/thumb.webp',
    phases: {
      Inicio: './assets/exercises/crunch/inicio.webp',
      Medio: './assets/exercises/crunch/medio.webp',
      Final: './assets/exercises/crunch/final.webp',
    },
  },
  russian_twist: {
    thumb: './assets/exercises/russian-twist/thumb.webp',
    phases: {
      Inicio: './assets/exercises/russian-twist/inicio.webp',
      Medio: './assets/exercises/russian-twist/medio.webp',
      Final: './assets/exercises/russian-twist/final.webp',
    },
  },
  bicycle_crunch: {
    thumb: './assets/exercises/bicycle-crunch/thumb.webp',
    phases: {
      Inicio: './assets/exercises/bicycle-crunch/inicio.webp',
      Medio: './assets/exercises/bicycle-crunch/medio.webp',
      Final: './assets/exercises/bicycle-crunch/final.webp',
    },
  },
  mountain_climber: {
    thumb: './assets/exercises/mountain-climber/thumb.webp',
    phases: {
      Inicio: './assets/exercises/mountain-climber/inicio.webp',
      Medio: './assets/exercises/mountain-climber/medio.webp',
      Final: './assets/exercises/mountain-climber/final.webp',
    },
  },
  burpee: {
    thumb: './assets/exercises/burpee/thumb.webp',
    phases: {
      Inicio: './assets/exercises/burpee/inicio.webp',
      Medio: './assets/exercises/burpee/medio.webp',
      Final: './assets/exercises/burpee/final.webp',
    },
  },
  jumping_jacks: {
    thumb: './assets/exercises/jumping-jacks/thumb.webp',
    phases: {
      Inicio: './assets/exercises/jumping-jacks/inicio.webp',
      Medio: './assets/exercises/jumping-jacks/medio.webp',
      Final: './assets/exercises/jumping-jacks/final.webp',
    },
  },
  jump_rope: {
    thumb: './assets/exercises/jump-rope/thumb.webp',
    phases: {
      Inicio: './assets/exercises/jump-rope/inicio.webp',
      Medio: './assets/exercises/jump-rope/medio.webp',
      Final: './assets/exercises/jump-rope/final.webp',
    },
  },
  lat_pulldown_chest: {
    thumb: './assets/exercises/lat-pulldown-chest/thumb.webp',
    phases: {
      Inicio: './assets/exercises/lat-pulldown-chest/inicio.webp',
      Medio: './assets/exercises/lat-pulldown-chest/medio.webp',
      Final: './assets/exercises/lat-pulldown-chest/final.webp',
    },
  },
  seated_row_machine: {
    thumb: './assets/exercises/seated-row-machine/thumb.webp',
    phases: {
      Inicio: './assets/exercises/seated-row-machine/inicio.webp',
      Medio: './assets/exercises/seated-row-machine/medio.webp',
      Final: './assets/exercises/seated-row-machine/final.webp',
    },
  },
  pec_deck: {
    thumb: './assets/exercises/pec-deck/thumb.webp',
    phases: {
      Inicio: './assets/exercises/pec-deck/inicio.webp',
      Medio: './assets/exercises/pec-deck/medio.webp',
      Final: './assets/exercises/pec-deck/final.webp',
    },
  },
  seated_leg_curl: {
    thumb: './assets/exercises/seated-leg-curl/thumb.webp',
    phases: {
      Inicio: './assets/exercises/seated-leg-curl/inicio.webp',
      Medio: './assets/exercises/seated-leg-curl/medio.webp',
      Final: './assets/exercises/seated-leg-curl/final.webp',
    },
  },
  lying_leg_curl: {
    thumb: './assets/exercises/lying-leg-curl/thumb.webp',
    phases: {
      Inicio: './assets/exercises/lying-leg-curl/inicio.webp',
      Medio: './assets/exercises/lying-leg-curl/medio.webp',
      Final: './assets/exercises/lying-leg-curl/final.webp',
    },
  },
  front_squat: {
    thumb: './assets/exercises/front-squat/thumb.webp',
    phases: {
      Inicio: './assets/exercises/front-squat/inicio.webp',
      Medio: './assets/exercises/front-squat/medio.webp',
      Final: './assets/exercises/front-squat/final.webp',
    },
  },
  hack_squat: {
    thumb: './assets/exercises/hack-squat/thumb.webp',
    phases: {
      Inicio: './assets/exercises/hack-squat/inicio.webp',
      Medio: './assets/exercises/hack-squat/medio.webp',
      Final: './assets/exercises/hack-squat/final.webp',
    },
  },
  cable_crossover: {
    thumb: './assets/exercises/cable-crossover/thumb.webp',
    phases: {
      Inicio: './assets/exercises/cable-crossover/inicio.webp',
      Medio: './assets/exercises/cable-crossover/medio.webp',
      Final: './assets/exercises/cable-crossover/final.webp',
    },
  },
  barbell_military_press: {
    thumb: './assets/exercises/barbell-military-press/thumb.webp',
    phases: {
      Inicio: './assets/exercises/barbell-military-press/inicio.webp',
      Medio: './assets/exercises/barbell-military-press/medio.webp',
      Final: './assets/exercises/barbell-military-press/final.webp',
    },
  },
  lateral_raise_db: {
    thumb: './assets/exercises/lateral-raise-db/thumb.webp',
    phases: {
      Inicio: './assets/exercises/lateral-raise-db/inicio.webp',
      Medio: './assets/exercises/lateral-raise-db/medio.webp',
      Final: './assets/exercises/lateral-raise-db/final.webp',
    },
  },
  dumbbell_curl: {
    thumb: './assets/exercises/dumbbell-curl/thumb.webp',
    phases: {
      Inicio: './assets/exercises/dumbbell-curl/inicio.webp',
      Medio: './assets/exercises/dumbbell-curl/medio.webp',
      Final: './assets/exercises/dumbbell-curl/final.webp',
    },
  },
  rope_pressdown: {
    thumb: './assets/exercises/rope-pressdown/thumb.webp',
    phases: {
      Inicio: './assets/exercises/rope-pressdown/inicio.webp',
      Medio: './assets/exercises/rope-pressdown/medio.webp',
      Final: './assets/exercises/rope-pressdown/final.webp',
    },
  },
  hammer_curl_db: {
    thumb: './assets/exercises/hammer-curl-db/thumb.webp',
    phases: {
      Inicio: './assets/exercises/hammer-curl-db/inicio.webp',
      Medio: './assets/exercises/hammer-curl-db/medio.webp',
      Final: './assets/exercises/hammer-curl-db/final.webp',
    },
  },
  bench_triceps_dip: {
    thumb: './assets/exercises/bench-triceps-dip/thumb.webp',
    phases: {
      Inicio: './assets/exercises/bench-triceps-dip/inicio.webp',
      Medio: './assets/exercises/bench-triceps-dip/medio.webp',
      Final: './assets/exercises/bench-triceps-dip/final.webp',
    },
  },
  cable_glute_kickback: {
    thumb: './assets/exercises/cable-glute-kickback/thumb.webp',
    phases: {
      Inicio: './assets/exercises/cable-glute-kickback/inicio.webp',
      Medio: './assets/exercises/cable-glute-kickback/medio.webp',
      Final: './assets/exercises/cable-glute-kickback/final.webp',
    },
  },
  glute_bridge: {
    thumb: './assets/exercises/glute-bridge/thumb.webp',
    phases: {
      Inicio: './assets/exercises/glute-bridge/inicio.webp',
      Medio: './assets/exercises/glute-bridge/medio.webp',
      Final: './assets/exercises/glute-bridge/final.webp',
    },
  },
  cable_low_row: {
    thumb: './assets/exercises/cable-low-row/thumb.webp',
    phases: {
      Inicio: './assets/exercises/cable-low-row/inicio.webp',
      Medio: './assets/exercises/cable-low-row/medio.webp',
      Final: './assets/exercises/cable-low-row/final.webp',
    },
  },
  french_press: {
    thumb: './assets/exercises/french-press/thumb.webp',
    phases: {
      Inicio: './assets/exercises/french-press/inicio.webp',
      Medio: './assets/exercises/french-press/medio.webp',
      Final: './assets/exercises/french-press/final.webp',
    },
  },
  barbell_curl: {
    thumb: './assets/exercises/barbell-curl/thumb.webp',
    phases: {
      Inicio: './assets/exercises/barbell-curl/inicio.webp',
      Medio: './assets/exercises/barbell-curl/medio.webp',
      Final: './assets/exercises/barbell-curl/final.webp',
    },
  },
  cable_curl: {
    thumb: './assets/exercises/cable-curl/thumb.webp',
    phases: {
      Inicio: './assets/exercises/cable-curl/inicio.webp',
      Medio: './assets/exercises/cable-curl/medio.webp',
      Final: './assets/exercises/cable-curl/final.webp',
    },
  },
  preacher_curl: {
    thumb: './assets/exercises/preacher-curl/thumb.webp',
    phases: {
      Inicio: './assets/exercises/preacher-curl/inicio.webp',
      Medio: './assets/exercises/preacher-curl/medio.webp',
      Final: './assets/exercises/preacher-curl/final.webp',
    },
  },
  overhead_triceps_db: {
    thumb: './assets/exercises/overhead-triceps-db/thumb.webp',
    phases: {
      Inicio: './assets/exercises/overhead-triceps-db/inicio.webp',
      Medio: './assets/exercises/overhead-triceps-db/medio.webp',
      Final: './assets/exercises/overhead-triceps-db/final.webp',
    },
  },
  sumo_deadlift: {
    thumb: './assets/exercises/sumo-deadlift/thumb.webp',
    phases: {
      Inicio: './assets/exercises/sumo-deadlift/inicio.webp',
      Medio: './assets/exercises/sumo-deadlift/medio.webp',
      Final: './assets/exercises/sumo-deadlift/final.webp',
    },
  },
  good_morning: {
    thumb: './assets/exercises/good-morning/thumb.webp',
    phases: {
      Inicio: './assets/exercises/good-morning/inicio.webp',
      Medio: './assets/exercises/good-morning/medio.webp',
      Final: './assets/exercises/good-morning/final.webp',
    },
  },
  hip_abduction_machine: {
    thumb: './assets/exercises/hip-abduction-machine/thumb.webp',
    phases: {
      Inicio: './assets/exercises/hip-abduction-machine/inicio.webp',
      Medio: './assets/exercises/hip-abduction-machine/medio.webp',
      Final: './assets/exercises/hip-abduction-machine/final.webp',
    },
  },
  dumbbell_lunge: {
    thumb: './assets/exercises/dumbbell-lunge/thumb.webp',
    phases: {
      Inicio: './assets/exercises/dumbbell-lunge/inicio.webp',
      Medio: './assets/exercises/dumbbell-lunge/medio.webp',
      Final: './assets/exercises/dumbbell-lunge/final.webp',
    },
  },
  sit_to_stand: {
    thumb: './assets/exercises/sit-to-stand/thumb.webp',
    phases: {
      Inicio: './assets/exercises/sit-to-stand/inicio.webp',
      Medio: './assets/exercises/sit-to-stand/medio.webp',
      Final: './assets/exercises/sit-to-stand/final.webp',
    },
  },
  band_row: {
    thumb: './assets/exercises/seated-band-row-feet-v369/thumb.webp',
    phases: {
      Inicio: './assets/exercises/seated-band-row-feet-v369/inicio.webp',
      Medio: './assets/exercises/seated-band-row-feet-v369/medio.webp',
      Final: './assets/exercises/seated-band-row-feet-v369/final.webp',
    },
    instructions: {
      Inicio: 'Sentate en el suelo, con la banda alrededor del centro de ambas suelas y las rodillas algo flexionadas. Sostené los extremos con tensión suave.',
      Medio: 'Llevá los codos cerca del cuerpo y las manos hacia la cintura, sin balancearte.',
      Final: 'Terminá con las manos cerca de las costillas y los hombros bajos. Volvé despacio, manteniendo los pies firmes.',
    },
  },
  incline_pushup: {
    thumb: './assets/exercises/incline-pushup/thumb.webp',
    phases: {
      Inicio: './assets/exercises/incline-pushup/inicio.webp',
      Medio: './assets/exercises/incline-pushup/medio.webp',
      Final: './assets/exercises/incline-pushup/final.webp',
    },
  },
  caminata_inclinada: {
    thumb: './assets/exercises/caminata-inclinada/thumb.webp',
    phases: {
      Inicio: './assets/exercises/caminata-inclinada/inicio.webp',
      Medio: './assets/exercises/caminata-inclinada/medio.webp',
      Final: './assets/exercises/caminata-inclinada/final.webp',
    },
  },
  one_arm_row: {
    thumb: './assets/exercises/one-arm-row/thumb.webp',
    phases: {
      Inicio: './assets/exercises/one-arm-row/inicio.webp',
      Medio: './assets/exercises/one-arm-row/medio.webp',
      Final: './assets/exercises/one-arm-row/final.webp',
    },
  },
  knee_pushup: {
    thumb: './assets/exercises/knee-pushup/thumb.webp',
    phases: {
      Inicio: './assets/exercises/knee-pushup/inicio.webp',
      Medio: './assets/exercises/knee-pushup/medio.webp',
      Final: './assets/exercises/knee-pushup/final.webp',
    },
  },
  bicicleta_estatica: {
    thumb: './assets/exercises/bicicleta-estatica/thumb.webp',
    phases: {
      Inicio: './assets/exercises/bicicleta-estatica/inicio.webp',
      Medio: './assets/exercises/bicicleta-estatica/medio.webp',
      Final: './assets/exercises/bicicleta-estatica/final.webp',
    },
  },
  lunge_back_assist: {
    thumb: './assets/exercises/lunge-back-assist/thumb.webp',
    phases: {
      Inicio: './assets/exercises/lunge-back-assist/inicio.webp',
      Medio: './assets/exercises/lunge-back-assist/medio.webp',
      Final: './assets/exercises/lunge-back-assist/final.webp',
    },
  },
  band_press: {
    thumb: './assets/exercises/band-press/thumb.webp',
    phases: {
      Inicio: './assets/exercises/band-press/inicio.webp',
      Medio: './assets/exercises/band-press/medio.webp',
      Final: './assets/exercises/band-press/final.webp',
    },
  },
  barbell_row: {
    thumb: './assets/exercises/barbell-row/thumb.webp',
    phases: {
      Inicio: './assets/exercises/barbell-row/inicio.webp',
      Medio: './assets/exercises/barbell-row/medio.webp',
      Final: './assets/exercises/barbell-row/final.webp',
    },
  },
  cable_pullover: {
    thumb: './assets/exercises/cable-pullover/thumb.webp',
    phases: {
      Inicio: './assets/exercises/cable-pullover/inicio.webp',
      Medio: './assets/exercises/cable-pullover/medio.webp',
      Final: './assets/exercises/cable-pullover/final.webp',
    },
  },
  straight_bar_pressdown: {
    thumb: './assets/exercises/straight-bar-pressdown/thumb.webp',
    phases: {
      Inicio: './assets/exercises/straight-bar-pressdown/inicio.webp',
      Medio: './assets/exercises/straight-bar-pressdown/medio.webp',
      Final: './assets/exercises/straight-bar-pressdown/final.webp',
    },
  },
  cable_pallof: {
    thumb: './assets/exercises/cable-pallof-v376/thumb.webp',
    phases: {
      Inicio: './assets/exercises/cable-pallof-v376/inicio.webp',
      Medio: './assets/exercises/cable-pallof-v376/medio.webp',
      Final: './assets/exercises/cable-pallof-v376/final.webp',
    },
    note: 'La polea queda a un costado. Mantené pecho y cadera al frente mientras alejás las manos.',
    instructions: {
      Inicio: 'Manija al pecho, pies firmes y cable tenso.',
      Medio: 'Empujá al frente sin girar hacia la máquina.',
      Final: 'Brazos extendidos, pecho y cadera al frente. Sostené dos segundos y volvé.',
    },
  },
  cable_face_pull: {
    thumb: './assets/exercises/cable-face-pull-v376/thumb.webp',
    phases: {
      Inicio: './assets/exercises/cable-face-pull-v376/inicio.webp',
      Medio: './assets/exercises/cable-face-pull-v376/medio.webp',
      Final: './assets/exercises/cable-face-pull-v376/final.webp',
    },
    note: 'Polea a la altura de la cara. Separá las puntas de la cuerda al acercarlas a las sienes.',
    instructions: {
      Inicio: 'Mirá a la polea con el cable tenso y una punta en cada mano.',
      Medio: 'Abrí los codos sin acercar los hombros a las orejas.',
      Final: 'Manos a los lados de la cara, codos a la altura de los hombros. Volvé despacio.',
    },
  },
  lying_leg_raise: {
    thumb: './assets/exercises/lying-leg-raise-v376/thumb.webp',
    phases: {
      Inicio: './assets/exercises/lying-leg-raise-v376/inicio.webp',
      Medio: './assets/exercises/lying-leg-raise-v376/medio.webp',
      Final: './assets/exercises/lying-leg-raise-v376/final.webp',
    },
    note: 'Vista lateral. Las dos piernas se mueven juntas.',
    instructions: {
      Inicio: 'Apoyá cabeza, espalda y brazos. Mantené los pies tan altos como necesites para no arquear la cintura.',
      Medio: 'Exhalá y levantá las piernas juntas, con las rodillas apenas flexionadas.',
      Final: 'Frená con los pies sobre las caderas y la pelvis apoyada. Bajá despacio.',
    },
  },
  hanging_leg_raise: {
    thumb: './assets/exercises/hanging-leg-raise/thumb.webp',
    phases: {
      Inicio: './assets/exercises/hanging-leg-raise/inicio.webp',
      Medio: './assets/exercises/hanging-leg-raise/medio.webp',
      Final: './assets/exercises/hanging-leg-raise/final.webp',
    },
  },
  eliptico: {
    thumb: './assets/exercises/eliptico/thumb.webp',
    phases: {
      Inicio: './assets/exercises/eliptico/inicio.webp',
      Medio: './assets/exercises/eliptico/medio.webp',
      Final: './assets/exercises/eliptico/final.webp',
    },
  },
  step_medio: {
    thumb: './assets/exercises/step-medio/thumb.webp',
    phases: {
      Inicio: './assets/exercises/step-medio/inicio.webp',
      Medio: './assets/exercises/step-medio/medio.webp',
      Final: './assets/exercises/step-medio/final.webp',
    },
  },
  pike: {
    thumb: './assets/exercises/pike/thumb.webp',
    phases: {
      Inicio: './assets/exercises/pike/inicio.webp',
      Medio: './assets/exercises/pike/medio.webp',
      Final: './assets/exercises/pike/final.webp',
    },
  },
  ab_wheel: {
    thumb: './assets/exercises/ab-wheel/thumb.webp',
    phases: {
      Inicio: './assets/exercises/ab-wheel/inicio.webp',
      Medio: './assets/exercises/ab-wheel/medio.webp',
      Final: './assets/exercises/ab-wheel/final.webp',
    },
  },
  rowing_erg: {
    thumb: './assets/exercises/rowing-erg/thumb.webp',
    phases: {
      Inicio: './assets/exercises/rowing-erg/inicio.webp',
      Medio: './assets/exercises/rowing-erg/medio.webp',
      Final: './assets/exercises/rowing-erg/final.webp',
    },
  },
  parallel_dips: {
    thumb: './assets/exercises/parallel-dips/thumb.webp',
    phases: {
      Inicio: './assets/exercises/parallel-dips/inicio.webp',
      Medio: './assets/exercises/parallel-dips/medio.webp',
      Final: './assets/exercises/parallel-dips/final.webp',
    },
  },
  lunge_static: {
    thumb: './assets/exercises/lunge-static/thumb.webp',
    phases: {
      Inicio: './assets/exercises/lunge-static/inicio.webp',
      Medio: './assets/exercises/lunge-static/medio.webp',
      Final: './assets/exercises/lunge-static/final.webp',
    },
  },
  pullup_band: {
    thumb: './assets/exercises/pullup-band/thumb.webp',
    phases: {
      Inicio: './assets/exercises/pullup-band/inicio.webp',
      Medio: './assets/exercises/pullup-band/medio.webp',
      Final: './assets/exercises/pullup-band/final.webp',
    },
  },
  shoulder_taps: {
    thumb: './assets/exercises/shoulder-taps/thumb.webp',
    phases: {
      Inicio: './assets/exercises/shoulder-taps/inicio.webp',
      Medio: './assets/exercises/shoulder-taps/medio.webp',
      Final: './assets/exercises/shoulder-taps/final.webp',
    },
  },
  external_rot: {
    instructions: {
      Inicio: "Banda anclada al costado. Codo pegado al cuerpo, antebrazo hacia el abdomen.",
      Medio: "Abrí el antebrazo sin separar el codo ni girar el torso.",
      Final: "Llegá al recorrido cómodo con el codo quieto; volvé despacio.",
    },
    thumb: './assets/exercises/external-rotation-v342/thumb.webp',
    phases: {
      Inicio: './assets/exercises/external-rotation-v342/inicio.webp',
      Medio: './assets/exercises/external-rotation-v342/medio.webp',
      Final: './assets/exercises/external-rotation-v342/final.webp',
    },
  },
  hammer_band: {
    thumb: './assets/exercises/hammer-band/thumb.webp',
    phases: {
      Inicio: './assets/exercises/hammer-band/inicio.webp',
      Medio: './assets/exercises/hammer-band/medio.webp',
      Final: './assets/exercises/hammer-band/final.webp',
    },
  },
  overhead_tri: {
    thumb: './assets/exercises/overhead-triceps/thumb.webp',
    phases: {
      Inicio: './assets/exercises/overhead-triceps/inicio.webp',
      Medio: './assets/exercises/overhead-triceps/medio.webp',
      Final: './assets/exercises/overhead-triceps/final.webp',
    },
  },
  lunge_lateral: {
    thumb: './assets/exercises/lunge-lateral/thumb.webp',
    phases: {
      Inicio: './assets/exercises/lunge-lateral/inicio.webp',
      Medio: './assets/exercises/lunge-lateral/medio.webp',
      Final: './assets/exercises/lunge-lateral/final.webp',
    },
  },
  band_close_press: {
    thumb: './assets/exercises/band-close-press/thumb.webp',
    phases: {
      Inicio: './assets/exercises/band-close-press/inicio.webp',
      Medio: './assets/exercises/band-close-press/medio.webp',
      Final: './assets/exercises/band-close-press/final.webp',
    },
  },
  wall_angels: {
    thumb: './assets/exercises/wall-angels/thumb.webp',
    phases: {
      Inicio: './assets/exercises/wall-angels/inicio.webp',
      Medio: './assets/exercises/wall-angels/medio.webp',
      Final: './assets/exercises/wall-angels/final.webp',
    },
  },
  lat_raise_band: {
    thumb: './assets/exercises/lateral-raise-band/thumb.webp',
    phases: {
      Inicio: './assets/exercises/lateral-raise-band/inicio.webp',
      Medio: './assets/exercises/lateral-raise-band/medio.webp',
      Final: './assets/exercises/lateral-raise-band/final.webp',
    },
  },
  tri_ext_band: {
    thumb: './assets/exercises/triceps-extension-band/thumb.webp',
    phases: {
      Inicio: './assets/exercises/triceps-extension-band/inicio.webp',
      Medio: './assets/exercises/triceps-extension-band/medio.webp',
      Final: './assets/exercises/triceps-extension-band/final.webp',
    },
  },
  kickback_band: {
    note: 'De frente al anclaje. El codo queda fijo y la mano se aleja del punto de sujeción al extender.',
    thumb: './assets/exercises/kickback-band-v352/thumb.webp',
    phases: {
      Inicio: './assets/exercises/kickback-band-v352/inicio.webp',
      Medio: './assets/exercises/kickback-band-v352/medio.webp',
      Final: './assets/exercises/kickback-band-v352/final.webp',
    },
  },
  tke: {
    thumb: './assets/exercises/tke-v358/thumb.webp',
    phases: {
      Inicio: './assets/exercises/tke-v358/inicio.webp',
      Medio: './assets/exercises/tke-v358/medio.webp',
      Final: './assets/exercises/tke-v358/final.webp',
    },
    instructions: {
      Inicio: 'Preparación: anclaje delante, a altura de rodilla; la banda pasa por detrás de una sola rodilla.',
      Medio: 'Empezá la repetición con esa rodilla apenas flexionada y el pie entero apoyado.',
      Final: 'Enderezá la rodilla contra la banda sin levantar el talón ni llevarla más atrás de la posición recta. Volvé despacio a la flexión.',
    },
    note: 'TKE: extensión de los últimos grados de la rodilla. Prepará la banda una vez y repetí el recorrido corto entre rodilla algo flexionada y rodilla recta.',
  },
  lunge_walk: {
    thumb: './assets/exercises/lunge-walk/thumb.webp',
    phases: {
      Inicio: './assets/exercises/lunge-walk/inicio.webp',
      Medio: './assets/exercises/lunge-walk/medio.webp',
      Final: './assets/exercises/lunge-walk/final.webp',
    },
  },
  face_pull_h: {
    thumb: './assets/exercises/face-pull/thumb.webp',
    phases: {
      Inicio: './assets/exercises/face-pull/inicio.webp',
      Medio: './assets/exercises/face-pull/medio.webp',
      Final: './assets/exercises/face-pull/final.webp',
    },
  },
  ytw: {
    thumb: './assets/exercises/ytw/thumb.webp',
    phases: {
      Inicio: './assets/exercises/ytw/inicio.webp',
      Medio: './assets/exercises/ytw/medio.webp',
      Final: './assets/exercises/ytw/final.webp',
    },
  },
  mcgill: {
    visiblePhases: ['Inicio', 'Final'],
    instructions: {
      Inicio: "Una rodilla doblada, la otra pierna extendida; manos bajo la curva lumbar.",
      Medio: "Elevá cabeza y hombros juntos unos centímetros, sin aplastar la zona lumbar.",
      Final: "Sostené la elevación corta con cuello alineado; no te sientes.",
    },
    thumb: './assets/exercises/mcgill-v342/thumb.webp',
    phases: {
      Inicio: './assets/exercises/mcgill-v342/inicio.webp',
      Medio: './assets/exercises/mcgill-v342/medio.webp',
      Final: './assets/exercises/mcgill-v342/final.webp',
    },
  },
  supine_row_band: {
    thumb: './assets/exercises/supine-row-band/thumb.webp',
    phases: {
      Inicio: './assets/exercises/supine-row-band/inicio.webp',
      Medio: './assets/exercises/supine-row-band/medio.webp',
      Final: './assets/exercises/supine-row-band/final.webp',
    },
  },
  scap_pull: {
    thumb: './assets/exercises/scap-pull/thumb.webp',
    phases: {
      Inicio: './assets/exercises/scap-pull/inicio.webp',
      Medio: './assets/exercises/scap-pull/medio.webp',
      Final: './assets/exercises/scap-pull/final.webp',
    },
  },
  pause_pushup: {
    thumb: './assets/exercises/pause-pushup/thumb.webp',
    phases: {
      Inicio: './assets/exercises/pause-pushup/inicio.webp',
      Medio: './assets/exercises/pause-pushup/medio.webp',
      Final: './assets/exercises/pause-pushup/final.webp',
    },
  },
  chinup: {
    thumb: './assets/exercises/chinup-v348/thumb.webp',
    note: 'Ambas palmas hacia vos y barra fija. El agarre se mantiene igual en las tres fases.',
    phases: {
      Inicio: './assets/exercises/chinup-v348/inicio.webp',
      Medio: './assets/exercises/chinup-v348/medio.webp',
      Final: './assets/exercises/chinup-v348/final.webp',
    },
    instructions: {
      Inicio: 'Barra fija, las dos palmas hacia tu cara y manos al ancho de hombros. Brazos estirados y pies sin apoyo.',
      Medio: 'Doblá los codos y elevá el cuerpo sin balanceo. No gires una mano: las dos mantienen el agarre supino.',
      Final: 'Mentón a la altura de la barra o apenas por encima, sin sacar el cuello. Después bajá lento hasta el inicio.',
    },
  },
  bear_hold: {
    thumb: './assets/exercises/bear-hold/thumb.webp',
    phases: {
      Inicio: './assets/exercises/bear-hold/inicio.webp',
      Medio: './assets/exercises/bear-hold/medio.webp',
      Final: './assets/exercises/bear-hold/final.webp',
    },
  },
  triceps_pushup: {
    thumb: './assets/exercises/triceps-pushup/thumb.webp',
    phases: {
      Inicio: './assets/exercises/triceps-pushup/inicio.webp',
      Medio: './assets/exercises/triceps-pushup/medio.webp',
      Final: './assets/exercises/triceps-pushup/final.webp',
    },
  },
  farmer: {
    thumb: './assets/exercises/farmer-carry/thumb.webp',
    phases: {
      Inicio: './assets/exercises/farmer-carry/inicio.webp',
      Medio: './assets/exercises/farmer-carry/medio.webp',
      Final: './assets/exercises/farmer-carry/final.webp',
    },
  },
  spanish_squat: {
    thumb: './assets/exercises/spanish-squat-v355/thumb.webp',
    visiblePhases: ['Inicio', 'Final'],
    phases: {
      Inicio: './assets/exercises/spanish-squat-v355/preparacion.webp',
      Medio: './assets/exercises/spanish-squat-v355/mantener.webp',
      Final: './assets/exercises/spanish-squat-v355/mantener.webp',
    },
    instructions: {
      Inicio: 'Preparación: anclaje delante, banda detrás de ambas rodillas y pies apoyados.',
      Final: 'Sostén: sentate hacia atrás y mantené la postura, sin subir y bajar.',
    },
    note: 'Isométrico: la primera foto muestra la preparación; la segunda, la postura que se mantiene.',
  },
  dead_hang: {
    display: 'hold',
    thumb: './assets/exercises/dead-hang/thumb.webp',
    phases: {
      Inicio: './assets/exercises/dead-hang/inicio.webp',
      Medio: './assets/exercises/dead-hang/medio.webp',
      Final: './assets/exercises/dead-hang/final.webp',
    },
  },
  scap_pushup: {
    visiblePhases: ['Inicio', 'Final'],
    instructions: {
      Inicio: "Plancha con codos estirados; dejá que el pecho baje apenas entre los hombros.",
      Medio: "Mové solamente las escápulas, manteniendo codos e cadera quietos.",
      Final: "Empujá el suelo para separar los omóplatos, sin flexionar los codos.",
    },
    thumb: './assets/exercises/scap-pushup-v2-v342/thumb.webp',
    phases: {
      Inicio: './assets/exercises/scap-pushup-v2-v342/inicio.webp',
      Medio: './assets/exercises/scap-pushup-v2-v342/medio.webp',
      Final: './assets/exercises/scap-pushup-v2-v342/final.webp',
    },
  },
  ecc_pushup: {
    thumb: './assets/exercises/ecc-pushup/thumb.webp',
    phases: {
      Inicio: './assets/exercises/ecc-pushup/inicio.webp',
      Medio: './assets/exercises/ecc-pushup/medio.webp',
      Final: './assets/exercises/ecc-pushup/final.webp',
    },
  },
  alt_curl_band: {
    thumb: './assets/exercises/alt-curl-band/thumb.webp',
    phases: {
      Inicio: './assets/exercises/alt-curl-band/inicio.webp',
      Medio: './assets/exercises/alt-curl-band/medio.webp',
      Final: './assets/exercises/alt-curl-band/final.webp',
    },
  },
  suitcase: {
    instructions: {
      Inicio: "Una sola mancuerna al costado; hombros a la misma altura.",
      Medio: "Caminá con pasos cortos sin inclinarte hacia la carga.",
      Final: "Alterná el paso manteniendo el tronco vertical. Luego cambiá de mano.",
    },
    thumb: './assets/exercises/suitcase-carry-v342/thumb.webp',
    phases: {
      Inicio: './assets/exercises/suitcase-carry-v342/inicio.webp',
      Medio: './assets/exercises/suitcase-carry-v342/medio.webp',
      Final: './assets/exercises/suitcase-carry-v342/final.webp',
    },
  },
  short_curl: {
    thumb: './assets/exercises/short-curl/thumb.webp',
    phases: {
      Inicio: './assets/exercises/short-curl/inicio.webp',
      Medio: './assets/exercises/short-curl/medio.webp',
      Final: './assets/exercises/short-curl/final.webp',
    },
  },
  tri_uni: {
    thumb: './assets/exercises/triceps-unilateral/thumb.webp',
    phases: {
      Inicio: './assets/exercises/triceps-unilateral/inicio.webp',
      Medio: './assets/exercises/triceps-unilateral/medio.webp',
      Final: './assets/exercises/triceps-unilateral/final.webp',
    },
  },
  close_band: {
    thumb: './assets/exercises/close-band-triceps/thumb.webp',
    phases: {
      Inicio: './assets/exercises/close-band-triceps/inicio.webp',
      Medio: './assets/exercises/close-band-triceps/medio.webp',
      Final: './assets/exercises/close-band-triceps/final.webp',
    },
  },
  diamond_reg: {
    thumb: './assets/exercises/diamond-regressed/thumb.webp',
    phases: {
      Inicio: './assets/exercises/diamond-regressed/inicio.webp',
      Medio: './assets/exercises/diamond-regressed/medio.webp',
      Final: './assets/exercises/diamond-regressed/final.webp',
    },
  },
  pull_apart_h: {
    thumb: './assets/exercises/pull-apart-shoulders/thumb.webp',
    phases: {
      Inicio: './assets/exercises/pull-apart-shoulders/inicio.webp',
      Medio: './assets/exercises/pull-apart-shoulders/medio.webp',
      Final: './assets/exercises/pull-apart-shoulders/final.webp',
    },
  },
  lat_pulldown_supine: {
    thumb: './assets/exercises/lat-pulldown-supine/thumb.webp',
    phases: {
      Inicio: './assets/exercises/lat-pulldown-supine/inicio.webp',
      Medio: './assets/exercises/lat-pulldown-supine/medio.webp',
      Final: './assets/exercises/lat-pulldown-supine/final.webp',
    },
  },
  bench_leg_extension: {
    instructions: {
      Inicio: "Alineá las rodillas con el eje; rodillo delante de las tibias, encima de los tobillos.",
      Medio: "Extendé las rodillas levantando el accesorio; pelvis apoyada.",
      Final: "Llegá cerca de la extensión sin trabar las rodillas; bajá con control.",
    },
    thumb: './assets/exercises/bench-leg-extension/thumb.webp',
    phases: {
      Inicio: './assets/exercises/bench-leg-extension/inicio.webp',
      Medio: './assets/exercises/bench-leg-extension/medio.webp',
      Final: './assets/exercises/bench-leg-extension/final.webp',
    },
  },
  chest_supported_db_row: {
    visiblePhases: ['Inicio', 'Final'],
    instructions: {
      Inicio: "Pecho apoyado en banco inclinado, pies firmes y brazos abajo.",
      Medio: "Llevá los codos hacia las costillas sin despegar el pecho.",
      Final: "Mancuernas junto a las costillas; bajá sin encoger los hombros.",
    },
    thumb: './assets/exercises/chest-supported-db-row/thumb.webp',
    phases: {
      Inicio: './assets/exercises/chest-supported-db-row/inicio.webp',
      Medio: './assets/exercises/chest-supported-db-row/medio.webp',
      Final: './assets/exercises/chest-supported-db-row/final.webp',
    },
  },
  dumbbell_floor_press: {
    instructions: {
      Inicio: "En el suelo, brazos a unos 30–45° del torso; antebrazos verticales.",
      Medio: "Empujá las mancuernas manteniendo cabeza y pelvis apoyadas.",
      Final: "Extendé los brazos sobre el pecho sin golpear las mancuernas.",
    },
    thumb: './assets/exercises/dumbbell-floor-press/thumb.webp',
    phases: {
      Inicio: './assets/exercises/dumbbell-floor-press/inicio.webp',
      Medio: './assets/exercises/dumbbell-floor-press/medio.webp',
      Final: './assets/exercises/dumbbell-floor-press/final.webp',
    },
  },
  decline_db_press: {
    instructions: {
      Inicio: "Solo con banco apto para declive y piernas sujetas; pesos junto al pecho.",
      Medio: "Empujá hacia arriba manteniendo el cuerpo apoyado.",
      Final: "Brazos casi extendidos sobre el pecho. Bajá con control.",
    },
    thumb: './assets/exercises/decline-db-press/thumb.webp',
    phases: {
      Inicio: './assets/exercises/decline-db-press/inicio.webp',
      Medio: './assets/exercises/decline-db-press/medio.webp',
      Final: './assets/exercises/decline-db-press/final.webp',
    },
  },
  incline_reverse_fly: {
    instructions: {
      Inicio: "Pecho apoyado en el banco; mancuernas livianas abajo.",
      Medio: "Abrí los brazos a los lados con una pequeña flexión fija del codo.",
      Final: "Llegá aproximadamente a la altura de los hombros sin encogerlos.",
    },
    thumb: './assets/exercises/incline-reverse-fly/thumb.webp',
    phases: {
      Inicio: './assets/exercises/incline-reverse-fly/inicio.webp',
      Medio: './assets/exercises/incline-reverse-fly/medio.webp',
      Final: './assets/exercises/incline-reverse-fly/final.webp',
    },
  },
  incline_db_curl: {
    instructions: {
      Inicio: "Espalda apoyada en banco inclinado, brazos a los costados.",
      Medio: "Flexioná los codos manteniendo quietos los brazos y el torso.",
      Final: "Acercá las mancuernas a los hombros; bajá despacio.",
    },
    thumb: './assets/exercises/incline-db-curl/thumb.webp',
    phases: {
      Inicio: './assets/exercises/incline-db-curl/inicio.webp',
      Medio: './assets/exercises/incline-db-curl/medio.webp',
      Final: './assets/exercises/incline-db-curl/final.webp',
    },
  },
  supported_db_kickback: {
    visiblePhases: ['Inicio', 'Final'],
    instructions: {
      Inicio: "Mano y rodilla apoyadas; brazo de trabajo junto al torso, codo a 90°.",
      Medio: "Extendé el antebrazo manteniendo el brazo inmóvil.",
      Final: "Terminá cerca de la extensión, sin girar ni elevar el hombro.",
    },
    thumb: './assets/exercises/supported-db-kickback/thumb.webp',
    phases: {
      Inicio: './assets/exercises/supported-db-kickback/inicio.webp',
      Medio: './assets/exercises/supported-db-kickback/medio.webp',
      Final: './assets/exercises/supported-db-kickback/final.webp',
    },
  },
  bench_crunch: {
    visiblePhases: ['Inicio', 'Final'],
    instructions: {
      Inicio: "Banco casi horizontal, sin peso; piernas flexionadas y apoyo suave en rodillos.",
      Medio: "Exhalá y elevá apenas los hombros; pelvis apoyada.",
      Final: "Recorrido corto de pocos centímetros; no hagas un sit-up ni tires con las piernas.",
    },
    thumb: './assets/exercises/bench-crunch/thumb.webp',
    phases: {
      Inicio: './assets/exercises/bench-crunch/inicio.webp',
      Medio: './assets/exercises/bench-crunch/medio.webp',
      Final: './assets/exercises/bench-crunch/final.webp',
    },
  },
};
