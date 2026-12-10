import { useEffect, useMemo, useState } from "react";
import P from "../theme/palette";

const BASE = import.meta.env.BASE_URL || "/";
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const MONTH_FULL = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const DAY_MS = 864e5;
const NHS_BLUE = "#2A5DA8";

const SERIF = "'Playfair Display', serif";
const MONO = "'DM Mono', monospace";

function parseIso(iso) { const [y, m, d] = iso.split("-"); return new Date(+y, +m - 1, +d); }
function fmtDate(iso) { if (!iso) return "Not stated"; const x = parseIso(iso); return `${x.getDate()} ${MONTH_FULL[x.getMonth()]} ${x.getFullYear()}`; }
function money(n) { return "£" + Math.round(n).toLocaleString("en-GB"); }
function dayRate(r) { return r.annualPayEstimate && r.daysPerYear ? r.annualPayEstimate / r.daysPerYear : null; }

const SORTS = {
  deadline: { label: "Closing soonest", fn: (status) => (a, b) => status === "closed" ? (b.deadline || "").localeCompare(a.deadline || "") : (a.deadline || "9999").localeCompare(b.deadline || "9999") },
  opened: { label: "Newest", fn: () => (a, b) => (b.opened || "").localeCompare(a.opened || "") },
  pay: { label: "Highest paid", fn: () => (a, b) => (b.annualPayEstimate || -1) - (a.annualPayEstimate || -1) },
  dayrate: { label: "Highest day rate", fn: () => (a, b) => (dayRate(b) || -1) - (dayRate(a) || -1) },
};

