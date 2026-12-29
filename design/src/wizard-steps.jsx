/* wizard-steps.jsx — step views for the "Crear plan" flow
   Pure presentational; all state lives in Wizard (wizard.jsx). */
const { useMemo: useMemoW, useState: useStateW } = React;

/* suggested split (sums to 100) */
const PLAN_TEMPLATE = [
  { cat: "Renta",        w: 30 },
  { cat: "Mercado",      w: 18 },
  { cat: "Servicios",    w: 8  },
  { cat: "Transporte",   w: 9  },
  { cat: "Restaurantes", w: 10 },
  { cat: "Ocio",         w: 8  },
  { cat: "Ahorro",       w: 17 },
];

/* =================== STEP 1 · PERIODO =================== */
function StepPeriodo({ period, setPeriod, onNew }) {
  const list = [...BUDGET_PERIODS].sort((a, b) => b.start_date.localeCompare(a.start_date));
  return (
    <div className="wiz-pad">
      {list.map(p => {
        const st = periodStatus(p), n = periodBudgets(p).length, on = period === p.id;
        return (
          <button key={p.id} type="button" className={"opt" + (on ? " on" : "")} aria-pressed={on} onClick={() => setPeriod(p.id)}>
            <span className="opt-ic"><Icon name="cal" size={23} sw={2.1} /></span>
            <span className="opt-mid">
              <span className="t1 money">{fmtRange(p)}</span>
              <span className="t2">{st.label} · {n === 0 ? "Sin presupuestos" : n === 1 ? "1 presupuesto" : `${n} presupuestos`}</span>
            </span>
            <span className="opt-check"><Icon name="check" size={14} sw={3} /></span>
          </button>
        );
      })}
      <button type="button" className="opt-add" onClick={onNew}>
        <span className="ic"><Icon name="plus" size={20} sw={2.6} /></span>
        <span className="opt-mid">
          <span className="t1">Crear nuevo periodo</span>
          <span className="t2">Define sus fechas de inicio y fin</span>
        </span>
      </button>
      <div className="rowflex gap8 fs13 t-muted fw7" style={{ padding: "8px 6px 0" }}>
        <Icon name="bolt" size={16} sw={2.2} />
        <span>Cada presupuesto del plan pertenecerá al periodo que elijas.</span>
      </div>
    </div>
  );
}

/* =================== STEP 2 · CUENTAS =================== */
const ACC_TYPES = [
  { type: "Banco",     icon: "building", hue: 210 },
  { type: "Cartera",   icon: "wallet",   hue: 30  },
  { type: "Tarjeta",   icon: "card",     hue: 293 },
  { type: "Inversión", icon: "piggy",    hue: 158 },
];

function NewAccountInline({ onCancel, onCreate, dark }) {
  const [name, setName] = useStateW("");
  const [typeIx, setTypeIx] = useStateW(0);
  const [bal, setBal] = useStateW("");
  const t = ACC_TYPES[typeIx];
  const valid = name.trim().length > 0;
  return (
    <div className="newacc">
      <div className="newacc-h">
        <IconTile icon={t.icon} hue={t.hue} size={36} dark={dark} />
        <span className="t1">Nueva cuenta</span>
        <button className="brow-x" onClick={onCancel} aria-label="cancelar"><Icon name="close" size={15} sw={2.4} /></button>
      </div>
      <div className="field"><label>Nombre</label>
        <input className="input" placeholder="Ej. Santander" value={name} autoFocus onChange={e => setName(e.target.value)} /></div>
      <div className="field"><label>Tipo</label>
        <div className="chips" style={{ flexWrap: "wrap" }}>
          {ACC_TYPES.map((o, i) => (
            <button key={o.type} className={"chip" + (typeIx === i ? " on" : "")} onClick={() => setTypeIx(i)}>
              <Icon name={o.icon} size={15} sw={2.2} /> {o.type}
            </button>
          ))}
        </div></div>
      <div className="field"><label>Saldo actual</label>
        <input className="input money" placeholder="$0.00" inputMode="decimal" value={bal} onChange={e => setBal(e.target.value)} /></div>
      <button className="btn btn-primary btn-block" disabled={!valid} style={{ opacity: valid ? 1 : .5 }}
        onClick={() => onCreate({ name: name.trim(), type: t.type, icon: t.icon, hue: t.hue, balance: parseFloat(String(bal).replace(/[^0-9.-]/g, "")) || 0 })}>
        <Icon name="check" size={18} sw={2.4} /> Agregar al plan
      </button>
    </div>
  );
}

