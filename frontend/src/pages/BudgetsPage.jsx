import { useState } from 'react'
import { api } from '../api.js'
import MonthPicker from '../components/MonthPicker.jsx'
import BudgetBar from '../components/BudgetBar.jsx'
import LeftOrOver from '../components/LeftOrOver.jsx'
import { useApiData } from '../useApiData.js'
import { formatCents, eurosToCents, centsToEuros } from '../money.js'
import { monthName } from '../dates.js'

// Used until a budget's status arrives (e.g. for a split second after adding one). No left_cents: the limit is used.
const NOTHING_SPENT = { spent_cents: 0, percent_used: 0, status: 'ok' }

// Set a monthly spending limit per category, and see how much of it is used
export default function BudgetsPage({ month, setMonth, categories, setError, goTo, showToast }) {
  const [budgets, reloadBudgets] = useApiData(`/budgets/?month=${month}`, [], setError)         // ids, for Edit and Delete
  const [statuses, reloadStatuses] = useApiData(`/budgets/status?month=${month}`, [], setError) // spent, left, %, status
  const [categoryId, setCategoryId] = useState('')
  const [limit, setLimit] = useState('')             // typed euros, e.g. "300"
  const [editingId, setEditingId] = useState(null)
  const names = Object.fromEntries(categories.map((c) => [c.id, c.name]))
  // One budget per category per month, so the category id links a budget to its status: { 3: {spent_cents: ...}, ... }
  const statusFor = Object.fromEntries(statuses.map((s) => [s.category_id, s]))

  function reload() {                              // a save changes both lists, so load both again
    reloadBudgets()
    reloadStatuses()
  }

  async function save(event) {
    event.preventDefault()
    setError('')
    const body = { month, limit_cents: eurosToCents(limit), category_id: Number(categoryId) } // the page's month
    try {
      if (editingId === null) {
        await api('/budgets/', { method: 'POST', body })
        showToast('Budget added')
      } else {
        await api(`/budgets/${editingId}`, { method: 'PUT', body })
        showToast('Budget saved')
      }
      cancel()
      reload()
    } catch (err) {
      setError(err.message)                        // e.g. "A budget for this category and month already exists"
    }
  }

  async function remove(id) {
    setError('')
    try {
      await api(`/budgets/${id}`, { method: 'DELETE' })
      showToast('Budget deleted')
      if (id === editingId) cancel()
      reload()
    } catch (err) {
      setError(err.message)
    }
  }

  function startEdit(b) {
    setEditingId(b.id)
    setCategoryId(String(b.category_id))
    setLimit(centsToEuros(b.limit_cents))
  }

  function cancel() {
    setEditingId(null)
    setCategoryId('')
    setLimit('')
  }

  if (categories.length === 0) {
    return (
      <div className="alert alert-info">
        Add a category before setting a budget.{' '}
        <button type="button" className="btn btn-link p-0 align-baseline" onClick={() => goTo('categories')}>Go to Categories</button>
      </div>
    )
  }

  return (
    <div className="row g-4">
      <div className="col-12 col-lg-4">
        <div className="card">
          <div className="card-header fw-semibold">
            {editingId === null ? 'Set a budget' : 'Edit budget'} for {monthName(month)}
          </div>
          <form className="card-body d-grid gap-3" onSubmit={save}>
            <div>
              <label htmlFor="budget-category" className="form-label">Category</label>
              <select id="budget-category" className="form-select" value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)} required>
                <option value="">Choose a category</option>
                {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="budget-limit" className="form-label">Monthly limit (€)</label>
              <input id="budget-limit" type="number" inputMode="decimal" step="0.01" min="0.01" max="1000000"
                className="form-control" value={limit} onChange={(e) => setLimit(e.target.value)} placeholder="300" required />
            </div>
            <div className="d-flex gap-2">
              <button type="submit" className="btn btn-primary">{editingId === null ? 'Save budget' : 'Save'}</button>
              {editingId !== null && (
                <button type="button" className="btn btn-outline-secondary" onClick={cancel}>Cancel</button>
              )}
            </div>
          </form>
        </div>
      </div>

      <div className="col-12 col-lg-8">
        <div className="card">
          <div className="card-header d-flex flex-wrap justify-content-between align-items-center gap-2">
            <span className="fw-semibold">Budgets</span>
            <MonthPicker month={month} setMonth={setMonth} id="budget-month" />
          </div>
          {budgets.length === 0 ? (
            <div className="card-body text-body-secondary">No budgets for {monthName(month)} yet.</div>
          ) : (
            <ul className="list-group list-group-flush">
              {budgets.map((b) => {
                const s = statusFor[b.category_id] ?? NOTHING_SPENT   // the server's numbers for this budget
                return (
                  <li key={b.id} className={`list-group-item ${b.id === editingId ? 'list-group-item-primary' : ''}`}>
                    <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-2">
                      <span>
                        <span className="fw-semibold">{names[b.category_id]}</span>
                        <span className="money text-body-secondary ms-2">{formatCents(s.spent_cents)} of {formatCents(b.limit_cents)}</span>
                        <span className="money"><LeftOrOver cents={s.left_cents ?? b.limit_cents} /></span>
                      </span>
                      <span className="d-flex gap-2">
                        <button type="button" className="btn btn-sm btn-outline-secondary" onClick={() => startEdit(b)}>Edit</button>
                        <button type="button" className="btn btn-sm btn-outline-danger" onClick={() => remove(b.id)}>Delete</button>
                      </span>
                    </div>
                    <BudgetBar percent={s.percent_used} status={s.status} />
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      </div>
    </div>
  )
}
