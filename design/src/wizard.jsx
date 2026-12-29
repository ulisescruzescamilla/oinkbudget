/* wizard.jsx — "Crear plan" shell: state, navigation, congrats, mount */
const { useState: useStateWz, useEffect: useEffectWz } = React;

const WZ_TWEAKS = /*EDITMODE-BEGIN*/{
  "direction": "aurora",
  "theme": "light",
  "font": "Plus Jakarta Sans",
  "density": "normal"
}/*EDITMODE-END*/;

const WZ_STEPS = [
  { key: "periodo",  title: "¿Para qué periodo es tu plan?", sub: "Elige un periodo existente o crea uno nuevo." },
  { key: "ingreso",  title: "¿Cuánto ingresa?",       sub: "Captura el ingreso que vas a repartir." },
  { key: "reparto",  title: "Reparte tu ingreso",     sub: "Asigna un monto o porcentaje a cada presupuesto recurrente." },
];
const LS_KEY = "oink_wizard_v2";
const ALL_ACCS = () => Object.fromEntries(ACCOUNTS.map(a => [a.id, true]));

function loadState() {
  try {
    const s = JSON.parse(localStorage.getItem(LS_KEY));
    if (s && typeof s === "object") return s;
  } catch (e) {}
  return null;
}

const defaultPeriodId = () => (BUDGET_PERIODS.find(p => p.is_active) || BUDGET_PERIODS[0]).id;

