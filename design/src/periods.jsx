/* periods.jsx — budget periods (start_date, end_date, is_active) + shared selector.
   One selected period lives in App and scopes everything that reads BUDGETS (Inicio card + Presupuestos). */
const MES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
const parseD = (s) => { const [y, m, d] = s.split("-").map(Number); return { y, m: m - 1, d }; };

/* "4 – 30 jun 2026" · "4 may – 3 jun 2026" · "15 dic 2026 – 14 ene 2027" */
const fmtRange = (p) => {
  const a = parseD(p.start_date), b = parseD(p.end_date);
  if (a.y !== b.y) return `${a.d} ${MES[a.m]} ${a.y} – ${b.d} ${MES[b.m]} ${b.y}`;
  if (a.m !== b.m) return `${a.d} ${MES[a.m]} – ${b.d} ${MES[b.m]} ${b.y}`;
  return `${a.d} – ${b.d} ${MES[b.m]} ${b.y}`;
};
const periodStatus = (p) => {
  if (p.is_active) return { label: "Activo", tone: "primary" };
  const act = BUDGET_PERIODS.find(x => x.is_active);
  return p.end_date < (act ? act.start_date : p.start_date) ? { label: "Cerrado", tone: "muted" } : { label: "Próximo", tone: "muted" };
};
const addDays = (iso, n) => { const d = new Date(iso + "T00:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const periodSubs = new Set();
const usePeriodsVersion = () => {
  const [, set] = React.useState(0);
  React.useEffect(() => { const f = () => set(v => v + 1); periodSubs.add(f); return () => periodSubs.delete(f); }, []);
};
const touchPeriods = () => {
  try { localStorage.setItem("oink.periods.v1", JSON.stringify(BUDGET_PERIODS)); } catch (e) {}
  periodSubs.forEach(f => f());
};
/* first period (other than `skipId`) whose dates cross [start, end] */
const periodOverlap = (start, end, skipId) => BUDGET_PERIODS.find(p => p.id !== skipId && start <= p.end_date && end >= p.start_date);
/* only one period is active at a time */
const savePeriod = (id, { start_date, end_date, is_active }) => {
  if (is_active) BUDGET_PERIODS.forEach(p => { p.is_active = false; });
  const cur = id && BUDGET_PERIODS.find(p => p.id === id);
  let savedId = id;
  if (cur) Object.assign(cur, { start_date, end_date, is_active: is_active || cur.is_active });
  else { savedId = "p" + Date.now().toString(36); BUDGET_PERIODS.push({ id: savedId, start_date, end_date, is_active }); }
  touchPeriods();
  return savedId;
};
const deletePeriod = (id) => {
  const p = BUDGET_PERIODS.find(x => x.id === id);
  if (!p || p.is_active) return;
  BUDGET_PERIODS.splice(BUDGET_PERIODS.indexOf(p), 1);
  for (let i = BUDGETS.length - 1; i >= 0; i--) if (BUDGETS[i].period_id === id) BUDGETS.splice(i, 1);
  touchPeriods();
};
const periodBudgets = (p) => BUDGETS.filter(b => b.period_id === p.id);

/* trigger — full (Presupuestos) or compact (inside the Inicio card) */
function PeriodSelector({ period, onOpen, compact = false }) {
  const st = periodStatus(period);
  return (
    <button type="button" className={"period-chip" + (compact ? " compact" : "")} onClick={onOpen}
      aria-haspopup="dialog" aria-label={`Periodo: ${fmtRange(period)}, ${st.label}. Cambiar periodo`}>
      <span className="pc-ic"><Icon name="cal" size={compact ? 16 : 18} sw={2.1} /></span>
      <span className="pc-txt">
        {!compact && <small>Periodo</small>}
        <b className="money">{fmtRange(period)}</b>
      </span>
      <Pill tone={st.tone}>{st.label}</Pill>
      <Icon name="chevd" size={17} sw={2.3} style={{ color: "var(--muted)" }} />
    </button>
  );
}

function PeriodSheet({ open, onClose, periodId, onPick, onManage }) {
  const list = [...BUDGET_PERIODS].sort((a, b) => b.start_date.localeCompare(a.start_date));
  const active = BUDGET_PERIODS.find(p => p.is_active);
  return (
    <Sheet open={open} onClose={onClose} title="Elegir periodo">
      <div className="stack" style={{ gap: 14 }}>
        <div className="period-list">
          {list.map(p => {
            const st = periodStatus(p), on = p.id === periodId, n = periodBudgets(p).length;
            return (
              <button key={p.id} type="button" className={"period-item" + (on ? " on" : "")} aria-pressed={on}
                onClick={() => { onPick(p.id); onClose(); }}>
                <span className="pi-radio" aria-hidden="true">{on && <Icon name="check" size={14} sw={3} />}</span>
                <span className="pi-mid">
                  <span className="pi-t money">{fmtRange(p)}</span>
                  <span className="pi-s">{n === 0 ? "Sin presupuestos" : n === 1 ? "1 presupuesto" : `${n} presupuestos`}</span>
                </span>
                <Pill tone={st.tone}>{st.label}</Pill>
              </button>
            );
          })}
        </div>
        <p className="fs12 t-muted fw7" style={{ lineHeight: 1.4 }}>Cada presupuesto pertenece a un periodo. Cambiarlo actualiza Inicio, Movimientos y Presupuestos.</p>
        {active && periodId !== active.id && (
          <button type="button" className="btn btn-text btn-block" onClick={() => { onPick(active.id); onClose(); }}>
            Volver al periodo activo
          </button>
        )}
        <button type="button" className="btn btn-text btn-block" onClick={() => { onClose(); onManage(); }}>
          <Icon name="settings" size={17} sw={2.1} /> Administrar periodos
        </button>
      </div>
    </Sheet>
  );
}

/* Ajustes › Periodos — list */
function Periods({ onEdit }) {
  const list = [...BUDGET_PERIODS].sort((a, b) => b.start_date.localeCompare(a.start_date));
  return (
    <div className="screen-pad screen-anim has-cta">
      <p className="fs13 t-muted fw7" style={{ padding: "0 4px", lineHeight: 1.4 }}>Un periodo es un rango de fechas. Cada presupuesto pertenece a uno, y solo uno puede estar activo.</p>
      <div className="card flush cat-list">
        {list.map(p => {
          const st = periodStatus(p), n = periodBudgets(p).length;
          return (
            <button key={p.id} type="button" className="row cat-item period-row" onClick={() => onEdit(p.id)}
              aria-label={`Editar periodo ${fmtRange(p)}, ${st.label}`}>
              <span className="ic" style={{ background: "var(--primary-soft)", color: "var(--primary)" }}><Icon name="cal" size={20} sw={2} /></span>
              <span className="mid">
                <span className="t1 money">{fmtRange(p)}</span>
                <span className="t2">{n === 0 ? "Sin presupuestos" : n === 1 ? "1 presupuesto" : `${n} presupuestos`}</span>
              </span>
              <Pill tone={st.tone}>{st.label}</Pill>
              <Icon name="chev" size={18} style={{ color: "var(--faint)" }} />
            </button>
          );
        })}
      </div>
    </div>
  );
}

function PeriodForm({ editId, onClose, onSaved }) {
  const cur = editId ? BUDGET_PERIODS.find(p => p.id === editId) : null;
  const last = [...BUDGET_PERIODS].sort((a, b) => b.end_date.localeCompare(a.end_date))[0];
  const defStart = last ? addDays(last.end_date, 1) : "2026-01-01";
  const [start, setStart] = React.useState(cur ? cur.start_date : defStart);
  const [end, setEnd] = React.useState(cur ? cur.end_date : addDays(defStart, 29));
  const [active, setActive] = React.useState(cur ? cur.is_active : false);
  const [err, setErr] = React.useState({});
  const locked = !!(cur && cur.is_active); // the active period can only be replaced by activating another
  const n = cur ? periodBudgets(cur).length : 0;

  const save = () => {
    const e = {};
    if (!start) e.start = "Elige la fecha de inicio";
    if (!end) e.end = "Elige la fecha final";
    if (!e.start && !e.end && end < start) e.end = "La fecha final debe ser igual o posterior al inicio";
    if (!e.start && !e.end) {
      const o = periodOverlap(start, end, editId);
      if (o) e.end = `Se cruza con el periodo ${fmtRange(o)}`;
    }
    setErr(e);
    if (e.start || e.end) return;
    const savedId = savePeriod(editId, { start_date: start, end_date: end, is_active: active });
    onClose();
    if (onSaved) onSaved(savedId);
    notifySuccess({ title: cur ? "Periodo actualizado" : "Periodo creado", sub: fmtRange({ start_date: start, end_date: end }) });
  };

  return (
    <div className="stack" style={{ gap: 16 }}>
      <div className="field"><label htmlFor="per-start">Fecha de inicio</label>
        <input id="per-start" className="input" type="date" value={start} aria-invalid={!!err.start}
          onChange={(e) => setStart(e.target.value)} />
        {err.start && <span className="field-err" role="alert">{err.start}</span>}</div>
      <div className="field"><label htmlFor="per-end">Fecha final</label>
        <input id="per-end" className="input" type="date" value={end} min={start || undefined} aria-invalid={!!err.end}
          onChange={(e) => setEnd(e.target.value)} />
        {err.end && <span className="field-err" role="alert">{err.end}</span>}</div>
      <div className="switch-row">
        <div className="sw-ic"><Icon name="bolt" size={19} sw={2.2} /></div>
        <div className="sw-txt">
          <div className="l1">Periodo activo</div>
          <div className="l2">{locked ? "Es el periodo activo. Para cambiarlo, activa otro periodo." : "Al activarlo, el periodo activo actual se desactiva."}</div>
        </div>
        <button type="button" className="switch" role="switch" aria-checked={active} aria-label="Periodo activo" disabled={locked}
          data-on={active ? "1" : "0"} onClick={() => setActive(v => !v)}><i /></button>
      </div>
      <div className="stack" style={{ gap: 4 }}>
        <button type="button" className="btn btn-primary btn-block btn-lg" onClick={save}>
          <Icon name="check" size={20} sw={2.4} /> {cur ? "Guardar cambios" : "Crear periodo"}
        </button>
        {cur && !locked && (
          <button type="button" className="btn btn-text danger btn-block"
            onClick={() => askConfirm({
              title: `¿Eliminar el periodo ${fmtRange(cur)}?`,
              message: n > 0 ? `También se eliminarán sus ${n} ${n === 1 ? "presupuesto" : "presupuestos"}. Tus movimientos se conservan. Esta acción no se puede deshacer.` : "Esta acción no se puede deshacer.",
              confirmLabel: "Eliminar periodo",
              onConfirm: () => { deletePeriod(cur.id); onClose(); notifySuccess({ title: "Periodo eliminado", sub: fmtRange(cur), tone: "expense" }); },
            })}><Icon name="trash" size={17} sw={2.2} /> Eliminar periodo</button>
        )}
      </div>
    </div>
  );
}

Object.assign(window, { fmtRange, periodStatus, periodBudgets, usePeriodsVersion, PeriodSelector, PeriodSheet, Periods, PeriodForm });