const CSS = `
.jb { font-family: ${SERIF}; color: ${P.text}; padding: 22px 0 48px; }
.jb a { color: ${P.teal}; }
.jb h1 { font-family: ${SERIF}; font-weight: 700; font-size: clamp(26px, 4vw, 36px); line-height: 1.15; margin: 0 0 4px; }
.jb-meta { font-family: ${MONO}; font-size: 12px; color: ${P.textMuted}; margin: 0; }
.jb-controls { position: sticky; top: 0; z-index: 5; background: ${P.bg}; padding: 10px 0; margin-top: 8px; border-bottom: 1px solid ${P.borderStrong}; display: flex; flex-wrap: wrap; gap: 8px 12px; align-items: center; }
.jb-search { flex: 1 1 200px; min-width: 0; font-family: ${MONO}; font-size: 13px; padding: 8px 12px; border: 1px solid ${P.borderStrong}; border-radius: 3px; background: ${P.bgCard}; color: ${P.text}; }
.jb select { font-family: ${MONO}; font-size: 12px; padding: 8px 10px; border: 1px solid ${P.borderStrong}; border-radius: 3px; background: ${P.bgCard}; color: ${P.text}; max-width: 100%; }
.jb-dept { width: 200px; }
.jb-seg { display: inline-flex; border: 1px solid ${P.borderStrong}; border-radius: 3px; overflow: hidden; }
.jb-seg button { font-family: ${MONO}; font-size: 12px; padding: 7px 11px; border: 0; background: ${P.bgCard}; color: ${P.textMuted}; cursor: pointer; }
.jb-seg button + button { border-left: 1px solid ${P.borderStrong}; }
.jb-seg button[aria-pressed="true"] { background: ${P.navy}; color: ${P.bg}; }
.jb-count { font-family: ${MONO}; font-size: 12px; color: ${P.textMuted}; margin-top: 10px; }
.jb-list { list-style: none; margin: 0; padding: 0; }
.jb-role { display: grid; grid-template-columns: 88px minmax(0, 1fr) 290px; gap: 18px; padding: 20px 0; border-bottom: 1px solid ${P.border}; }
.jb-due { font-family: ${MONO}; }
.jb-due .d { font-family: ${SERIF}; font-size: 30px; line-height: 1; font-weight: 700; font-variant-numeric: lining-nums tabular-nums; }
.jb-due .m { font-size: 12px; letter-spacing: 0.08em; text-transform: uppercase; }
.jb-due .left { margin-top: 6px; font-size: 11px; color: ${P.textMuted}; }
.jb-due.soon .left { color: ${P.sienna}; font-weight: 500; }
.jb-due.closed .d, .jb-due.closed .m { color: ${P.textLight}; }
.jb-chips { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 6px; }
.jb-chip { font-family: ${MONO}; font-size: 10.5px; letter-spacing: 0.04em; text-transform: uppercase; padding: 2px 7px; border-radius: 3px; border: 1px solid ${P.borderStrong}; color: ${P.textMuted}; }
.jb-chip.gov { color: ${P.teal}; background: rgba(30,107,94,0.09); border-color: transparent; }
.jb-chip.nhs { color: ${NHS_BLUE}; background: rgba(42,93,168,0.09); border-color: transparent; }
.jb-chip.chair { color: ${P.text}; border-color: ${P.text}; }
.jb-role h3 { font-family: ${SERIF}; font-size: 20px; line-height: 1.25; margin: 0 0 4px; }
.jb-role h3 a { color: ${P.text}; text-decoration: none; }
.jb-role h3 a:hover { text-decoration: underline; text-decoration-thickness: 1px; text-underline-offset: 3px; }
.jb-org { font-size: 15px; }
.jb-sponsor { font-size: 14px; color: ${P.textMuted}; }
.jb-facts { display: grid; grid-template-columns: auto 1fr; gap: 4px 12px; margin: 0; font-size: 16px; align-content: start; }
.jb-facts dt { font-family: ${MONO}; font-size: 12.5px; text-transform: uppercase; letter-spacing: 0.05em; color: ${P.textMuted}; padding-top: 2px; }
.jb-facts dd { margin: 0; font-variant-numeric: lining-nums tabular-nums; }
.jb-facts .est { display: block; font-family: ${MONO}; font-size: 12.5px; color: ${P.textMuted}; }
.jb-facts .na { color: ${P.textLight}; font-style: italic; }
.jb details { margin-top: 10px; }
.jb summary { font-family: ${MONO}; font-size: 12px; color: ${P.teal}; cursor: pointer; width: fit-content; }
.jb-more { margin-top: 10px; font-size: 15px; line-height: 1.55; max-width: 68ch; }
.jb-more p { margin: 0 0 10px; }
.jb-timeline { display: flex; flex-wrap: wrap; gap: 4px 18px; font-family: ${MONO}; font-size: 12px; color: ${P.textMuted}; margin: 0 0 10px; padding: 0; list-style: none; }
.jb-timeline b { color: ${P.text}; font-weight: 500; }
.jb-tags { font-size: 13px; color: ${P.textMuted}; }
.jb-empty { padding: 40px 0; color: ${P.textMuted}; text-align: center; font-family: ${MONO}; font-size: 13px; }
.jb-method { margin-top: 40px; padding-top: 18px; border-top: 2px solid ${P.text}; display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 18px 32px; font-size: 14px; line-height: 1.6; color: ${P.textMuted}; }
.jb-method h4 { font-family: ${MONO}; font-size: 12px; text-transform: uppercase; letter-spacing: 0.06em; color: ${P.text}; margin: 0 0 6px; font-weight: 500; }
.jb-method p { margin: 0 0 8px; }
@media (max-width: 820px) {
  .jb-role { grid-template-columns: 70px minmax(0, 1fr); }
  .jb-facts { grid-column: 2; }
  .jb-search { flex-basis: 100%; }
  .jb select, .jb-dept { flex: 1 1 140px; width: auto; min-width: 0; }
}
`;

