import MonthPicker from '../components/MonthPicker.jsx'
import BudgetBar from '../components/BudgetBar.jsx'
import LeftOrOver from '../components/LeftOrOver.jsx'
import { useApiData } from '../useApiData.js'
import { formatCents } from '../money.js'
import { monthName } from '../dates.js'

// What the page shows before the summary arrives: zeros, not a crash
const EMPTY_SUMMARY = { income_cents: 0, expenses_cents: 0, balance_cents: 0, by_category: [] }

// The first page: this month's totals, budgets, spending per category and repeating payments. The server does the maths.
export default function OverviewPage({ month, setMonth, categories, setError, goTo }) {
  const [summary] = useApiData(`/summary?month=${month}`, EMPTY_SUMMARY, setError)   // totals + spending per category
  const [statuses] = useApiData(`/budgets/status?month=${month}`, [], setError)      // one row per budget
  const [recurring] = useApiData('/transactions/recurring', [], setError)           // looks at every month, so no ?month=
  const names = Object.fromEntries(categories.map((c) => [c.id, c.name]))           // { 1: 'Groceries', ... }
  const overCount = statuses.filter((s) => s.status === 'over').length              // the server already decided "over"

  return (
    <>
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <h1 className="h3 mb-0">{monthName(month)}</h1>
        <MonthPicker month={month} setMonth={setMonth} id="overview-month" />
      </div>

      {/* Three totals side by side; on a phone they stack */}
      <div className="row g-3 mb-4">
        <Total label="Income" cents={summary.income_cents} className="text-success" />
        <Total label="Expenses" cents={summary.expenses_cents} className="text-danger" />
        <Total label="Balance" cents={summary.balance_cents} className={summary.balance_cents < 0 ? 'text-danger' : ''} />
      </div>

      {overCount > 0 && (
        <div className="alert alert-warning" role="status">
          {overCount === 1 ? '1 budget is' : `${overCount} budgets are`} over the limit this month.
        </div>
      )}

      <div className="row g-4 mb-4">
        {/* Left: the budget bars */}
        <div className="col-12 col-lg-7">
          <div className="card h-100">
            <div className="card-header d-flex justify-content-between align-items-center">
              <span className="fw-semibold">Budgets</span>
              <button type="button" className="btn btn-sm btn-outline-primary" onClick={() => goTo('budgets')}>
                Manage budgets
              </button>
            </div>
            {statuses.length === 0 ? (
              <div className="card-body text-body-secondary">
                No budgets for {monthName(month)} yet. Set one on the Budgets page.
              </div>
            ) : (
              <ul className="list-group list-group-flush">
                {statuses.map((s) => (
                  <li className="list-group-item" key={s.category_id}>
                    <div className="d-flex justify-content-between flex-wrap gap-2 mb-1">
                      <span className="fw-semibold">{s.category_name}</span>
                      <span className="money">
                        {formatCents(s.spent_cents)} of {formatCents(s.limit_cents)}
                        <LeftOrOver cents={s.left_cents} />
                      </span>
                    </div>
                    <BudgetBar percent={s.percent_used} status={s.status} />
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        {/* Right: where the money went, biggest first (the server sorts it) */}
        <div className="col-12 col-lg-5">
          <div className="card h-100">
            <div className="card-header fw-semibold">Spending by category</div>
            {summary.by_category.length === 0 ? (
              <div className="card-body text-body-secondary">No spending in {monthName(month)} yet.</div>
            ) : (
              <ul className="list-group list-group-flush">
                {summary.by_category.map((c) => (
                  <CategoryShare key={c.category_id} row={c} total={summary.expenses_cents} />
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>

      {/* Rent, subscriptions: the same payment found in several months */}
      <div className="card">
        <div className="card-header fw-semibold">Recurring payments</div>
        {recurring.length === 0 ? (
          <div className="card-body text-body-secondary">
            No repeating payments found yet. They show up after the same payment appears in 3 different months.
          </div>
        ) : (
          <div className="table-responsive">
            <table className="table align-middle mb-0">
              <thead>
                <tr><th>Description</th><th>Category</th><th>Seen in</th><th>Last paid</th><th className="text-end">Typical amount</th></tr>
              </thead>
              <tbody>
                {recurring.map((r) => (
                  <tr key={`${r.description}-${r.category_id}`}>
                    <td>{r.description}</td>
                    <td>{names[r.category_id] ?? 'Unknown category'}</td>
                    <td>{r.months} months</td>
                    <td className="text-nowrap">{r.last_date}</td>
                    <td className="text-end money">{formatCents(r.amount_cents)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  )
}

// One total card. A small component used three times above.
function Total({ label, cents, className }) {
  return (
    <div className="col-12 col-md-4">
      <div className="card h-100">
        <div className="card-body">
          <div className="text-body-secondary small text-uppercase">{label}</div>
          <div className={`fs-3 fw-semibold money ${className}`}>{formatCents(cents)}</div>
        </div>
      </div>
    </div>
  )
}

// One category: its amount, and a thin bar showing its share of the month's expenses
function CategoryShare({ row, total }) {
  const share = total > 0 ? Math.round((row.spent_cents / total) * 100) : 0 // e.g. 950 of 1400 -> 68

  return (
    <li className="list-group-item">
      <div className="d-flex justify-content-between gap-2 mb-1">
        <span>{row.category_name}</span>
        <span className="money">{formatCents(row.spent_cents)}</span>
      </div>
      <div
        className="progress progress-thin"
        role="progressbar"
        aria-label={`${row.category_name}: share of this month's expenses`}
        aria-valuenow={share}
        aria-valuemin="0"
        aria-valuemax="100"
      >
        <div className="progress-bar" style={{ width: `${share}%` }}></div>
      </div>
    </li>
  )
}