function Wizard({ dark }) {
  const saved = loadState();
  usePeriodsVersion();
  const [periodForm, setPeriodForm] = useStateWz(null);
  const [step, setStep]     = useStateWz(saved?.step ?? 0);
  const [period, setPeriod] = useStateWz(() => BUDGET_PERIODS.some(p => p.id === saved?.period) ? saved.period : defaultPeriodId());
  const [accSel, setAccSel] = useStateWz(saved?.accSel ?? ALL_ACCS());
  const [income, setIncome] = useStateWz(saved?.income ?? 0);
  const [incAcc, setIncAcc] = useStateWz(saved?.incAcc ?? null);
  const [mode, setMode]     = useStateWz(saved?.mode ?? "amt");
  const [rows, setRows]     = useStateWz(saved?.rows ?? []);
  const [newAccs, setNewAccs] = useStateWz(saved?.newAccs ?? []);

  const accounts = [...ACCOUNTS, ...newAccs];

  /* persist */
  useEffectWz(() => {
    try { localStorage.setItem(LS_KEY, JSON.stringify({ step, period, accSel, income, incAcc, mode, rows, newAccs })); } catch (e) {}
  }, [step, period, accSel, income, incAcc, mode, rows, newAccs]);

  const addAccount = (acc) => {
    const id = "n" + Date.now();
    setNewAccs(l => [...l, { ...acc, id, hidden: false }]);
    setAccSel(s => ({ ...s, [id]: true }));
  };

  const accTotal = accounts.reduce((s, a) => s + (accSel[a.id] ? a.balance : 0), 0);
  const accCount = accounts.filter(a => accSel[a.id]).length;
  const allocated = rows.reduce((s, r) => s + r.amt, 0);
  const remaining = Math.max(0, income - allocated);

  const toggleAcc = (id) => setAccSel(s => ({ ...s, [id]: !s[id] }));
  /* keep the income account valid: must be one of the selected accounts */
  useEffectWz(() => {
    const sel = accounts.filter(a => accSel[a.id]);
    if (!sel.some(a => a.id === incAcc)) setIncAcc(sel[0] ? sel[0].id : null);
  }, [accSel, newAccs]);
  const incAccObj = accounts.find(a => a.id === incAcc);
  const finish = () => {
    if (incAccObj && income > 0) {
      const tx = { id: "tw" + Date.now(), desc: "Ingreso del plan", cat: "Ingreso", tcat: txCatsByKind("income")[0].id, acct: incAccObj.name, amt: income, day: "Hoy", time: "Ahora" };
      try { localStorage.setItem("oink.wizard.income-tx", JSON.stringify(tx)); } catch (e) {}
    }
    setStep(3);
  };

  /* reparto ops */
  const setRowAmt = (id, val) => setRows(rs => {
    const others = rs.filter(r => r.id !== id).reduce((s, r) => s + r.amt, 0);
    const maxForRow = Math.max(0, income - others);
    const clamped = Math.max(0, Math.min(val, maxForRow));
    return rs.map(r => r.id === id ? { ...r, amt: clamped } : r);
  });
  const removeRow = (id) => setRows(rs => rs.filter(r => r.id !== id));
  const addRow = (cat) => setRows(rs => [...rs, { id: "pb" + Date.now(), cat, amt: 0 }]);
  const applyTemplate = (kind) => {
    if (kind === "clear") { setRows(rs => rs.map(r => ({ ...r, amt: 0 }))); return; }
    setRows(PLAN_TEMPLATE.map((p, i) => ({ id: "pb" + i, cat: p.cat, amt: Math.round(p.w / 100 * income) })));
  };

  /* seed reparto with the suggested split the first time we arrive */
  useEffectWz(() => {
    if (step === 2 && rows.length === 0 && income > 0) {
      setRows(PLAN_TEMPLATE.map((p, i) => ({ id: "pb" + i, cat: p.cat, amt: Math.round(p.w / 100 * income) })));
    }
  }, [step]);

  const restart = () => {
    setStep(0); setPeriod(defaultPeriodId()); setAccSel(ALL_ACCS());
    setIncome(0); setIncAcc(null); setMode("amt"); setRows([]); setNewAccs([]);
  };

  /* gating */
  const canNext = step === 0 ? true
    : step === 1 ? income > 0 && !!incAcc
    : true;

  const meta = WZ_STEPS[step];
  const isDone = step === 3;

  /* ---------- congrats ---------- */
  if (isDone) {
    const pctSave = income > 0 ? Math.round((rows.find(r => r.cat === "Ahorro")?.amt || 0) / income * 100) : 0;
    const confettiCols = ["oklch(0.62 0.21 293)", "oklch(0.72 0.18 330)", "oklch(0.72 0.17 32)", "oklch(0.62 0.14 158)", "oklch(0.78 0.14 90)"];
    return (
      <React.Fragment>
        <div className="congrats">
          <div className="confetti">
            {Array.from({ length: 16 }).map((_, i) => {
              const left = (i * 6.4 + (i % 3) * 5) % 100;
              return <i key={i} style={{
                left: left + "%",
                background: confettiCols[i % confettiCols.length],
                animationDuration: (1.6 + (i % 4) * 0.35) + "s",
                animationDelay: ((i % 6) * 0.18) + "s",
                borderRadius: i % 2 ? "2px" : "50%",
              }} />;
            })}
          </div>
          <div className="badge">
            <div className="ring" />
            <div style={{ position: "relative", zIndex: 1 }}><HappyOink size={104} /></div>
            <div className="check"><Icon name="check" size={22} sw={3} /></div>
          </div>
          <h1>¡Tu plan está listo! 🎉</h1>
          <p className="sub">Repartiste <b className="money" style={{ color: "var(--text)" }}>{fmt0(allocated)}</b> en {rows.filter(r => r.amt > 0).length} presupuestos recurrentes. Empecemos a cuidar tu dinero.</p>

          <div className="plan-recap">
            <div className="recap-cell"><div className="k">Periodo</div><div className="v"><Icon name="cal" size={17} sw={2.2} style={{ color: "var(--primary)" }} /> <span className="money">{fmtRange(BUDGET_PERIODS.find(p => p.id === period) || BUDGET_PERIODS[0])}</span></div></div>
            <div className="recap-cell"><div className="k">Ingreso{incAccObj ? " · " + incAccObj.name : ""}</div><div className="v money">{fmt0(income)}</div></div>
            <div className="recap-cell"><div className="k">Presupuestos</div><div className="v">{rows.filter(r => r.amt > 0).length}</div></div>
            <div className="recap-cell"><div className="k">Ahorro</div><div className="v money" style={{ color: "var(--income)" }}>{pctSave + "%"}</div></div>
          </div>
        </div>
        <div className="wiz-dock">
          <div className="wiz-cta">
            <button className="btn btn-primary btn-block btn-lg" onClick={restart}>
              <Icon name="home" size={20} sw={2.3} /> Ver mi resumen
            </button>
          </div>
        </div>
      </React.Fragment>
    );
  }

  /* ---------- working steps ---------- */
  const ctaLabel = step === 2
    ? (remaining > 0 ? `Crear plan · queda ${fmt0(remaining)}` : "Crear mi plan")
    : "Continuar";

  return (
    <React.Fragment>
      <div className="wiz-head">
        <div className="wiz-top">
          <button className="iconbtn" style={{ visibility: step > 0 ? "visible" : "hidden" }}
            onClick={() => setStep(s => Math.max(0, s - 1))} aria-label="atrás">
            <Icon name="chev" size={20} style={{ transform: "rotate(180deg)" }} />
          </button>
          <span className="step-of">Paso {step + 1} de {WZ_STEPS.length}</span>
          <button className="iconbtn" onClick={restart} aria-label="cerrar"><Icon name="close" size={19} /></button>
        </div>
        <div className="wiz-steps">
          {WZ_STEPS.map((_, i) => <i key={i} className={i < step ? "done" : i === step ? "cur" : ""} />)}
        </div>
        <div className="wiz-title">
          <h2>{meta.title}</h2>
          <p>{meta.sub}</p>
        </div>
      </div>

      <div className="wiz-body" key={step}>
        <div className="screen-anim">
          {step === 0 && <StepPeriodo period={period} setPeriod={setPeriod} onNew={() => setPeriodForm({ key: Date.now() })} />}
          {step === 1 && <StepIngreso income={income} setIncome={setIncome} period={period} accTotal={accTotal} accounts={accounts} accSel={accSel} incAcc={incAcc} setIncAcc={setIncAcc} dark={dark} />}
          {step === 2 && <StepReparto income={income} rows={rows} setRowAmt={setRowAmt} removeRow={removeRow}
            addRow={addRow} mode={mode} setMode={setMode} allocated={allocated} remaining={remaining}
            applyTemplate={applyTemplate} dark={dark} />}
        </div>
      </div>

      <div className="wiz-dock">
        <div className="wiz-cta">
          <button className="btn btn-primary btn-block btn-lg" disabled={!canNext}
            style={{ opacity: canNext ? 1 : .5 }}
            onClick={() => step === 2 ? finish() : setStep(s => Math.min(3, s + 1))}>
            {ctaLabel}
            {step < 2 && <Icon name="arrowright" size={20} sw={2.4} />}
            {step === 2 && <Icon name="check" size={20} sw={2.6} />}
          </button>
        </div>
      </div>

      <Sheet open={!!periodForm} onClose={() => setPeriodForm(null)} title="Nuevo periodo">
        {periodForm && <PeriodForm key={periodForm.key} onClose={() => setPeriodForm(null)} onSaved={setPeriod} />}
      </Sheet>
    </React.Fragment>
  );
}