function RoleCard({ r, today }) {
  const closed = r.status === "closed";
  const n = r.deadline ? Math.round((parseIso(r.deadline) - today) / DAY_MS) : null;
  const dd = r.deadline ? parseIso(r.deadline) : null;
  const left = closed ? "Closed" : n == null ? "" : n === 0 ? "Closes today" : n === 1 ? "1 day left" : `${n} days left`;
  const isNhs = r.source === "nhs-england";
  const isChair = r.category === "Chair (or equivalent)";
  const naText = isNhs ? "In candidate pack" : "Not stated";

  let payExtra = [];
  const dr = dayRate(r);
  if (r.remuneration) {
    if (r.annualPayEstimate && !/per (annum|year)/i.test(r.remuneration)) payExtra.push(`≈ ${money(r.annualPayEstimate)} a year`);
    if (dr && !/per day/i.test(r.remuneration)) payExtra.push(`≈ ${money(dr)} a day`);
  }

  const timeline = [
    r.opened && ["Advertised", fmtDate(r.opened)],
    r.deadlineText && ["Deadline", r.deadlineText],
    r.sift && ["Sift", fmtDate(r.sift)],
    r.interviewsBy && ["Interviews end", fmtDate(r.interviewsBy)],
  ].filter(Boolean);
  const skills = r.skills || [];

  return (
    <li className="jb-role">
      <div className={`jb-due${closed ? " closed" : n != null && n <= 7 ? " soon" : ""}`}>
        {dd ? (<><div className="d">{dd.getDate()}</div><div className="m">{MON[dd.getMonth()]} {dd.getFullYear()}</div></>) : <div className="m">No date</div>}
        <div className="left">{left}</div>
      </div>
      <div>
        <div className="jb-chips">
          <span className={`jb-chip ${isNhs ? "nhs" : "gov"}`}>{isNhs ? "NHS England" : "Government"}</span>
          {r.category && r.category !== "Other" && <span className={`jb-chip${isChair ? " chair" : ""}`}>{r.category.replace(" (or equivalent)", "")}</span>}
          {r.vacancies > 1 && <span className="jb-chip">{r.vacancies} seats</span>}
          {r.regulated && <span className="jb-chip" title="Regulated by the Commissioner for Public Appointments">Regulated</span>}
        </div>
        <h3><a href={r.url} target="_blank" rel="noopener noreferrer">{r.title}</a></h3>
        <div className="jb-org">{r.organisation}</div>
        {r.department && <div className="jb-sponsor">Sponsor: {r.department}</div>}
        {(r.summary || timeline.length > 0 || skills.length > 0) && (
          <details>
            <summary>Details and timeline</summary>
            <div className="jb-more">
              {timeline.length > 0 && (
                <ul className="jb-timeline">{timeline.map(([k, v]) => <li key={k}>{k} <b>{v}</b></li>)}</ul>
              )}
              {r.summary && <p>{r.summary}</p>}
              {skills.length > 0 && <p className="jb-tags">Skills sought: {skills.join(", ")}</p>}
              <p><a href={r.url} target="_blank" rel="noopener noreferrer">Read the full advert</a></p>
            </div>
          </details>
        )}
      </div>
      <dl className="jb-facts">
        <dt>Pay</dt>
        <dd>
          {r.remuneration ? (<>{r.remuneration}{payExtra.length > 0 && <span className="est">{payExtra.join(" · ")}</span>}</>)
            : <span className="na">{isNhs ? "In candidate pack" : "Unpaid or not stated"}</span>}
        </dd>
        <dt>Time</dt>
        <dd>
          {r.timeCommitment ? (<>{r.timeCommitment}{r.daysPerYear && !/annum/.test(r.timeCommitment) && <span className="est">≈ {r.daysPerYear} days a year</span>}</>)
            : <span className="na">{naText}</span>}
        </dd>
        <dt>Term</dt>
        <dd>{r.term || <span className="na">{naText}</span>}</dd>
        {r.location && (<><dt>Where</dt><dd>{r.location}</dd></>)}
      </dl>
    </li>
  );
}

