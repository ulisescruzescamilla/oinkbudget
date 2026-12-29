/* auth.jsx — splash + login. Mock auth: any valid email and a 6+ character password. */

function AuthStatusBar() {
  return (
    <div className="statusbar auth-status">
      <span>9:41</span>
      <div className="dots" aria-hidden="true"><i /><i /><i style={{ width: 16, borderRadius: 3 }} /></div>
    </div>
  );
}

function Splash({ onDone }) {
  React.useEffect(() => {
    const id = setTimeout(onDone, 2200);
    return () => clearTimeout(id);
  }, []);
  return (
    <div className="splash" role="status" aria-label="Cargando OinkBudget">
      <AuthStatusBar />
      <div className="splash-mid">
        <div className="splash-logo"><OinkMark size={84} /></div>
        <h1>OinkBudget</h1>
        <p>Tu dinero, bajo control</p>
      </div>
      <div className="splash-load" aria-hidden="true"><i /></div>
    </div>
  );
}

function Login({ onLogin }) {
  const [email, setEmail] = React.useState("");
  const [pass, setPass] = React.useState("");
  const [show, setShow] = React.useState(false);
  const [errors, setErrors] = React.useState({});
  const [busy, setBusy] = React.useState(false);
  const [keep, setKeep] = React.useState(true);
  const timer = React.useRef(null);
  React.useEffect(() => () => clearTimeout(timer.current), []);

  const emailOk = /^\S+@\S+\.\S+$/.test(email.trim());

  const submit = (e) => {
    e.preventDefault();
    if (busy) return;
    const next = {};
    if (!emailOk) next.email = "Escribe un correo válido";
    if (pass.length < 6) next.pass = "Mínimo 6 caracteres";
    setErrors(next);
    if (next.email || next.pass) return;
    setBusy(true);
    timer.current = setTimeout(() => onLogin(keep), 700);
  };

  const forgot = () => {
    if (!emailOk) { setErrors({ email: "Escribe tu correo para enviarte el enlace" }); return; }
    setErrors({});
    notifySuccess({ title: "Revisa tu correo", sub: email.trim() });
  };

  return (
    <div className="login screen-anim">
      <div className="login-hero">
        <AuthStatusBar />
        <div className="login-brand">
          <span className="login-logo"><OinkMark size={38} /></span>
          <h1>Bienvenido de vuelta</h1>
          <p>Entra para ver tu resumen</p>
        </div>
      </div>

      <form className="card login-card stack" onSubmit={submit} noValidate>
        <div className="field">
          <label htmlFor="login-email">Correo</label>
          <input id="login-email" className="input" type="email" autoComplete="email" placeholder="tu@correo.com"
            value={email} aria-invalid={!!errors.email} aria-describedby={errors.email ? "login-email-err" : undefined}
            onChange={(e) => setEmail(e.target.value)} />
          {errors.email && <span id="login-email-err" className="field-err" role="alert">{errors.email}</span>}
        </div>
        <div className="field">
          <label htmlFor="login-pass">Contraseña</label>
          <div className="pass-wrap">
            <input id="login-pass" className="input" type={show ? "text" : "password"} autoComplete="current-password" placeholder="••••••••"
              value={pass} aria-invalid={!!errors.pass} aria-describedby={errors.pass ? "login-pass-err" : undefined}
              onChange={(e) => setPass(e.target.value)} />
            <button type="button" className="pass-eye" onClick={() => setShow(v => !v)}
              aria-label={show ? "Ocultar contraseña" : "Mostrar contraseña"}>
              <Icon name={show ? "eyeoff" : "eye"} size={19} />
            </button>
          </div>
          {errors.pass && <span id="login-pass-err" className="field-err" role="alert">{errors.pass}</span>}
        </div>
        <label className="keep-row" htmlFor="login-keep">
          <input id="login-keep" type="checkbox" checked={keep} onChange={(e) => setKeep(e.target.checked)} />
          <span>Mantener sesión iniciada</span>
        </label>
        <button type="button" className="login-link" onClick={forgot}>¿Olvidaste tu contraseña?</button>
        <button type="submit" className="btn btn-primary btn-block btn-lg" disabled={busy} aria-busy={busy}>
          {busy ? <><span className="spinner" aria-hidden="true" /> Entrando…</> : "Iniciar sesión"}
        </button>
      </form>
    </div>
  );
}

Object.assign(window, { Splash, Login });
