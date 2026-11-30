// BriefCharts.tsx — 브리핑 카드의 미니 차트. 회색 단색(진한 회색 / 옅은 회색)만 쓴다.
import type { Chart } from './briefing'
import { daysBetween } from './briefing'
import { fmtMD } from './withsetData'
const signed = (v: number) => `${v > 0 ? '+' : v < 0 ? '−' : ''}${Math.abs(v)}%`
export function BriefChart({ chart }: { chart: Chart }) {
  if (chart.type === 'vs') {
    // 가운데 선에서 좌우로 갈라지는 막대 — 줄어든다고 가정한 것은 왼쪽, 늘었다는 발견은 오른쪽
    const max = Math.max(...chart.rows.map(r => Math.abs(r.value)), 1)
    return (
      <div className="gd-bc-vs" role="img" aria-label={`${chart.metric}. ${chart.rows.map(r => `${r.label} ${signed(r.value)}`).join(', ')}`}>
        {chart.rows.map(r => (
          <div className="gd-bc-vs-r" key={r.label}>
            <span>{r.label}</span>
            <span className="gd-bc-vs-l">{r.value < 0 && <i className={r.solid ? 'is-solid' : ''} style={{ width: `${(Math.abs(r.value) / max) * 100}%` }} />}</span>
            <span className="gd-bc-vs-p">{r.value >= 0 && <i className={r.solid ? 'is-solid' : ''} style={{ width: `${(r.value / max) * 100}%` }} />}</span>
            <span className="gd-bc-v">{signed(r.value)}</span>
          </div>
        ))}
      </div>
    )
  }
  if (chart.type === 'cal') {
    const span = Math.max(daysBetween(chart.from, chart.to), 1)
    const pos = (d: string) => Math.min(100, Math.max(0, (daysBetween(chart.from, d) / span) * 100))
    const mid = new Date(new Date(`${chart.from}T00:00:00`).getTime() + (span / 2) * 86_400_000).toISOString().slice(0, 10)
    return (
      <div className="gd-bc-cal" role="img" aria-label={chart.lanes.map(l => `${l.label} ${fmtMD(l.start)}~${fmtMD(l.end)}`).join(', ')}>
        <div className="gd-bc-cal-ax"><span>{fmtMD(chart.from)}</span><span>{fmtMD(mid)}</span><span>{fmtMD(chart.to)}</span></div>
        {chart.lanes.map(l => (
          <div className="gd-bc-cal-lane" key={l.label}>
            <span className={`gd-bc-cal-b ${l.promo ? 'is-promo' : ''}`} style={{ left: `${pos(l.start)}%`, right: `${100 - pos(l.end)}%` }}>{l.label}</span>
          </div>
        ))}
      </div>
    )
  }
  if (chart.type === 'age') {
    return (
      <ul className="gd-bc-age" aria-label="근거 리포트가 나온 시점">
        {chart.rows.map(r => (
          <li key={r.label}>
            <span>{r.label}</span>
            <span className="gd-bc-track"><i className={r.stale ? '' : 'is-soft'} style={{ width: `${r.ratio * 100}%` }} /></span>
            <span className={`gd-bc-age-t ${r.stale ? 'is-old' : ''}`}>{r.text}</span>
          </li>
        ))}
      </ul>
    )
  }
  return (
    <div className="gd-bc-pr" role="img" aria-label={`${chart.metric}. ${chart.rows.map(r => `${r.label} ${r.text}`).join(', ')}`}>
      {chart.rows.map(r => (
        <div className="gd-bc-pr-r" key={r.label}>
          <span>{r.label}</span>
          <span className="gd-bc-track"><i className={r.solid ? '' : 'is-soft'} style={{ width: `${r.ratio * 100}%` }} /></span>
          <span className="gd-bc-v">{r.text}</span>
        </div>
      ))}
    </div>
  )
}