export default function Jobs() {
  const [data, setData] = useState(null);
  const [error, setError] = useState(false);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("open");
  const [source, setSource] = useState("");
  const [dept, setDept] = useState("");
  const [sort, setSort] = useState("deadline");

  useEffect(() => {
    fetch(`${BASE}data/jobs/public-appointments.json`)
      .then((r) => { if (!r.ok) throw new Error(); return r.json(); })
      .then(setData)
      .catch(() => setError(true));
  }, []);

  const today = useMemo(() => { const t = new Date(); t.setHours(0, 0, 0, 0); return t; }, []);
  const roles = data?.roles || [];

  const depts = useMemo(() => {
    const m = {};
    roles.forEach((r) => { if (r.department) m[r.department] = (m[r.department] || 0) + (r.status === "open" ? 1 : 0); });
    return Object.keys(m).sort().map((k) => [k, m[k]]);
  }, [roles]);

  const rows = useMemo(() => {
    const terms = q.toLowerCase().split(/\s+/).filter(Boolean);
    return roles.filter((r) => {
      if (r.status !== status) return false;
      if (source && r.source !== source) return false;
      if (dept && r.department !== dept) return false;
      if (terms.length) {
        const hay = [r.title, r.organisation, r.department, r.location, (r.skills || []).join(" "), (r.sectors || []).join(" "), r.summary].join(" ").toLowerCase();
        if (!terms.every((t) => hay.includes(t))) return false;
      }
      return true;
    }).sort(SORTS[sort].fn(status));
  }, [roles, q, status, source, dept, sort]);

  const seats = rows.reduce((a, r) => a + (r.vacancies || 1), 0);
  const updated = data ? new Date(data.generated) : null;

  const seg = (value, set, options, label) => (
    <div className="jb-seg" role="group" aria-label={label}>
      {options.map(([v, l]) => (
        <button key={v} type="button" aria-pressed={value === v} onClick={() => set(v)}>{l}</button>
      ))}
    </div>
  );

  return (
    <div className="jb">
      <style>{CSS}</style>
      <h1>Public Appointments</h1>
      <p className="jb-meta">
        Open chair, non-executive and board member roles on UK public bodies.
        {updated && <> · Updated {updated.getDate()} {MONTH_FULL[updated.getMonth()]} {updated.getFullYear()}</>}
      </p>

      {error && <div className="jb-empty">The roles data could not be loaded.</div>}
      {!data && !error && <div className="jb-empty">Loading roles…</div>}

      {data && (
        <>
          <div className="jb-controls">
            <input className="jb-search" type="search" placeholder="Search role, organisation or skill" aria-label="Search roles" value={q} onChange={(e) => setQ(e.target.value)} />
            <select aria-label="Sort by" value={sort} onChange={(e) => setSort(e.target.value)}>
              {Object.entries(SORTS).map(([k, s]) => <option key={k} value={k}>{s.label}</option>)}
            </select>
            <select className="jb-dept" aria-label="Sponsor department" value={dept} onChange={(e) => setDept(e.target.value)}>
              <option value="">All departments</option>
              {depts.map(([k, n]) => <option key={k} value={k}>{k}{n ? ` (${n} open)` : ""}</option>)}
            </select>
            {seg(source, setSource, [["", "All"], ["cabinet-office", "Government"], ["nhs-england", "NHS"]], "Source")}
            {seg(status, setStatus, [["open", "Open"], ["closed", "Closed"]], "Status")}
          </div>
          <div className="jb-count" aria-live="polite">
            {rows.length} {rows.length === 1 ? "advert" : "adverts"} · {seats} {seats === 1 ? "seat" : "seats"}
          </div>

          <ol className="jb-list">
            {rows.length ? rows.map((r) => <RoleCard key={r.id} r={r} today={today} />) : <li className="jb-empty">No roles match these filters.</li>}
          </ol>

          <footer className="jb-method">
            <div>
              <h4>Sources</h4>
              <p><a href="https://apply-for-public-appointment.service.gov.uk/roles" target="_blank" rel="noopener noreferrer">Cabinet Office, Apply for a public appointment</a>. Covers appointments made by UK government ministers. Role type and regulated status come from the service's own search filters.</p>
              <p><a href="https://www.england.nhs.uk/non-executive-opportunities/" target="_blank" rel="noopener noreferrer">NHS England, Non-executive opportunities</a>. Chairs and non-executive directors of NHS trusts and foundation trusts.</p>
            </div>
            <div>
              <h4>Derived figures</h4>
              <p>Annual pay is estimated from the advertised rate. Ranges use the midpoint and day rates are multiplied by the advertised days per year. Weekly commitments assume 46 working weeks. Per-meeting rates are not annualised.</p>
              <p>Day rate is annual pay divided by days per year. Advertised figures should be checked against the full advert.</p>
            </div>
            <div>
              <h4>Coverage</h4>
              <p>NHS adverts usually set out pay and term in the candidate pack rather than the advert text, so these fields are blank. Scottish, Welsh and Northern Ireland appointments are advertised separately and are not yet included. Some senior roles are advertised only through recruitment firms.</p>
              <p>"Closed" shows adverts whose deadline fell in the 60 days before collection. NHS England removes adverts once they close, so closed NHS roles are those this site recorded while they were open.</p>
            </div>
          </footer>
        </>
      )}
    </div>
  );
}
