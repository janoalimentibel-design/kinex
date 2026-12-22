import { gymDay, useGymSuggestion } from '../logic/gymRoutine';
import { isHomeTravelRoutine, hasRecordedTravelWork, travelDayFor, travelExerciseVariants, travelPrescription } from '../logic/routineTravel';
import { homePrescription, isHomeRoutine, routineDisplayTitle } from '../logic/homeRoutine';
import { estimateWorkoutDuration } from '../logic/workoutDuration';
import { RETIRED_EXERCISES } from '../data/gym';
import ActivityLog from './ActivityLog';
import { NOV16_DAYS, NOV16_ID, nov16Prescription } from '../logic/routineNov16';
// Vista Hoy — port de renderStrip/renderDay/renderGroups/renderExercise de A2.8.
import { useEffect, useState } from 'react';
import { DIAS, FORMATS, GROUPS, MES, PROGRESSIONS } from '../data/exercises';
import type { GroupId, Mode } from '../db/schema';
import { buildExerciseList, isoDate, restSeconds, type SessionEntry } from '../logic/session';
import { completedIds, hasActivity } from '../logic/activity';
import { colorOf, hasImage, isHoldImage, imageLabels, PhaseBlock } from './media';
import { IconCaret, IconCheck, IconChevron } from './icons';
import type { Ctx } from './types';

function weekDays(date: string): Date[] {
  const t = new Date(`${date}T12:00:00`);
  const wd = (t.getDay() + 6) % 7;
  const mon = new Date(t);
  mon.setDate(t.getDate() - wd);
  return [...Array(7)].map((_, i) => {
    const d = new Date(mon);
    d.setDate(mon.getDate() + i);
    return d;
  });
}

const MODES: [Mode, string][] = [['peso', 'Con peso'], ['sinpeso', 'Sin peso'], ['mix', 'Mixto']];

function workTimes(reps: string): number[] {
  const range = reps.match(/(\d+)\s*[–-]\s*(\d+)\s*(min|s)/i);
  if (range) {
    const multiplier = range[3].toLowerCase() === 'min' ? 60 : 1;
    return [Number(range[1]) * multiplier, Number(range[2]) * multiplier];
  }
  const single = reps.match(/(\d+)\s*(min|s)/i);
  if (!single) return [];
  return [Number(single[1]) * (single[2].toLowerCase() === 'min' ? 60 : 1)];
}

function timeLabel(seconds: number): string {
  return seconds % 60 === 0 ? `${seconds / 60} min` : `${seconds}s`;
}

function durationPart(seconds: number): string {
  const rounded = Math.max(0, Math.round(seconds));
  const minutes = Math.floor(rounded / 60);
  const remainder = rounded % 60;
  return minutes ? `${minutes} min${remainder ? ` ${remainder}s` : ''}` : `${remainder}s`;
}

function durationRange(minSeconds: number, maxSeconds: number): string {
  const min = durationPart(minSeconds);
  const max = durationPart(maxSeconds);
  return min === max ? min : `${min} – ${max}`;
}

