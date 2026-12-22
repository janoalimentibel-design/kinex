import { activeGymDay, GYM_ID, THREE_ID } from '../logic/gymRoutine';
import { TRAVEL_DAYS, TRAVEL_ID, TRAVEL_TITLE, isHomeTravelRoutine } from '../logic/routineTravel';
import { homeRoutineDay, isHomeRoutine, routineDisplayTitle } from '../logic/homeRoutine';
import { GYM_EQUIPMENT } from '../data/gym';
import { useState } from 'react';
// Vista Plan — port de renderPlan/copyWeeklySummary de A2.8.
import Tracking from './Tracking';
import RecoveryWeek from './RecoveryWeek';
import { NOV16_DAYS, NOV16_ID } from '../logic/routineNov16';
import { FORMATS, GROUPS } from '../data/exercises';
import type { Plan, Session } from '../db/schema';
import { buildExerciseList, createSession, nextSessionSuggestion, weeklyCoveragePairs } from '../logic/session';
import { activityGroups, completedIds, hasActivity } from '../logic/activity';
import { ROUTINE_END, ROUTINE_ID, ROUTINE_START } from '../logic/publishedRoutine';
import { NOV9_AVAILABLE, NOV9_DAYS, NOV9_END, NOV9_ID } from '../logic/routineNov9';
import { NOV2_AVAILABLE, NOV2_DAYS, NOV2_END, NOV2_ID } from '../logic/routineNov2';
import { OCT26_AVAILABLE, OCT26_DAYS, OCT26_END, OCT26_ID } from '../logic/routineOct26';
import { isoDate } from '../logic/session';
import type { Ctx } from './types';

