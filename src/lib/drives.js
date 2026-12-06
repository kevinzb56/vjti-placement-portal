export const isOpen = (drive) => drive.status === 'Applications open';
export const bySeason = (drives, season) => drives.filter((drive) => drive.season === season);
export function filterDrives(drives, { query = '', branch = '', type = '', status = '' } = {}) {
  const needle = query.trim().toLowerCase();
  return drives.filter((drive) =>
    `${drive.company} ${drive.role}`.toLowerCase().includes(needle) &&
    (!branch || drive.branches.includes(branch)) &&
    (!type || drive.type === type) && (!status || drive.status === status));
}
export function eligibleDrives(drives, { branch, cgpa, backlogs }) {
  if (!branch || !Number.isFinite(cgpa) || cgpa < 0 || cgpa > 10 || !Number.isInteger(backlogs) || backlogs < 0) return [];
  return drives.filter((drive) => isOpen(drive) && drive.branches.includes(branch) && cgpa >= drive.cgpa && backlogs <= drive.maxBacklogs);
}
export function stats(drives) {
  // Each drive contributes once. This is not an offer-weighted or student-level median.
  const packages = drives.filter((drive) => drive.type !== 'Internship' && drive.offers > 0 && drive.ctc != null).map((drive) => drive.ctc).sort((a, b) => a - b);
  const midpoint = Math.floor(packages.length / 2);
  const median = packages.length ? (packages.length % 2 ? packages[midpoint] : (packages[midpoint - 1] + packages[midpoint]) / 2) : null;
  return {
    companies: new Set(drives.map((drive) => drive.company)).size,
    offers: drives.filter((drive) => drive.type !== 'Internship').reduce((sum, drive) => sum + drive.offers, 0),
    open: drives.filter(isOpen).length,
    median,
  };
}
export const pay = (drive) => drive.type === 'Internship' ? `₹${(drive.stipend / 1000).toLocaleString('en-IN')}k / month` : `₹${drive.ctc} LPA`;
export const dateLabel = (date) => date ? new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', timeZone: 'Asia/Kolkata' }).format(new Date(date)) : 'No upcoming date';
export const fullDateLabel = (date) => date ? `${new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata' }).format(new Date(date))} IST` : 'Not provided';