export default function Today({ ctx, notice, warnings, dismissNotice }: {
  ctx: Ctx;
  active: boolean;
  notice: string | null;
  warnings: string[];
  dismissNotice: () => void;
}) {
  const { data, allEx, session, curDate } = ctx;
  const [openEx, setOpenEx] = useState<Record<string, boolean>>({});
  useEffect(() => setOpenEx({}), [curDate]);

  const homeMode = isHomeTravelRoutine(data) || isHomeRoutine(data);
  const unassignedHomeDay = homeMode && !session.programTitle && !hasRecordedTravelWork(session) &&
    !session.manuallyEdited && session.selectedExercises === undefined && session.programmed === undefined;
  const list = unassignedHomeDay ? [] : buildExerciseList(session, allEx, data.sessions);
  const travelDay = travelDayFor(session);
  const gymId = travelDay?.gym;
  const home = travelDay?.home;
  const activeHome = home && (list.some(entry => entry.id === home.kettlebell) ? home.kettlebell : home.base);
  const switchHome = home && activeHome && list.some(entry => entry.id === activeHome) &&
    !completedIds(session).includes(activeHome) && !session.setLogs?.[activeHome]?.length && !session.saved;
  const checked = new Set(completedIds(session));
  const visibleIds = new Set(list.map(entry => entry.id));
  const travelVariantSlots = list.flatMap(entry => {
    const variants = travelExerciseVariants(session, entry.id);
    if (!variants.length) return [];
    const family = entry.group === 'core' ? 'core' : variants.some(option => option.id === 'hams_bridge_steps') ? 'hamstrings' : 'glute';
    return [{
      id: entry.id,
      family,
      label: family === 'core' ? 'Variante de core' : family === 'hamstrings' ? 'Variante de isquiotibiales' : 'Variante de glúteos',
      options: variants.filter(option => option.id === entry.id || !visibleIds.has(option.id)),
      locked: Boolean(session.saved || checked.has(entry.id) || session.setLogs?.[entry.id]?.length),
    }];
  });
  const done = list.filter((x) => checked.has(x.id)).length;
  const pct = list.length ? Math.round((done / list.length) * 100) : 0;
  const d = new Date(`${curDate}T12:00:00`);
  const today = isoDate(new Date());
  const days = weekDays(curDate);
  const gymReset = useGymSuggestion(session, data, today);
  const displayTitle = routineDisplayTitle(session);
  const duration = unassignedHomeDay ? null : estimateWorkoutDuration(session, allEx, data.sessions);
  const moveWeek = (offset: number) => {
    const next = new Date(`${curDate}T12:00:00`);
    next.setDate(next.getDate() + offset * 7);
    ctx.setCurDate(isoDate(next));
  };

  const toggleDone = (id: string) => ctx.editExercise({ type: 'toggle', id });
  const groupsInOrder = [...new Set([...session.groups, ...list.map((entry) => entry.group)])];
  const displayedGroups = curDate < today && list.length ? [...new Set(list.map((entry) => entry.group))] : groupsInOrder;

  return (
    <>
      <div className="weekwrap">
        <div className="weekhead">
          <h2>Tu semana</h2>
          <span className="wk">{`${days[0].getDate()} ${MES[days[0].getMonth()]} – ${days[6].getDate()} ${MES[days[6].getMonth()]}`}</span>
        </div>
        <div className="week-navigation">
          <button className="btn btn-soft" aria-label="Semana anterior" onClick={() => moveWeek(-1)}><IconChevron direction="left" /></button>
          <button className="btn btn-soft" onClick={() => ctx.setCurDate(today)}>Hoy</button>
          <label className="week-date"><span className="visually-hidden">Buscar día</span><input type="date" aria-label="Buscar día" value={curDate} onChange={e => { if (e.target.value) ctx.setCurDate(e.target.value); }} /></label>
          <button className="btn btn-soft" aria-label="Semana siguiente" onClick={() => moveWeek(1)}><IconChevron direction="right" /></button>
        </div>
        <div className="days">
          {days.map((day) => {
            const di = isoDate(day);
            const s = data.sessions[di];
            return (
              <button
                type="button"
                aria-label={`${DIAS[day.getDay()]} ${day.getDate()} ${MES[day.getMonth()]}`}
                aria-pressed={di === curDate}
                key={di}
                className={`day ${di === curDate ? 'active' : ''} ${s && hasActivity(s) ? 'trained' : ''} ${di === today ? 'today' : ''}`}
                onClick={() => ctx.setCurDate(di)}
              >
                <div className="dn">{DIAS[day.getDay()]}</div>
                <div className="dd">{day.getDate()}</div>
                <div className="mo">{MES[day.getMonth()]}</div>
                <div className="dot"></div>
              </button>
            );
          })}
        </div>
      </div>

      {notice && (
        <div className="notice">
          <b>Migración completada.</b> {notice}
          {warnings.length > 0 && (
            <ul>{warnings.slice(0, 8).map((w, i) => <li key={i}>{w}</li>)}</ul>
          )}
          <button className="btn btn-soft" onClick={dismissNotice}>Entendido</button>
        </div>
      )}

      {curDate < today && !data.sessions[curDate] && <div className="notice">No hay un registro guardado para este día en este dispositivo. Los ejercicios de abajo son una sugerencia, no un entrenamiento realizado.</div>}
      {!travelDay && session.programTitle?.startsWith('Próxima semana · ') && (
        <div className="notice"><b>Borrador automático.</b> {session.programTitle}</div>
      )}
      {travelDay && (
        <>
          {travelVariantSlots.length > 0 && (
            <details className="wkcard travel-variants" data-testid="travel-variants">
              <summary>Variantes opcionales · reemplazar un ejercicio</summary>
              <p>Elegí una variante para sustituir ese ejercicio y mantener la cantidad del día.</p>
              {travelVariantSlots.map(slot => {
                const controlId = `travel-variant-${slot.family}-${slot.id}`;
                return (
                  <div className="field travel-variant" key={slot.id}>
                    <label htmlFor={controlId}>{slot.label}</label>
                    <select id={controlId} aria-label={slot.label} aria-describedby={`${controlId}-note`}
                      data-testid={`travel-variant-${slot.family}`} value={slot.id} disabled={slot.locked}
                      onChange={event => {
                        const replacement = event.target.value;
                        if (!slot.locked && replacement !== slot.id && slot.options.some(option => option.id === replacement)) {
                          ctx.editExercise({ type: 'replace', id: slot.id, replacement });
                        }
                      }}>
                      {slot.options.map(option => (
                        <option key={option.id} value={option.id}>
                          {allEx[option.id]?.name ?? option.label}{allEx[option.id]?.level === 'Avanzado' ? ' · Avanzado opcional' : ''}
                        </option>
                      ))}
                    </select>
                    <p id={`${controlId}-note`}>
                      {slot.locked ? 'Este ejercicio ya tiene registros o la sesión está guardada; la variante se conserva.'
                        : slot.family === 'glute' ? 'Single leg hip thrust requiere un banco firme. Si no tenés, elegí Quadruped kickback.'
                        : slot.family === 'core' ? 'Las opciones avanzadas son voluntarias y reemplazan solo este ejercicio. Dead Bug es la alternativa más simple.'
                        : 'Hams bridge steps puede reemplazar al curl con banda, sin sumar otro ejercicio.'}
                    </p>
                  </div>
                );
              })}
            </details>
          )}
          {switchHome && !homeMode && (
            <button className="btn btn-soft" onClick={() => ctx.editExercise({
              type: 'replace', id: activeHome,
              replacement: activeHome === home.kettlebell ? home.base : home.kettlebell,
            })}>
              {activeHome === home.kettlebell ? 'Volver al ejercicio base' : 'Cambiar a pesa rusa · ' + allEx[home.kettlebell].name}
            </button>
          )}
          {!homeMode && gymId && !list.some(entry => entry.id === gymId) && (
            <button className="btn btn-soft" disabled={session.saved}
              onClick={() => ctx.editExercise({ type: 'add', id: gymId })}>
              Tengo gimnasio · sumar {allEx[gymId]?.name}
            </button>
          )}
        </>
      )}
      {data.plan.routineRevision === NOV16_ID && NOV16_DAYS.some(day => day.date === curDate) && (
        <div className="notice" data-testid="recovery-day">
          <b>Semana de descarga activa.</b> {NOV16_DAYS.find(day => day.date === curDate)?.walkingText}
          <p>Seguí la propuesta de descarga de Plan. Tus ejercicios y registros anteriores se conservan.</p>
          <button className="btn btn-soft" onClick={() => ctx.setView('plan')}>Ver semana suave</button>
        </div>
      )}
      {unassignedHomeDay && <div className="notice" data-testid="home-routine-rest">
        <b>Rutina con tus pesas y bandas</b>
        <p>No queda un bloque pendiente para este día. Podés abrir otro día de tu rutina o elegir los grupos que querés trabajar.</p>
        <button className="btn btn-soft" onClick={() => ctx.setView('plan')}>Ver mi rutina</button>
        <button className="btn btn-ghost" onClick={() => ctx.setModal({ type: 'combo' })}>☰ Cambiar grupos</button>
      </div>}
      {!unassignedHomeDay && <div>
        {gymReset !== session && gymReset.selectedExercises?.join() !== list.map(e => e.id).join() && (
          <details className="notice">
            <summary>Ver propuesta de gimnasio sin repetir lo de ayer</summary>
            <p>{gymReset.selectedExercises?.map(id => allEx[id]?.name).join(' · ')}</p>
            <button className="btn btn-soft" onClick={ctx.useGymSuggestion}>Reemplazar mi selección por esta propuesta</button>
          </details>
        )}
        <div className="dayhead">
          <div className="dlabel">{`${DIAS[d.getDay()]} ${d.getDate()} ${MES[d.getMonth()]} · ${data.plan.week || 'Semana 1'} · ${data.plan.focus || 'Fuerza'}`}</div>
          {displayTitle && curDate >= today && <div className="program-title">{displayTitle}</div>}
          <div className="focus">
            Sesión{' '}
            {displayedGroups.map((g, i) => (
              <span key={i} className="gtag" style={{ background: colorOf(g) }}>{GROUPS[g].label}</span>
            ))}
          </div>
          <div className="meta">
            <span>⏱ <b data-testid="workout-duration">{duration?.label ?? 'A tu ritmo'}</b></span>
            <span>◎ <b>{list.length} ejercicios</b></span>
            <span><b>{displayedGroups.length}</b> grupos</span>
          </div>
        </div>

        {duration && (
          <details className="wkcard" data-testid="workout-duration-breakdown">
            <summary>Ver tiempo por partes</summary>
            <p>Entrada en calor: {durationPart(duration.warmupSeconds)}.</p>
            <p>Trabajo de las series: {durationRange(duration.workMinSeconds, duration.workMaxSeconds)}.</p>
            <p>Descansos: {durationPart(duration.restSeconds)}.</p>
            <p>Cambios de ejercicio: {durationPart(duration.transitionSeconds)}.</p>
            {duration.assumptions.length > 0 && <p>{duration.assumptions.join(' ')}</p>}
          </details>
        )}

        <p className="sh-sub">La rutina es una sugerencia. Sumá músculos en «Cambiar grupos» y ejercicios con «+ ejercicio», sin límite de dos. Al cambiar de formato se conservan tus ejercicios elegidos. Si cambiás un músculo, se conservan los del músculo que sigue. Lo ya realizado queda en Historial.</p>
        <div className="segwrap">
          <div className="seglabel">Formato</div>
          <div className="segment">
            {(Object.entries(FORMATS) as [typeof session.format, (typeof FORMATS)[keyof typeof FORMATS]][]).map(([k, f]) => (
              <button key={k} className={session.format === k ? 'on' : ''} onClick={() => ctx.patchSession({ format: k })}>
                {f.name}
              </button>
            ))}
          </div>
        </div>

        {session.format === 'ext' && session.groups.length === 2 && (
          <div className="segwrap">
            <div className="seglabel">Ejercicio extra</div>
            <div className="segment">
              <button className={session.extraTarget === 'auto' ? 'on' : ''} onClick={() => ctx.patchSession({ extraTarget: 'auto' })}>Auto</button>
              <button className={session.extraTarget === 'g1' ? 'on' : ''} onClick={() => ctx.patchSession({ extraTarget: 'g1' })}>{GROUPS[session.groups[0]].label}</button>
              <button className={session.extraTarget === 'g2' ? 'on' : ''} onClick={() => ctx.patchSession({ extraTarget: 'g2' })}>{GROUPS[session.groups[1]].label}</button>
            </div>
          </div>
        )}

        <div className="segwrap">
          <div className="seglabel">Modo</div>
          <div className="segment">
            {MODES.map(([k, label]) => (
              <button
                key={k}
                className={session.mode === k ? 'on' : ''}
                onClick={() => ctx.patchSession({ mode: k })}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="actions">
          <button className="btn btn-ghost" onClick={() => ctx.setModal({ type: 'combo' })}>☰ Cambiar grupos</button>
          <button className="btn btn-ghost" onClick={() => ctx.setModal({ type: 'saveSession' })}>Sensaciones y notas</button>
          <button className="btn btn-ghost" onClick={() => ctx.setModal({ type: 'revisions' })}>Deshacer / versiones del día</button>
        </div>

        <div className="prog">
          <div className="bar"><div className="fill" style={{ width: `${pct}%` }}></div></div>
          <div className="proglab"><span>{done} de {list.length} ejercicios</span><span>{pct}%</span></div>
        </div>

        <div className="list">
          {displayedGroups.map((g) => {
            const exs = list.filter((x) => x.group === g);
            const difficulties = [
              ['Avanzado', 'avanzado', 'avanzados'],
              ['Progresivo', 'intermedio', 'intermedios'],
              ['Inicial', 'fácil', 'fáciles'],
            ].map(([level, singular, plural]) => {
              const count = exs.filter(entry => allEx[entry.id]?.level === level).length;
              return `${count} ${count === 1 ? singular : plural}`;
            }).join(' · ');
            return (
              <div key={g}>
                <div className="grp-head">
                  <span className="gdot" style={{ background: colorOf(g) }}></span>
                  <span className="gn" style={{ color: colorOf(g) }}>{GROUPS[g].label}</span>
                  <div className="grp-actions">
                    <button className="mini" onClick={() => ctx.setModal({ type: 'addToGroup', group: g })}>+ ejercicio</button>
                  </div>
                </div>
                {g === 'core' && exs.length > 0 && (
                  <p className="sh-sub" data-testid="core-difficulty-summary">
                    Dificultad: {difficulties}.
                  </p>
                )}
                {g === 'core' && session.mode === 'peso' && !session.manuallyEdited && !exs.some(entry => allEx[entry.id]?.level === 'Avanzado') && (
                  <p className="sh-sub">En modo Con peso se muestran ejercicios con carga. Elegí Mixto para incluir la opción avanzada colgado.</p>
                )}
                {exs.map((entry) => (
                  <ExerciseCard
                    key={entry.id}
                    ctx={ctx}
                    entry={entry}
                    open={Boolean(openEx[entry.id])}
                    toggleOpen={() => setOpenEx((o) => ({ ...o, [entry.id]: !o[entry.id] }))}
                    toggleDone={() => toggleDone(entry.id)}
                  />
                ))}
              </div>
            );
          })}
        </div>
      </div>}
      <ActivityLog key={curDate} ctx={ctx} />
    </>
  );
}

function ExerciseCard({ ctx, entry, open, toggleOpen, toggleDone }: {
  ctx: Ctx;
  entry: SessionEntry;
  open: boolean;
  toggleOpen: () => void;
  toggleDone: () => void;
}) {
  const { allEx, session } = ctx;
  const e = allEx[entry.id];
  if (!e) return <div className="ex"><div className="ex-head"><div className="nm">{session.exerciseLog?.find((item) => item.id === entry.id)?.name ?? entry.id}</div></div><button className="btn btn-danger" onClick={() => ctx.editExercise({ type: 'remove', id: entry.id })}>Quitar del día</button></div>;
  const done = completedIds(session).includes(entry.id);
  const prescription = gymDay(session)?.prescriptions[entry.id] ?? homePrescription(session, entry.id) ?? travelPrescription(session, entry.id) ?? (ctx.data.plan.routineRevision === NOV16_ID ? nov16Prescription(session.date, entry.id) : undefined);
  const load = e.modes.includes('peso') && e.modes.includes('sinpeso') ? 'mixto' : e.modes.includes('peso') ? 'con peso' : 'sin peso';
  const times = workTimes(prescription?.reps ?? e.reps);

  const remove = () => ctx.editExercise({ type: 'remove', id: entry.id });
  const origId = entry.id;
  const replaceWith = (targetId: string) => ctx.editExercise({ type: 'replace', id: entry.id, replacement: targetId });
  const links = PROGRESSIONS[entry.id];
  const visibleIds = new Set(buildExerciseList(session, allEx, ctx.data.sessions).map(e => e.id));

  return (
    <div className={`ex ${done ? 'done' : ''} ${open ? 'open' : ''}`}>
      <div className="ex-head" onClick={toggleOpen}>
        <div className="ex-ti">
          <div className="nm">{e.name}</div>
          <div className="sub">{prescription?.sets ?? e.sets}×{prescription?.reps ?? e.reps} · desc <b>{prescription?.rest ?? e.rest}</b></div>
          <div className="badges">
            <span className="badge">{load}</span>
            <span className={`badge ${e.level === 'Avanzado' ? 'adv' : 'auto'}`}>{e.group === 'core' ? e.level === 'Inicial' ? 'Fácil' : e.level === 'Progresivo' ? 'Intermedio' : e.level : e.level}</span>
            {hasImage(entry.id) && <span className="badge auto">foto</span>}
            {entry.src === 'extra-auto' && <span className="badge">extra</span>}
            {entry.src === 'reemplazo' && <span className="badge">cambio</span>}
          </div>
        </div>
        <button className="chk" aria-label={`Marcar ${e.name}`} aria-pressed={Boolean(done)} onClick={(ev) => { ev.stopPropagation(); toggleDone(); }}><IconCheck /></button>
        <IconCaret />
      </div>
      <div className="ex-body">
        {prescription?.instruction && <p className="notice">{prescription.instruction}</p>}
        <div className={`phases ${isHoldImage(entry.id) ? 'hold-phases' : imageLabels(entry.id).length === 2 ? 'two-phases' : ''}`}>
          {imageLabels(entry.id).map((p) => <PhaseBlock key={p} id={entry.id} exercise={e} label={p} />)}
        </div>
        <div className="ex-info">
          <div className="stats">
            <div className="stat"><div className="v">{prescription?.sets ?? e.sets}</div><div className="k">Series</div></div>
            <div className="stat"><div className="v">{prescription?.reps ?? e.reps}</div><div className="k">{times.length ? 'Tiempo' : 'Reps'}</div></div>
            <div className="stat"><div className="v">{prescription?.rest ?? e.rest}</div><div className="k">Descanso</div></div>
          </div>
          {times.length > 0 && (
            <div className="work-timers">
              <span>Tiempo de trabajo</span>
              {times.map((seconds) => (
                <button key={seconds} className="mini" onClick={() => ctx.startTimer(e.name, seconds)}>▶ {timeLabel(seconds)}</button>
              ))}
            </div>
          )}
          <button className="btn btn-soft rest-start" onClick={() => ctx.startRest(e.name, restSeconds(prescription?.rest ?? e.rest))}>
            ▶ Descanso {prescription?.rest ?? e.rest}
          </button>
          <div className="block">
            <div className="bt"><span className="bd"></span>Puntos técnicos</div>
            {e.cues.map((c, i) => <div className="cue" key={i}><span className="n">{i + 1}</span><span>{c}</span></div>)}
          </div>
          <div className="block">
            <div className="bt"><span className="bd" style={{ background: 'var(--warn)' }}></span>Errores comunes</div>
            {e.errors.map((c, i) => <div className="err" key={i}><span className="n">×</span><span>{c}</span></div>)}
          </div>
          <div className="why">
            {e.notes}
            <br /><br />
            <b>Tags:</b> {e.tags.join(' · ')}
          </div>
          <div className="card-actions">
            <button className="btn btn-soft" onClick={() => ctx.setModal({ type: 'replace', origId, group: e.group as GroupId })}>Cambiar</button>
            {links?.easier && !RETIRED_EXERCISES.has(links.easier) && allEx[links.easier] && !visibleIds.has(links.easier) && (
              <button className="btn btn-soft prog-btn" onClick={() => replaceWith(links.easier!)}>↓ {allEx[links.easier].name}</button>
            )}
            {links?.harder && !RETIRED_EXERCISES.has(links.harder) && allEx[links.harder] && !visibleIds.has(links.harder) && (
              <button className="btn btn-soft prog-btn" onClick={() => replaceWith(links.harder!)}>
                ↑ {allEx[links.harder].name}
              </button>
            )}
            <button className="btn btn-danger" onClick={remove}>Quitar del día</button>
          </div>
        </div>
      </div>
    </div>
  );
}
