import { useState } from 'react';
import { Activity, CircleCheck, Dumbbell, LockKeyhole } from 'lucide-react';
import { authRedirect } from './storage.js';
import { Brand, TrainingChart } from './ui.jsx';

const sample = [30, 32.5, 32.5, 35, 35, 37.5, 40].map((value, i) => ({
  id: i, value, date: new Date(2026, 9, 5 + i * 7, 12).toISOString(),
}));

function PreviewPanel() {
  return <section className="auth-preview" aria-label="Sample progress chart">
    <div className="preview-copy"><span className="preview-label"><Activity size={15} /> Workout journal</span><h2>Build on your last session.</h2><p>Log sets between lifts and see how your training changes over time.</p></div>
    <div className="preview-chart">
      <div className="chart-card-top"><div><span className="subtle">Sample exercise</span><h3>Machine chest press</h3></div><span className="preview-dumbbell"><Dumbbell size={21} /></span></div>
      <div className="preview-weight">40 <small>kg</small></div>
      <TrainingChart points={sample} unit="kg" label="Sample top weight rises from 30 to 40 kilograms over seven sessions" />
    </div>
  </section>;
}

const forms = {
  login: { heading: 'Sign in', button: 'Sign in' },
  signup: { heading: 'Create your account', button: 'Create account' },
  forgot: { heading: 'Reset your password', button: 'Send reset link' },
  recovery: { heading: 'Set a new password', button: 'Update password' },
};

export default function Auth({ backend, configError, loading, recovering, finishRecovery, onGuest }) {
  const [mode, setMode] = useState('login');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const view = recovering ? 'recovery' : mode;
  const { client, oauthProvider } = backend;
  const form = forms[view];

  function changeView(next) {
    setError('');
    setMessage('');
    setMode(next);
  }

  async function submit(event) {
    event.preventDefault();
    setError('');
    setMessage('');
    setBusy(true);
    const fields = new FormData(event.currentTarget);
    const email = String(fields.get('email') ?? '').trim();
    const password = String(fields.get('password') ?? '');
    try {
      let result;
      if (view === 'signup') result = await client.auth.signUp({ email, password, options: { emailRedirectTo: authRedirect() } });
      if (view === 'login') result = await client.auth.signInWithPassword({ email, password });
      if (view === 'forgot') result = await client.auth.resetPasswordForEmail(email, { redirectTo: authRedirect() });
      if (view === 'recovery') result = await client.auth.updateUser({ password });
      if (result.error) throw result.error;
      if (view === 'signup' && !result.data.session) setMessage('Check your inbox for an account confirmation link.');
      if (view === 'forgot') setMessage('If an account exists for that email, a reset link is on its way.');
      if (view === 'recovery') finishRecovery();
    } catch (failure) {
      setError(failure.message || 'That request could not be completed. Try again.');
    } finally {
      setBusy(false);
    }
  }

  async function socialSignIn() {
    setError('');
    setMessage('');
    setBusy(true);
    try {
      const result = await client.auth.signInWithOAuth({ provider: oauthProvider, options: { redirectTo: authRedirect() } });
      if (result.error) throw result.error;
    } catch (failure) {
      setError(failure.message || 'Could not open the sign-in page. Try again.');
      setBusy(false);
    }
  }

  return <main className="auth-page">
    <section className="auth-main">
      <header className="auth-header"><Brand /><a className="text-link muted" href="../">Aydin Akbarov</a></header>
      <div className="auth-content">
        <h1>{client ? form.heading : 'Your training log'}</h1>
        {loading ? <p role="status">Loading account options.</p> : client ? <>
          <p>{view === 'login' ? 'Pick up where you left off.' : view === 'signup' ? 'Save your workouts and access them from any device.' : view === 'forgot' ? 'Enter the email address you use for Training Log.' : 'Choose a new password for Training Log.'}</p>
          <form key={view} className="stack-form" onSubmit={submit}>
            {view !== 'recovery' && <label>Email<input name="email" type="email" autoComplete="email" required placeholder="you@example.com" /></label>}
            {view !== 'forgot' && <label>Password<input name="password" type="password" autoComplete={view === 'login' ? 'current-password' : 'new-password'} required minLength={view === 'login' ? undefined : 8} placeholder={view === 'login' ? 'Your password' : 'At least 8 characters'} /></label>}
            {view === 'login' && <button type="button" className="text-link auth-forgot" onClick={() => changeView('forgot')}>Forgot password?</button>}
            {error && <p className="feedback error" role="alert">{error}</p>}
            {message && <p className="feedback success" role="status"><CircleCheck size={18} />{message}</p>}
            <button className="button primary full" disabled={busy}>{busy ? 'Please wait.' : form.button}</button>
            {oauthProvider && ['login', 'signup'].includes(view) && <button type="button" className="button secondary full" onClick={socialSignIn} disabled={busy}>Continue with {oauthProvider === 'github' ? 'GitHub' : 'Google'}</button>}
          </form>
          {view === 'login' && <p className="auth-switch">New here? <button type="button" className="text-link" onClick={() => changeView('signup')}>Create an account</button></p>}
          {['signup', 'forgot'].includes(view) && <p className="auth-switch"><button type="button" className="text-link" onClick={() => changeView('login')}>Back to sign in</button></p>}
        </> : <>
          <p>Record your lifts, check your last sets, and see your progress by exercise.</p>
          {configError && <p className="feedback error" role="alert">{configError}</p>}
          <button className="button primary full" onClick={onGuest}>Open training log</button>
          <div className="guest-detail"><LockKeyhole size={15} /> Guest workouts are saved in this browser.</div>
        </>}
        {!loading && client && view === 'login' && <button className="text-link guest-link" onClick={onGuest}>Continue as guest</button>}
      </div>
    </section>
    <PreviewPanel />
  </main>;
}
