import { useRef, useState, type FormEvent } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/geist';
import { configured, request } from './api';
import './style.css';

function CorrectionForm() {
  const sending = useRef(false);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');
  const [field, setField] = useState('ctc_lpa');
  const [reason, setReason] = useState('wrong');
  const ctc = field === 'ctc_lpa';

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!configured || sending.current) return;
    const data = new FormData(event.currentTarget);
    const company = String(data.get('company')).trim();
    if (!company) {
      setError('Enter the company name shown on the portal.');
      return;
    }
    const value = data.get('amount');
    sending.current = true;
    setBusy(true);
    setError('');
    try {
      await request('/rest/v1/rpc/submit_placement_correction', undefined, {
        method: 'POST',
        body: JSON.stringify({
          p_company: company,
          p_field: field,
          p_reason: reason,
          p_value: value === '' ? null : Number(value),
        }),
      });
      setSent(true);
    } catch {
      setError('The report could not be submitted. Check your connection and try again.');
    } finally {
      sending.current = false;
      setBusy(false);
    }
  }

  return <>
    <header><div className="wrap bar"><a href="/">VJTI Placement Portal</a></div></header>
    <main className="wrap" data-enter>
      <h1>Report a correction<span>.</span></h1>
      <section className="panel correction-panel" aria-label="Pay correction">
        {sent ? <>
          <h2>Thanks for the report</h2>
          <p role="status">Reports that match a company in the portal go to the maintainers for review.</p>
          <button type="button" onClick={() => { setSent(false); setField('ctc_lpa'); setReason('wrong'); }}>Send another report</button>
        </> : <>
          <p className="notice" id="privacy">Enter company and pay details only. Leave out names, registration numbers, emails, and other personal details.</p>
          {!configured && <p className="error" role="alert">The correction form is currently unavailable.</p>}
          <form onSubmit={submit} aria-describedby="privacy">
            <fieldset disabled={busy || !configured}>
              <label>Company name<input name="company" required maxLength={160} placeholder="As shown on the portal" /></label>
              <div className="grid">
                <label>Report type<select aria-label="Report type" value={reason} onChange={event => setReason(event.target.value)}>
                  <option value="wrong">This figure is wrong</option>
                  <option value="missing">I have missing data</option>
                </select></label>
                <label>Pay field<select aria-label="Pay field" value={field} onChange={event => setField(event.target.value)}>
                  <option value="ctc_lpa">CTC</option>
                  <option value="stipend_pm">Monthly stipend</option>
                </select></label>
              </div>
              <label>{ctc ? 'Suggested CTC (lakh per year)' : 'Suggested stipend (rupees per month)'}
                <input key={field} name="amount" type="number" min="0" max={ctc ? '99999999.9999' : '999999999999.99'}
                  step={ctc ? '.0001' : '.01'} required={reason === 'missing'} />
                {reason === 'wrong' && <small>Optional if you only know the current figure is wrong.</small>}
              </label>
              <button className="primary">{busy ? 'Sending…' : 'Submit report'}</button>
            </fieldset>
          </form>
          {error && <p className="error" role="alert">{error}</p>}
        </>}
      </section>
    </main>
  </>;
}

createRoot(document.getElementById('root')!).render(<CorrectionForm />);