/* ---------- host: phone shell + presentation chrome + tweaks ---------- */
function WizardApp() {
  const [t, setTweak] = useTweaks(WZ_TWEAKS);
  const dark = t.theme === "dark";
  useEffectWz(() => { document.body.classList.toggle("is-dark", dark); }, [dark]);
  const fontStack = `"${t.font}", ui-sans-serif, system-ui, sans-serif`;

  return (
    <div className="stage">
      <div className="chrome">
        <div className="brandline">
          <span className="brandmark" style={{ width: 32, height: 32, borderRadius: 10 }}><OinkMark size={20} /></span>
          <b>OinkBudget</b>
        </div>
        <span className="hint">Flujo · Crear un plan de presupuesto</span>
      </div>

      <div className="app" data-theme={t.theme} data-dir={t.direction} data-density={t.density} style={{ "--font": fontStack }}>
        <div className="phone" style={{ fontFamily: fontStack }}>
          <div className="statusbar">
            <span>9:41</span>
            <div className="sig">
              <Icon name="trend" size={15} sw={2.4} />
              <span style={{ fontSize: 12, fontWeight: 800 }}>OinkBudget</span>
            </div>
            <div className="dots"><i /><i /><i style={{ width: 16, borderRadius: 3 }} /></div>
          </div>
          <Wizard dark={dark} />
        </div>
      </div>

      <TweaksPanel>
        <TweakSection label="Dirección de marca" />
        <TweakRadio label="Estilo" value={t.direction}
          options={[{label:"Aurora",value:"aurora"},{label:"Confeti",value:"confeti"},{label:"Lingote",value:"lingote"}]}
          onChange={(v) => setTweak("direction", v)} />
        <TweakSection label="Apariencia" />
        <TweakRadio label="Tema" value={t.theme}
          options={[{label:"Claro",value:"light"},{label:"Oscuro",value:"dark"}]}
          onChange={(v) => setTweak("theme", v)} />
        <TweakRadio label="Densidad" value={t.density}
          options={[{label:"Cómoda",value:"comfy"},{label:"Normal",value:"normal"},{label:"Compacta",value:"compact"}]}
          onChange={(v) => setTweak("density", v)} />
        <TweakSection label="Tipografía" />
        <TweakSelect label="Fuente" value={t.font}
          options={["Plus Jakarta Sans","Sora","Nunito"]}
          onChange={(v) => setTweak("font", v)} />
      </TweaksPanel>
    </div>
  );
}

ReactDOM.createRoot(document.getElementById("root")).render(<WizardApp />);
