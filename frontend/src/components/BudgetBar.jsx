// The server decides the colour: status is 'ok', 'warning' (80% or more) or 'over' (above 100%)
const COLOURS = { ok: 'text-bg-success', warning: 'text-bg-warning', over: 'text-bg-danger' } // text-bg-* keeps the label readable

// A progress bar: how much of a budget is spent, using percent_used and status from GET /budgets/status
export default function BudgetBar({ percent, status }) {
  const width = Math.min(percent, 100) // the bar stops at full, the label still says e.g. 130%

  return (
    <div
      className="progress"
      role="progressbar"
      aria-label="Share of the budget spent"
      aria-valuenow={width}
      aria-valuemin="0"
      aria-valuemax="100"
    >
      <div className={`progress-bar ${COLOURS[status]}`} style={{ width: `${width}%` }}>
        {percent}%
      </div>
    </div>
  )
}