export default function PlanView({ ctx }: { ctx: Ctx }) {
  const { data } = ctx;
  const plan = data.plan;
  const gymMode = plan.routineRevision === GYM_ID || plan.routineRevision === THREE_ID;
  const homeMode = isHomeTravelRoutine(data) || isHomeRoutine(data);
  const [loadingRoutine, setLoadingRoutine] = useState(false);
  const [routineError, setRoutineError] = useState<string | null>(null);
  const loadReviewed = async () => {
    setLoadingRoutine(true);
    setRoutineError(null);
    try { await ctx.loadReviewedRoutine(); }
    catch { setRoutineError('No se pudo guardar la rutina. Tus datos anteriores se conservan. Volvé a intentarlo.'); }
    finally { setLoadingRoutine(false); }
  };
  const sessions = Object.values(data.sessions).filter(hasActivity);
  const suggestion = nextSessionSuggestion(ctx.curDate, data.sessions, plan);
  const scheduledSessions = Object.values(data.sessions)
    .filter((session) => gymMode ? Boolean(activeGymDay(session, plan.routineRevision)) : isHomeRoutine(data)
      ? Boolean(homeRoutineDay(session))
      : plan.routineRevision === TRAVEL_ID
      ? session.programTitle?.startsWith(TRAVEL_TITLE)
      : plan.routineRevision === NOV16_ID && plan.week === '16–22 nov'
      ? NOV16_DAYS.some(day => day.date === session.date)
      : plan.routineRevision === NOV9_ID && plan.week === '9–15 nov'
      ? NOV9_DAYS.some(day => day.date === session.date)
      : plan.routineRevision === NOV2_ID && plan.week === '2–8 nov'
      ? NOV2_DAYS.some(day => day.date === session.date)
      : plan.routineRevision === OCT26_ID && plan.week === '26 oct – 1 nov'
      ? OCT26_DAYS.some(day => day.date === session.date)
      : session.programTitle?.startsWith('Próxima semana') || session.programTitle?.startsWith('Semana revisada'))
    .sort((a, b) => a.date.localeCompare(b.date));

  const set = (patch: Partial<Plan>) => ctx.putPlan(patch);

  const avgMetric = (key: 'lumbarAfter' | 'knee') => {
    const vals = sessions.filter((s) => s.metrics).map((s) => s.metrics![key]);
    return vals.length ? (vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(1) : '-';
  };

  const mostUsed = (prop: 'format' | 'mode') => {
    const counts: Record<string, number> = {};
    for (const s of sessions) counts[s[prop]] = (counts[s[prop]] ?? 0) + 1;
    return Object.entries(counts).sort((a, b) => b[1] - a[1])[0]?.[0] ?? '-';
  };

  const copyWeeklySummary = () => {
    const ordered = [...sessions].sort((a, b) => a.date.localeCompare(b.date));
    const txt =
      `KINEX — resumen semanal\nSemana: ${plan.week}\nFoco principal: ${plan.focus}\nFoco secundario: ${plan.secondary || '-'}\nObjetivo: ${plan.objective || '-'}\nRegla personal: ${plan.rule || '-'}\n\nSesiones guardadas: ${ordered.length}\n` +
      ordered
        .map(
          (s) =>
            `- ${s.date}: ${activityGroups(s, ctx.allEx).map((g) => GROUPS[g].label).join(' + ')} · Hechos: ${completedIds(s).map((id) => ctx.allEx[id]?.name ?? id).join(', ')} · ${FORMATS[s.format].name} · ${s.mode} · notas: ${s.metrics?.notes || ''}`,
        )
        .join('\n');
    if (navigator.clipboard) {
      navigator.clipboard.writeText(txt).then(
        () => alert('Resumen copiado.'),
        () => ctx.setModal({ type: 'summary', text: txt }),
      );
    } else {
      ctx.setModal({ type: 'summary', text: txt });
    }
  };

  const applySuggestion = () => {
    ctx.patchSession({ groups: suggestion.groups });
    ctx.setView('today');
  };

  const loadNextWeek = () => {
    const nextPlan: Plan = {
      ...plan,
      week: 'Próxima semana',
      focus: plan.focus || 'Fuerza base',
      secondary: plan.secondary || 'Técnica + movilidad',
      objective: plan.objective || 'Cuatro sesiones de fuerza que cubren todos los grupos durante la semana.',
      notes: `${plan.notes ? `${plan.notes.trim()} ` : ''}La semana cubre todos los grupos de fuerza antes de repetir uno y rota ejercicios según el historial. El aeróbico cotidiano va por separado.`,
    };

    // Cuatro días repartidos (lun, mar, jue, sáb): cubren los siete grupos
    // antes de repetir uno. Los ejercicios siguen rotando según el historial.
    // Nunca pisa una sesión que el usuario ya guardó en su historial.
    const from = new Date(`${ctx.curDate}T12:00:00`);
    const daysToMonday = ((8 - from.getDay()) % 7) || 7;
    const monday = new Date(from);
    monday.setDate(from.getDate() + daysToMonday);
    const dateAt = (offset: number) => {
      const date = new Date(monday);
      date.setDate(monday.getDate() + offset);
      return isoDate(date);
    };
    const drafts: Record<string, Session> = {};
    const coverage = weeklyCoveragePairs(data.sessions, dateAt(0));
    const scheduled = [0, 1, 3, 5].map((offset, index) => {
      const date = dateAt(offset);
      const existing = data.sessions[date];
      // No toca una sesión hecha ni una rutina futura que ya dejaste armada.
      if ((existing && (hasActivity(existing) || existing.manuallyEdited || existing.selectedExercises !== undefined)) || existing?.programmed?.length) {
        drafts[date] = existing;
        return existing;
      }
      const visibleHistory = { ...data.sessions, ...drafts };
      const session = { ...createSession(date, visibleHistory, nextPlan), groups: coverage[index] };
      // Para esta selección, las sesiones ya programadas cuentan como uso: así
      // la semana no repite el mismo ejercicio en sus tres días aunque todavía
      // no se hayan marcado como realizadas.
      const historyForExercises = Object.fromEntries(
        Object.entries(visibleHistory).map(([key, value]) => [key, drafts[key] ? {
          ...value, completed: { ...value.completed, ...Object.fromEntries((value.programmed ?? []).map((id) => [id, true])) },
        } : value]),
      );
      const programmed = buildExerciseList(session, ctx.allEx, historyForExercises).map((entry) => entry.id);
      const planned: Session = {
        ...session,
        date,
        format: 'base' as const,
        programmed,
        programTitle: `Próxima semana · ${session.groups.map((group) => GROUPS[group].label).join(' + ')}`,
      };
      drafts[date] = planned;
      return planned;
    });
    ctx.putPlan(nextPlan);
    ctx.putSessions(scheduled);
  };

  return (
    <div className="plan">
      <Tracking ctx={ctx} />
      {gymMode && (
        <div className="suggestion-card">
          <h3>Gimnasio · {plan.routineRevision === THREE_ID ? 'Tres' : 'Dos'} días con pesas</h3>
          <p>{plan.routineRevision === THREE_ID ? 'Las sesiones pendientes se ajustan a lo que marcaste el día anterior. Abrí cada fecha para ver la selección con pesas y poleas.' : plan.objective}</p><p>{plan.notes}</p>
          <button className="btn btn-primary" disabled={loadingRoutine} onClick={() => void loadReviewed()}>Abrir próxima sesión</button>
          {routineError && <p role="alert">{routineError}</p>}
        </div>
      )}
      {isHomeRoutine(data) && (
        <div className="suggestion-card" data-testid="home-routine-plan">
          <h3>Rutina con tus pesas y bandas</h3>
          <p>Tus sesiones están cargadas en Hoy. Abrí cada día para ver sus ejercicios y el tiempo estimado según las series, los descansos y los cambios de ejercicio.</p>
          <p>Podés ajustar los grupos, el formato o el modo desde Hoy. Tus elecciones y los entrenamientos registrados se conservan.</p>
        </div>
      )}
      {isoDate(new Date()) >= '2026-11-28' && isoDate(new Date()) <= '2026-12-06' && (
        <div className="suggestion-card">
          <h3>Rutina con pesas y bandas · 30 nov – 6 dic</h3>
          <p>Cinco sesiones con el tiempo estimado de cada día en Hoy. Si se te pasa un día, las pendientes se corren en orden. Los días editados o con registros se conservan.</p>
          <details className="travel-plan-changes">
            <summary>Ejercicios nuevos y alternativas</summary>
            <p>Primer día de piernas: Banded squat + lateral leg sustituye a Sit-to-Stand y Quadruped kickback al puente de glúteos. Segundo día: Split stance deadlift sustituye al puente y Flutter kicks a Bird Dog.</p>
            <p>La base usa Quadruped kickback y Hams bridge steps: no requiere banco ni anclaje para un curl sentado. Side kick through, Bumper dead bug y Alt tuck ups son opciones avanzadas para sustituir el lugar de Flutter kicks; Dead Bug queda como alternativa más simple.</p>
            <p>Las variantes cambian un solo ejercicio. Si hacés cuatro de las cinco sesiones, continuá con la pendiente antes de repetir un bloque.</p>
          </details>
          {plan.routineRevision !== TRAVEL_ID && <ul>{TRAVEL_DAYS.map(day => <li key={day.date}>{new Date(day.date + "T12:00:00").toLocaleDateString("es-AR", { weekday: "long" })} · {day.label}</li>)}</ul>}
          <button className="btn btn-primary" disabled={loadingRoutine} onClick={() => void loadReviewed()}>
            {loadingRoutine ? 'Guardando rutina…' : plan.routineRevision === TRAVEL_ID ? 'Abrir próxima sesión' : 'Cargar semana con pesas y bandas'}
          </button>
          {routineError && <p role="alert">{routineError}</p>}
        </div>
      )}
      <RecoveryWeek revision={plan.routineRevision} loading={loadingRoutine} error={routineError} onLoad={() => void loadReviewed()} />
      <details className="wkcard"><summary>{homeMode ? 'Equipo de esta rutina' : 'Equipo de tu gimnasio'}</summary><p>{homeMode ? 'Tus dos pesas, bandas y ejercicios en el suelo. Las sesiones de tu rutina aparecen en Hoy.' : GYM_EQUIPMENT.join(' · ')}</p>{!homeMode && <p>La selección automática usa este equipo. Las máquinas no confirmadas siguen disponibles para elegir manualmente.</p>}</details>
      <div className="sectionhead">
        <div>
          <h2>Plan</h2>
          <p>Foco semanal editable y resumen para ajustar la próxima semana.</p>
        </div>
        <button className="mini" onClick={() => ctx.setView('requests')}>✎ Pedidos</button>
      </div>
      {isoDate(new Date()) >= NOV9_AVAILABLE && isoDate(new Date()) <= NOV9_END && (
        <div className="suggestion-card" data-testid="reviewed-routine-nov9">
          <div className="t">Rutina semanal · 9–15 nov</div>
          <h3>Lunes: pecho y tríceps</h3>
          <p>Propuesta base: martes espalda y bíceps. Jueves piernas y hombros. Sábado: piernas y core. Miércoles, viernes y domingo quedan para recuperación.</p>
          <p>Se conservan el historial y los días que ya empezaste, guardaste, editaste o programaste. Si registraste actividad el día anterior, los días pendientes se ajustan. Abajo ves los ejercicios vigentes. Un día que ya empezaste se conserva: podés editarlo sin borrar sus registros.</p>
          <p>Usá cargas controladas, dejando 2–3 repeticiones en reserva. Las cargas no aumentan automáticamente. Empezá por el extremo inferior del rango de repeticiones de cada ficha.</p>
          <p>Bíceps: curl con barra y palmas hacia arriba + martillo con mancuernas y palmas enfrentadas. La propuesta reemplaza el curl con giro de muñeca; el martes pasado y tus registros se conservan.</p>
          <p>Abdominales: cuatro ejercicios variados, uno avanzado, dos intermedios y uno fácil. Farmer Carry y Suitcase Carry quedan para elección manual. La opción avanzada se reemplaza si no podés hacerla con control y sin molestias.</p>
          <p>Gemelos sentado con mancuerna reemplaza la elevación de pie. Banco y mancuernas, sin suponer una máquina de gemelos.</p>
          <p>Pará si aparece molestia lumbar o irradiada. Bici o caminata suave como complemento opcional.</p>
          <button className="btn btn-primary" disabled={loadingRoutine} onClick={() => void loadReviewed()}>
            {loadingRoutine ? 'Guardando rutina…' : plan.routineRevision === NOV9_ID ? 'Abrir próximo día de la rutina' : 'Cargar semana del 9 de noviembre'}
          </button>
          {routineError && <p role="alert">{routineError}</p>}
        </div>
      )}
      {isoDate(new Date()) >= NOV2_AVAILABLE && isoDate(new Date()) <= NOV2_END && isoDate(new Date()) < NOV9_AVAILABLE && (
        <div className="suggestion-card" data-testid="reviewed-routine-nov2">
          <div className="t">Rutina semanal · 2–8 nov</div>
          <h3>Lunes: piernas y hombros</h3>
          <p>Martes: pecho y tríceps. Jueves: espalda y bíceps. Sábado: piernas y core. Miércoles, viernes y domingo quedan para recuperación.</p>
          <p>Se conservan el historial y los días que ya empezaste, guardaste, editaste o programaste. Las sesiones conservadas pueden diferir de esta propuesta.</p>
          <p>Usá cargas controladas, dejando 2–3 repeticiones en reserva. Las cargas no aumentan automáticamente. Empezá por el extremo inferior del rango de repeticiones de cada ficha.</p>
          <p>Pará si aparece molestia lumbar o irradiada. Bici o caminata suave como complemento opcional.</p>
          <button className="btn btn-primary" disabled={loadingRoutine} onClick={() => void loadReviewed()}>
            {loadingRoutine ? 'Guardando rutina…' : plan.routineRevision === NOV2_ID ? 'Abrir próximo día de la rutina' : 'Cargar semana del 2 de noviembre'}
          </button>
          {routineError && <p role="alert">{routineError}</p>}
        </div>
      )}
      {isoDate(new Date()) >= OCT26_AVAILABLE && isoDate(new Date()) <= OCT26_END && (
        <div className="suggestion-card" data-testid="reviewed-routine-oct26">
          <div className="t">Rutina revisada · 26 oct – 1 nov</div>
          <h3>Cuatro días: lunes, martes, jueves y sábado</h3>
          <p>Miércoles, viernes y domingo quedan para recuperación. Los grupos de fuerza se reparten con descanso entre repeticiones.</p>
          <p>Se conservan el historial y los días que ya empezaste, editaste o programaste.</p>
          <p>Esta es una revisión puntual del historial de ejercicios, no un cálculo automático de progreso en fuerza. Las series y repeticiones son objetivos de las fichas. El registro actual permite marcar ejercicios realizados; todavía no permite ingresar kilos, repeticiones reales y esfuerzo por serie.</p>
          <p>Usá cargas controladas, dejando 2–3 repeticiones en reserva. No aumentamos el peso automáticamente ni fijamos kilos sin registros de carga. Parar si aparece molestia lumbar o irradiada.</p>
          <p>El abdominal en banco inclinado queda condicionado a tu tolerancia e indicaciones: sin peso y con recorrido recortado. Si molesta o no está indicado, omitilo; Bird Dog ya está incluido. Bici o remo son complementos opcionales.</p>
          <button className="btn btn-primary" disabled={loadingRoutine} onClick={() => void loadReviewed()}>
            {loadingRoutine ? 'Guardando rutina…' : plan.routineRevision === OCT26_ID ? 'Abrir próximo día de la rutina' : 'Cargar semana del 26 de octubre'}
          </button>
          {routineError && <p role="alert">{routineError}</p>}
        </div>
      )}
      {isoDate(new Date()) >= ROUTINE_START && isoDate(new Date()) <= ROUTINE_END && (
        <div className="suggestion-card" data-testid="reviewed-routine">
          <div className="t">Rutina revisada · 28 sep – 4 oct</div>
          <h3>Rutina de la semana</h3>
          <p>Los días pendientes se ajustan si coinciden con los músculos de un día contiguo. Abajo podés ver los grupos y ejercicios vigentes.</p>
          <p>La rutina se carga sin reemplazar tu historial ni los días que ya empezaste. Cada tilde cuenta como actividad, sin guardar otro formulario.</p>
          {plan.routineRevision === ROUTINE_ID
            ? <b>Rutina cargada. Abrí los días de abajo o la pestaña Hoy.</b>
            : <button className="btn btn-primary" disabled={loadingRoutine} onClick={() => void loadReviewed()}>{loadingRoutine ? 'Guardando rutina…' : 'Cargar rutina revisada'}</button>}
          {routineError && <p role="alert">{routineError}</p>}
          <p>Complemento opcional: bici o remo ergómetro. No reemplaza la sesión de fuerza ni cuenta como espalda realizada.</p>
          <button className="btn btn-soft" onClick={() => ctx.setModal({ type: 'libInfo', id: 'rowing_erg' })}>Ver remo ergómetro</button>
          <p>El ajuste automático semanal y la sincronización privada todavía están pendientes. Esta es la revisión concreta de esta semana.</p>
        </div>
      )}
      <div>
        <div className="wkcard">
          <div className="field">
            <label>Semana</label>
            <input value={plan.week} onChange={(e) => set({ week: e.target.value })} />
          </div>
          <div className="field-row">
            <div className="field">
              <label>Foco principal</label>
              <input value={plan.focus} onChange={(e) => set({ focus: e.target.value })} placeholder="Fuerza, Rodilla, Core..." />
            </div>
            <div className="field">
              <label>Foco secundario</label>
              <input value={plan.secondary} onChange={(e) => set({ secondary: e.target.value })} placeholder="Espalda, movilidad..." />
            </div>
          </div>
          <div className="field">
            <label>Objetivo de la semana</label>
            <textarea value={plan.objective} onChange={(e) => set({ objective: e.target.value })} placeholder="Ej: priorizar tren superior y no irritar rodilla." />
          </div>
          <div className="field">
            <label>Regla personal</label>
            <textarea value={plan.rule} onChange={(e) => set({ rule: e.target.value })} placeholder="Ej: si rodilla >3/10, evitar estocadas." />
          </div>
          <div className="field">
            <label>Notas del plan</label>
            <textarea value={plan.notes} onChange={(e) => set({ notes: e.target.value })} />
          </div>
        </div>
        {!homeMode && !gymMode && <div className="suggestion-card">
          <div className="t">Sugerencia para {ctx.curDate}</div>
          <h3>{suggestion.groups.map((group) => GROUPS[group].label).join(' + ')}</h3>
          <p>{suggestion.reason}</p>
          <div className="suggestion-actions">
            <button className="btn btn-primary" onClick={applySuggestion}>Aplicar a este día</button>
            <button className="btn btn-soft" onClick={loadNextWeek}>Organizar próxima semana</button>
          </div>
          <p>Organizar próxima semana arma cuatro borradores automáticos a partir del lunes siguiente a la fecha seleccionada. Usa el historial para elegir y rotar ejercicios.</p>
        </div>}
        {scheduledSessions.length > 0 && (
          <div className="festival-routine">
            <div className="t">{homeMode || gymMode || plan.routineRevision === ROUTINE_ID || plan.routineRevision === OCT26_ID || plan.routineRevision === NOV2_ID || plan.routineRevision === NOV9_ID ? 'Sesiones programadas' : 'Próxima semana cargada'}</div>
            <p>Abrí cada día para ver los ejercicios. Los días realizados se conservan, aunque difieran de la propuesta nueva.</p>
            {scheduledSessions.map((session) => (
              <button key={session.date} className="routine-session" onClick={() => { ctx.setCurDate(session.date); ctx.setView('today'); }}>
                <span><b>{session.date}</b><small>{routineDisplayTitle(session) ?? session.groups.map(group => GROUPS[group].label).join(' + ')}</small></span>
                <span>{buildExerciseList(session, ctx.allEx, data.sessions).map(entry => ctx.allEx[entry.id]?.name ?? entry.id).join(' · ') || 'Sin ejercicios elegidos para este día.'}</span>
                <i>Abrir ›</i>
              </button>
            ))}
          </div>
        )}
        <div className="wkvol">
          <div className="t">Estado de esta versión</div>
          <div className="hrow"><b>{sessions.length}</b> sesiones con actividad registrada</div>
          <div className="hrow">Formato más usado: <b>{mostUsed('format')}</b> · Modo más usado: <b>{mostUsed('mode')}</b></div>
          <div className="hrow">Lumbar promedio post: <b>{avgMetric('lumbarAfter')}</b> · Rodilla promedio: <b>{avgMetric('knee')}</b></div>
        </div>
      </div>
      <div className="apibox">
        <h3>Resumen semanal</h3>
        <p>Copia un resumen con tu historial, molestias y ejercicios para ajustar la siguiente semana.</p>
        <button className="btn btn-primary" onClick={copyWeeklySummary}>Copiar resumen</button>
      </div>
    </div>
  );
}