function StepCuentas({ accounts, accSel, toggleAcc, addAccount, dark }) {
  const list = accounts || ACCOUNTS;
  const [adding, setAdding] = useStateW(false);
  const total = list.reduce((s, a) => s + (accSel[a.id] ? a.balance : 0), 0);
  const count = list.filter(a => accSel[a.id]).length;
  return (
    <div className="wiz-pad">
      <div className="acc-total">
        <span className="lab">{count} {count === 1 ? "cuenta" : "cuentas"} en este plan</span>
        <span className="val money">{fmt(total)}</span>
      </div>
      {list.map(a => (
        <button key={a.id} className={"opt compact" + (accSel[a.id] ? " on" : "")} onClick={() => toggleAcc(a.id)}>
          <IconTile icon={a.icon} hue={a.hue} size={42} soft={!accSel[a.id]} dark={dark} />
          <span className="opt-mid">
            <span className="t1">{a.name}</span>
            <span className="t2 money">{a.type} · {fmt(a.balance)}</span>
          </span>
          <span className="opt-check"><Icon name="check" size={14} sw={3} /></span>
        </button>
      ))}
      {adding ? (
        <NewAccountInline dark={dark} onCancel={() => setAdding(false)}
          onCreate={(acc) => { addAccount(acc); setAdding(false); }} />
      ) : (
        <button className="opt-add" onClick={() => setAdding(true)}>
          <span className="ic"><Icon name="plus" size={20} sw={2.6} /></span>
          <span className="opt-mid">
            <span className="t1">Crear cuenta nueva</span>
            <span className="t2">Agrega una cuenta que aún no tengas registrada</span>
          </span>
        </button>
      )}
    </div>
  );
}

/* =================== STEP 3 · INGRESO =================== */
function StepIngreso({ income, setIncome, period, accTotal, accounts, accSel, incAcc, setIncAcc, dark }) {
  const selAccs = (accounts || []).filter(a => accSel[a.id]);
  const meta = BUDGET_PERIODS.find(x => x.id === period) || BUDGET_PERIODS[0];
  const press = (k) => {
    setIncome(prev => {
      if (k === "del") return Math.floor(prev / 10);
      if (k === "000") return Math.min(99999999, prev * 1000);
      return Math.min(99999999, prev * 10 + k);
    });
  };
  const keys = [1, 2, 3, 4, 5, 6, 7, 8, 9, "000", 0, "del"];
  return (
    <div className="wiz-pad" style={{ paddingTop: 8 }}>
      <div className="amount-display inc" style={{ paddingBottom: 8 }}>
        <div className="v money"><span className="cur">$</span>{income.toLocaleString("es-MX")}</div>
      </div>
      <div className="income-hint">
        <Icon name="bank" size={15} sw={2.1} />
        <span>Disponible en tus cuentas: <b className="money" style={{ color: "var(--text)" }}>{fmt0(accTotal)}</b></span>
      </div>
      <div className="quick-row">
        {[1000, 5000, 10000].map(q => (
          <button key={q} className="quick money" onClick={() => setIncome(v => Math.min(99999999, v + q))}>+{fmt0(q)}</button>
        ))}
        <button className="quick" onClick={() => setIncome(0)}>Limpiar</button>
      </div>
      <div className="keypad">
        {keys.map(k => (
          <button key={k} className="key" onClick={() => press(k)}>
            {k === "del" ? <Icon name="chev" size={22} sw={2.4} style={{ transform: "rotate(180deg)" }} /> : k}
          </button>
        ))}
      </div>
      <div className="rowflex gap8 fs13 t-muted fw7 center" style={{ justifyContent: "center", marginTop: 12 }}>
        <Icon name="cal" size={15} sw={2.1} />
        <span>Ingreso del periodo · {fmtRange(meta)}</span>
      </div>
      <div className="field" style={{ marginTop: 18 }}>
        <label>¿A qué cuenta llega este ingreso?</label>
        <div className="inc-accs">
          {selAccs.map(a => (
            <button key={a.id} className={"inc-acc" + (incAcc === a.id ? " on" : "")} onClick={() => setIncAcc(a.id)}
              role="radio" aria-checked={incAcc === a.id}>
              <IconTile icon={a.icon} hue={a.hue} size={34} soft={incAcc !== a.id} dark={dark} />
              <span className="nm">{a.name}</span>
              <span className="opt-check"><Icon name="check" size={13} sw={3} /></span>
            </button>
          ))}
        </div>
        <span className="fs12 t-muted fw7" style={{ padding: "0 2px" }}>Al terminar se registrará como ingreso en esta cuenta.</span>
      </div>
    </div>
  );
}

