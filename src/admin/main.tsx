import { useEffect, useRef, useState, type FormEvent } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/geist';
import { configured, rest, signIn, type Session } from './api';
import { demoIntake, intakeEnabled, noticeHash, scrubField } from './intake';
import './style.css';

const branches = ['CS', 'IT', 'EXTC', 'Electronics', 'Electrical', 'Mechanical', 'Production', 'Civil', 'Textile'];
type Company = { id: string; name: string };
type Drive = { id: string; season: string; type: string; role: string | null; ctc_lpa: number | null; stipend_pm: number | null };
type Notice = { id: string; scrubbed_text: string; parsed: Record<string, unknown>; status: string };
const json = (value: unknown) => JSON.stringify(value);
const message = (error: unknown) => error instanceof Error ? error.message : 'Something went wrong.';
const number = (form: FormData, key: string) => form.get(key) === '' ? null : Number(form.get(key));
const decimal = (value: unknown) => typeof value === 'number' ? value : '—';

function useAction() {
  const lock = useRef(false);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ text: string; error: boolean }>();
  async function run(action: () => Promise<string>) {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setFeedback(undefined);
    try {
      setFeedback({ text: await action(), error: false });
    } catch (error) {
      setFeedback({ text: message(error), error: true });
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  return { busy, run, feedback };
}

function Feedback({ value }: { value?: {text: string; error: boolean} }) {
  return value && <p className={value.error ? 'error' : 'success'} role={value.error ? 'alert' : 'status'}>{value.text}</p>;
}

function App() {
  const [session, setSession] = useState<Session>();
  const login = useAction();
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    void login.run(async () => {
      const next = await signIn(String(form.get('email')).trim(), String(form.get('password')));
      if (next.user.app_metadata?.placement_maintainer !== true) throw new Error('This account does not have maintainer access.');
      setSession(next);
      return 'Signed in.';
    });
  }
  return <>
    <header><div className="wrap bar">
      <a href="/">VJTI Placement Portal</a>
      {session && <button type="button" onClick={() => setSession(undefined)}>Sign out</button>}
    </div></header>
    <main className="wrap" data-enter>
      <h1>Maintainer desk<span>.</span></h1>
      {session ? <Desk token={session.access_token} /> : <section className="panel signin">
        <h2>Sign in</h2>
        {!configured && <p role="alert" className="error">Set the Supabase URL and publishable key in .env.local, then restart Vite.</p>}
        <form onSubmit={submit}>
          <fieldset disabled={!configured || login.busy}>
            <label>Email<input name="email" type="email" autoComplete="username" required /></label>
            <label>Password<input name="password" type="password" autoComplete="current-password" required /></label>
            <button className="primary">{login.busy ? 'Signing in…' : 'Sign in'}</button>
          </fieldset>
        </form>
        <Feedback value={login.feedback?.error ? login.feedback : undefined} />
      </section>}
    </main>
  </>;
}

function Desk({ token }: { token: string }) {
  const [view, setView] = useState('queue');
  return <>
    <nav aria-label="Maintainer sections">
      {[['queue', 'Review queue'], ['new', 'New notice'], ['pay', 'Edit pay']].map(([id, label]) =>
        <button key={id} type="button" aria-pressed={view === id} onClick={() => setView(id)}>{label}</button>)}
    </nav>
    {view === 'queue' && <Queue token={token} />}
    {view === 'new' && <NewNotice token={token} openQueue={() => setView('queue')} />}
    {view === 'pay' && <PayEditor token={token} />}
  </>;
}

