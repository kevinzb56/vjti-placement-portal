import { demoDate, drives } from '../data.js';
import { isOpen, pay, fullDateLabel } from '../lib/drives.js';

type Drive = typeof drives[number];
type Props = { upcoming: Drive[]; total: number; season: string; onSeason: (season: string) => void; onSelect: (drive: Drive) => void; onSearch: () => void };

const ist = (date: Date, options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', ...options }).format(date);
const day = (date: Date) => Date.parse(new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(date));

function countdown(deadline: string) {
  const days = Math.round((day(new Date(deadline)) - day(demoDate)) / 86_400_000);
  return days <= 0 ? 'Today' : days === 1 ? 'Tomorrow' : `In ${days} days`;
}

/** What closes next. Sits inside the device frame, so it keeps the hero's scroll tilt. */
export default function PlacementDashboard({ upcoming, total, season, onSeason, onSelect, onSearch }: Props) {
  return (
    <div className="p-next">
      <div className="p-next-head">
        <h2>Closing next</h2>
        <label>
          <span className="p-sr-only">Season</span>
          <select value={season} onChange={(e) => onSeason(e.target.value)}>
            <option value="2027">2026–27</option>
            <option value="2026">2025–26</option>
          </select>
        </label>
      </div>
      <button type="button" className="p-next-search" onClick={onSearch}>Search companies or roles</button>
      {upcoming.length ? (
        <ul>
          {upcoming.slice(0, 4).map((d) => (
            <li key={d.id}>
              <button type="button" onClick={() => onSelect(d)} aria-label={`${d.company}, ${d.role}, ${isOpen(d) ? 'apply by' : 'interview'} ${fullDateLabel(d.deadline)}`}>
                <span className="p-next-date"><b>{ist(new Date(d.deadline), { day: '2-digit' })}</b>{ist(new Date(d.deadline), { month: 'short' })}</span>
                <span className="p-next-who"><b>{d.company}</b><span>{d.role}</span></span>
                <span className="p-next-need">{d.cgpa}+ CGPA<span>{d.branches.join(', ')}</span></span>
                <span className="p-next-pay"><b>{pay(d)}</b><span>{isOpen(d) ? 'Apply' : 'Interview'} {countdown(d.deadline).toLowerCase()}</span></span>
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="p-next-empty">No upcoming dates in this season. Choose 2026–27 for the active one.</p>
      )}
      <p className="p-next-foot"><span>Fictional demo data, dated 6 December 2026.</span><a href="#explorer">All {total} opportunities</a></p>
    </div>
  );
}