/* =================== STEP 4 · REPARTO =================== */
function StepReparto({ income, rows, setRowAmt, removeRow, addRow, mode, setMode, allocated, remaining, applyTemplate, dark, listState = "ready", listError, onRetry }) {
  const pctOf = (a) => income > 0 ? Math.round(a / income * 100) : 0;
  const segs = rows.filter(r => r.amt > 0);
  const usedCats = rows.map(r => r.cat);
  const available = Object.keys(CATS).filter(c => CATS[c].kind !== "income" && !usedCats.includes(c));

  return (
    <div className="wiz-pad">
      {/* summary */}
      <div className="card reparto-sum">
        <div className="card-h" style={{ marginBottom: 8 }}>
          <h3>Repartes tu ingreso</h3>
          <div className="seg" style={{ padding: 3 }}>
            <button className={mode === "amt" ? "on" : ""} onClick={() => setMode("amt")} style={{ padding: "6px 12px" }}>$</button>
            <button className={mode === "pct" ? "on" : ""} onClick={() => setMode("pct")} style={{ padding: "6px 12px" }}>%</button>
          </div>
        </div>
        <div className="big money">{fmt0(income)}</div>
        <div className="alloc-bar" style={{ margin: "13px 0 0" }}>
          {segs.map((r, i) => (
            <i key={i} title={r.cat} style={{ width: (r.amt / income * 100) + "%", background: catColor(r.cat, 0.62, 0.17) }} />
          ))}
        </div>
        <div className="reparto-meta">
          <div className="m"><div className="k">Asignado</div><div className="v money" style={{ color: "var(--primary)" }}>{fmt0(allocated)} · {pctOf(allocated)}%</div></div>
          <div className="m"><div className="k">Sin asignar</div><div className="v money" style={{ color: remaining > 0 ? "var(--text)" : "var(--income)" }}>{fmt0(remaining)}</div></div>
        </div>
      </div>

      {/* template / reset */}
      <div className="stack" style={{ gap: 2, padding: "0 2px" }}>
        <button className="btn btn-soft btn-block" style={{ padding: "11px 14px", fontSize: 13.5 }} onClick={() => applyTemplate("suggest")}>
          <Icon name="bolt" size={16} sw={2.3} /> Sugerir reparto
        </button>
        <button className="btn btn-text btn-block" style={{ fontSize: 13.5 }} onClick={() => applyTemplate("clear")}>
          Vaciar reparto
        </button>
      </div>

      {/* budget rows */}
      <div className="card" style={{ padding: 0, overflow: "hidden" }}>
        {rows.map(r => (
          <BudgetRow key={r.id} cat={r.cat} amt={r.amt} base={income} mode={mode} dark={dark}
            onChange={(v) => setRowAmt(r.id, v)} onRemove={() => removeRow(r.id)} />
        ))}
        {rows.length === 0 && (
          <div className="empty" style={{ padding: "30px 20px" }}>
            <div className="em-ic"><Icon name="chart" size={26} sw={2} /></div>
            <p>Agrega presupuestos recurrentes para repartir tu ingreso.</p>
          </div>
        )}
      </div>

      {/* recurrent budgets not loaded: loading, failed or none created */}
      {listState === "loading" && <p className="sub" style={{ padding: "0 4px" }}>Cargando presupuestos recurrentes…</p>}
      {listState === "error" && (
        <div className="stack" style={{ gap: 4 }}>
          <p className="sub" style={{ padding: "0 4px" }}>{listError || "No se pudieron cargar los presupuestos recurrentes."}</p>
          <button className="btn btn-block" onClick={onRetry}><Icon name="swap" size={17} sw={2.2} /> Reintentar</button>
        </div>
      )}
      {listState === "empty" && <p className="sub" style={{ padding: "0 4px" }}>Aún no tienes presupuestos recurrentes. Créalos desde el menú de ajustes.</p>}

      {/* add category */}
      {listState === "ready" && available.length > 0 && (
        <div className="stack" style={{ gap: 9 }}>
          <span className="eyebrow" style={{ padding: "4px 4px 0" }}>Agregar presupuesto recurrente</span>
          <div className="addcat">
            {available.map(c => (
              <button key={c} className="chip" onClick={() => addRow(c)}>
                <Icon name={catIcon(c)} size={15} sw={2.2} /> {c}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/* =================== HAPPY PIG (congrats) =================== */
function HappyOink({ size = 96 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" aria-hidden="true">
      {/* ears */}
      <path d="M30 30c-6-7-13-7-13-1 0 7 8 12 14 12z" fill="#fff" />
      <path d="M70 30c6-7 13-7 13-1 0 7-8 12-14 12z" fill="#fff" />
      {/* head */}
      <ellipse cx="50" cy="55" rx="32" ry="28" fill="#fff" />
      {/* cheeks */}
      <ellipse cx="31" cy="60" rx="6" ry="4.5" fill="oklch(0.82 0.1 12 / .7)" />
      <ellipse cx="69" cy="60" rx="6" ry="4.5" fill="oklch(0.82 0.1 12 / .7)" />
      {/* eyes (happy curves) */}
      <path d="M37 48c2-3 6-3 8 0" fill="none" stroke="oklch(0.32 0.04 295)" strokeWidth="3" strokeLinecap="round" />
      <path d="M55 48c2-3 6-3 8 0" fill="none" stroke="oklch(0.32 0.04 295)" strokeWidth="3" strokeLinecap="round" />
      {/* snout */}
      <ellipse cx="50" cy="63" rx="13" ry="9.5" fill="oklch(0.9 0.06 350)" />
      <ellipse cx="45.5" cy="63" rx="2.1" ry="3" fill="oklch(0.45 0.08 350)" />
      <ellipse cx="54.5" cy="63" rx="2.1" ry="3" fill="oklch(0.45 0.08 350)" />
    </svg>
  );
}

Object.assign(window, { PLAN_TEMPLATE, ACC_TYPES, NewAccountInline, StepPeriodo, StepCuentas, StepIngreso, StepReparto, HappyOink });