function NewNotice({ token, openQueue }: { token: string; openQueue: () => void }) {
  const action = useAction();
  const [saved, setSaved] = useState(false);
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    void action.run(async () => {
      if (!intakeEnabled || (demoIntake && form.get('fictional') !== 'on')) throw new Error('Use fictional data while the shared scrubber is unavailable.');
      const clean = (key: string) => scrubField(String(form.get(key)));
      const text = clean('notice');
      const company = clean('company');
      const season = clean('season');
      if (!text || !company || !season) throw new Error('Notice, company and season are required after scrubbing.');
      const date = String(form.get('deadline'));
      const parsed = {
        kind: 'placement_drive', company, season, type: form.get('type'),
        role: clean('role') || null, location: clean('location') || null,
        ctc_lpa: number(form, 'ctc_lpa'), base_lpa: number(form, 'base_lpa'),
        stipend_pm: number(form, 'stipend_pm'), cgpa_cutoff: number(form, 'cgpa_cutoff'),
        max_backlogs: number(form, 'max_backlogs'), deadline: date ? date + ':00+05:30' : null,
        source: form.get('source'), branches: form.getAll('branch'),
      };
      await rest(token, 'pending_notices', '', {
        method: 'POST', body: json({ scrubbed_text: text, content_hash: await noticeHash(text), parsed }),
      });
      setSaved(true);
      return 'Notice saved. Review it before approving.';
    });
  }

  return <section className="panel">
    <h2>New notice</h2>
    {!intakeEnabled && <p className="notice">Intake is paused until the shared notice scrubber is available.</p>}
    {demoIntake && <p className="notice">Fictional notices only. The shared scrubber is unavailable, so this development build sends the text as entered.</p>}
    {intakeEnabled && <form onSubmit={submit}>
      <fieldset disabled={action.busy || saved}>
        <label>Notice text<textarea name="notice" rows={6} maxLength={20000} required /></label>
        <div className="grid">
          <label>Company<input name="company" required maxLength={160} /></label>
          <label>Season<input name="season" required placeholder="2026-27" pattern="[0-9]{4}-[0-9]{2}" /></label>
          <label>Drive type<select name="type"><option value="fte">Full-time</option><option value="internship">Internship</option><option value="ppo">Pre-placement offer</option></select></label>
          <label>Source<select name="source"><option>Superset</option><option>Email</option><option>Offers sheet</option></select></label>
          <label>Role<input name="role" maxLength={160} /></label>
          <label>Location<input name="location" maxLength={160} /></label>
          <PayFields />
          <label>Base pay (LPA)<input name="base_lpa" type="number" min="0" max="99999999.9999" step=".0001" /></label>
          <label>CGPA cutoff<input name="cgpa_cutoff" type="number" min="0" max="10" step=".01" /></label>
          <label>Maximum backlogs<input name="max_backlogs" type="number" min="0" max="2147483647" /></label>
          <label>Deadline (India time)<input name="deadline" type="datetime-local" /></label>
        </div>
        <fieldset className="branch-set">
          <legend>Eligible branches</legend>
          <div className="branches">{branches.map(branch => <label key={branch}><input type="checkbox" name="branch" value={branch} /> {branch}</label>)}</div>
        </fieldset>
        {demoIntake && <label className="check"><input name="fictional" type="checkbox" required /> I am submitting fictional data.</label>}
        <button className="primary">{action.busy ? 'Saving…' : 'Save for review'}</button>
      </fieldset>
    </form>}
    <Feedback value={action.feedback} />
    {saved && <button type="button" onClick={openQueue}>Open review queue</button>}
  </section>;
}

const noticeLabels: Record<string, string> = {
  company: 'Company', season: 'Season', type: 'Drive type', role: 'Role', location: 'Location',
  ctc_lpa: 'CTC (LPA)', base_lpa: 'Base pay (LPA)', stipend_pm: 'Stipend (₹/month)',
  cgpa_cutoff: 'CGPA cutoff', max_backlogs: 'Maximum backlogs', deadline: 'Deadline',
  source: 'Source', branches: 'Eligible branches',
};

function Queue({ token }: { token: string }) {
  const [notices, setNotices] = useState<Notice[]>([]);
  const [loadError, setLoadError] = useState('');
  const [loading, setLoading] = useState(true);
  const [revision, setRevision] = useState(0);
  const action = useAction();
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setLoadError('');
    rest<Notice[]>(token, 'pending_notices', 'select=id,scrubbed_text,parsed,status&status=eq.pending&order=created_at.asc,id.asc&limit=50', { signal: controller.signal })
      .then(rows => { if (!controller.signal.aborted) setNotices(rows); })
      .catch(error => { if (!controller.signal.aborted) setLoadError(message(error)); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [token, revision]);

  function review(notice: Notice, approve: boolean) {
    const correction = notice.parsed.kind === 'placement_correction';
    const prompt = correction
      ? (approve ? 'Mark this report resolved?' : 'Dismiss this report?')
      : (approve ? 'Approve this notice and create a drive?' : 'Reject this notice?');
    if (!window.confirm(prompt)) return;
    void action.run(async () => {
      if (correction) {
        const query = 'id=eq.' + notice.id + '&status=eq.pending&parsed->>kind=eq.placement_correction&select=id';
        const rows = await rest<{ id: string }[]>(token, 'pending_notices', query, {
          method: 'PATCH', headers: { Prefer: 'return=representation' },
          body: json({ status: approve ? 'approved' : 'rejected' }),
        });
        if (rows.length !== 1) throw new Error('This report is unavailable or has already been reviewed.');
      } else {
        await rest(token, 'rpc/review_placement_notice', '', {
          method: 'POST', body: json({ p_notice_id: notice.id, p_approve: approve }),
        });
      }
      setNotices(rows => rows.filter(row => row.id !== notice.id));
      setRevision(value => value + 1);
      if (correction) return approve ? 'Report marked resolved.' : 'Report dismissed.';
      return approve ? 'Notice approved. Drive created.' : 'Notice rejected.';
    });
  }
  return <section className="panel">
    <div className="section-top"><h2>Review queue</h2><button type="button" disabled={loading || action.busy} onClick={() => setRevision(value => value + 1)}>Refresh</button></div>
    <Feedback value={action.feedback} />
    {loadError ? <p role="alert" className="error">{loadError}</p> : loading ? <p role="status">Loading notices…</p> : notices.length === 0 && <p>No pending notices.</p>}
    {!loadError && !loading && notices.map(notice => {
      const ready = notice.parsed.kind === 'placement_drive';
      if (notice.parsed.kind === 'placement_correction') {
        const isCtc = notice.parsed.field === 'ctc_lpa';
        return <details key={notice.id}>
          <summary>{String(notice.parsed.company)} · {isCtc ? 'CTC' : 'Stipend'} report</summary>
          <dl className="grid">
            <div><dt>Report type</dt><dd>{notice.parsed.reason === 'missing' ? 'Missing figure' : 'Incorrect figure'}</dd></div>
            <div><dt>{isCtc ? 'Suggested CTC (LPA)' : 'Suggested stipend (₹/month)'}</dt><dd>{decimal(notice.parsed.suggested_value)}</dd></div>
          </dl>
          <p>Verify the figure against a placement notice. Use Edit pay to apply any confirmed change.</p>
          <div className="actions">
            <button className="primary" disabled={action.busy} onClick={() => review(notice, true)}>Mark resolved</button>
            <button disabled={action.busy} onClick={() => review(notice, false)}>Dismiss report</button>
          </div>
        </details>;
      }
      return <details key={notice.id}>
        <summary>{ready ? String(notice.parsed.company) : 'Unstructured notice'}{ready && notice.parsed.role ? ' · ' + String(notice.parsed.role) : ''}</summary>
        <pre>{notice.scrubbed_text}</pre>
        {ready ? <dl className="grid">{Object.entries(noticeLabels).map(([key, label]) =>
          <div key={key}><dt>{label}</dt><dd>{Array.isArray(notice.parsed[key]) ? (notice.parsed[key] as unknown[]).join(', ') || '—' : String(notice.parsed[key] ?? '—')}</dd></div>
        )}</dl> : <p>Drive details are required for approval. Submit a structured notice to create a drive.</p>}
        <div className="actions">
          <button className="primary" disabled={!ready || action.busy} onClick={() => review(notice, true)}>Approve and create drive</button>
          <button disabled={action.busy} onClick={() => review(notice, false)}>Reject notice</button>
        </div>
      </details>;
    })}
  </section>;
}

function PayFields({ drive }: { drive?: Drive }) {
  return <>
    <label>CTC (LPA)<input name="ctc_lpa" type="number" min="0" max="99999999.9999" step=".0001" defaultValue={drive?.ctc_lpa ?? ''} /></label>
    <label>Stipend (₹/month)<input name="stipend_pm" type="number" min="0" max="999999999999.99" step=".01" defaultValue={drive?.stipend_pm ?? ''} /></label>
  </>;
}

function PayEditor({ token }: { token: string }) {
  const [companies, setCompanies] = useState<Company[]>([]);
  const [company, setCompany] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      const rows: Company[] = [];
      for (let offset = 0; ; offset += 500) {
        const page = await rest<Company[]>(token, 'companies', 'select=id,name&order=name.asc,id.asc&limit=500&offset=' + offset, { signal: controller.signal });
        rows.push(...page);
        if (page.length < 500) break;
      }
      if (!controller.signal.aborted) setCompanies(rows);
    }
    load().catch(reason => { if (!controller.signal.aborted) setError(message(reason)); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [token]);

  return <section className="panel">
    <h2>Edit pay</h2>
    {error && <p role="alert" className="error">{error}</p>}
    {loading && <p role="status">Loading companies…</p>}
    {!loading && !error && <label>Company<select aria-label="Company" value={company} onChange={event => setCompany(event.target.value)}>
      <option value="">Select a company</option>
      {companies.map(row => <option value={row.id} key={row.id}>{row.name}</option>)}
    </select></label>}
    {company && <CompanyDrives key={company} token={token} company={company} />}
  </section>;
}

function CompanyDrives({ token, company }: { token: string; company: string }) {
  const [drives, setDrives] = useState<Drive[]>();
  const [id, setId] = useState('');
  const [error, setError] = useState('');
  useEffect(() => {
    const controller = new AbortController();
    rest<Drive[]>(token, 'drives', 'select=id,season,type,role,ctc_lpa,stipend_pm&order=season.desc,type.asc,role.asc,id.asc&company_id=eq.' + encodeURIComponent(company), { signal: controller.signal })
      .then(rows => { if (!controller.signal.aborted) setDrives(rows); })
      .catch(reason => { if (!controller.signal.aborted) setError(message(reason)); });
    return () => controller.abort();
  }, [token, company]);
  if (error) return <p role="alert" className="error">{error}</p>;
  if (!drives) return <p role="status">Loading drives…</p>;
  if (!drives.length) return <p>No drives for this company.</p>;
  const drive = drives.find(row => row.id === id);
  return <>
    <label>Drive<select aria-label="Drive" value={id} onChange={event => setId(event.target.value)}>
      <option value="">Select a drive</option>
      {drives.map(row => <option key={row.id} value={row.id}>{row.season} · {row.type} · {row.role ?? 'Role unspecified'} · CTC {decimal(row.ctc_lpa)} · stipend {decimal(row.stipend_pm)}</option>)}
    </select></label>
    {drive && <PayForm key={drive.id} drive={drive} token={token} onSaved={updated => setDrives(rows => rows?.map(row => row.id === updated.id ? updated : row))} />}
  </>;
}

function PayForm({ drive, token, onSaved }: { drive: Drive; token: string; onSaved: (drive: Drive) => void }) {
  const action = useAction();
  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    void action.run(async () => {
      // Match the pay values originally loaded so concurrent edits are not overwritten.
      const matches = (column: string, value: number | null) => '&' + column + (value === null ? '=is.null' : '=eq.' + value);
      const rows = await rest<Drive[]>(token, 'drives', 'id=eq.' + drive.id + matches('ctc_lpa', drive.ctc_lpa) + matches('stipend_pm', drive.stipend_pm), {
        method: 'PATCH', headers: { Prefer: 'return=representation' },
        body: json({ ctc_lpa: number(form, 'ctc_lpa'), stipend_pm: number(form, 'stipend_pm') }),
      });
      if (rows.length !== 1) throw new Error('The drive changed or is unavailable. Reopen Edit pay to load the latest values.');
      onSaved(rows[0]);
      return 'Pay updated.';
    });
  }
  return <form onSubmit={save}>
    <p>Leave either field blank if the amount is unknown.</p>
    <fieldset disabled={action.busy}>
      <div className="grid"><PayFields drive={drive} /></div>
      <button className="primary">{action.busy ? 'Saving…' : 'Save pay'}</button>
    </fieldset>
    <Feedback value={action.feedback} />
  </form>;
}

createRoot(document.getElementById('root')!).render(<App />);
