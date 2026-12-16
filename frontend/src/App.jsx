import { useCallback, useEffect, useRef, useState } from 'react'
import NavBar from './components/NavBar.jsx'
import ErrorAlert from './components/ErrorAlert.jsx'
import Toasts from './components/Toasts.jsx'
import OverviewPage from './pages/OverviewPage.jsx'
import TransactionsPage from './pages/TransactionsPage.jsx'
import BudgetsPage from './pages/BudgetsPage.jsx'
import CategoriesPage from './pages/CategoriesPage.jsx'
import ImportPage from './pages/ImportPage.jsx'
import { api } from './api.js'
import { currentMonth } from './dates.js'

// The tabs in the navbar: key -> label
const PAGES = {
  overview: 'Overview',
  transactions: 'Transactions',
  budgets: 'Budgets',
  categories: 'Categories',
  import: 'Import',
}

// "#budgets" in the address -> 'budgets'; anything unknown -> 'overview'
function pageFromUrl() {
  const key = window.location.hash.slice(1) // drop the '#'
  return key in PAGES ? key : 'overview'
}

// The whole app: holds what every page shares, and shows one page at a time
function App() {
  const [page, setPage] = useState(pageFromUrl)      // which tab is open (from the #... in the address)
  const [month, setMonth] = useState(currentMonth()) // the month every page shows, e.g. "2026-11"
  const [categories, setCategories] = useState([])   // used by every page (names, dropdowns)
  const [error, setError] = useState('')             // the red message at the top ('' = none)
  const [toasts, setToasts] = useState([])           // the small messages in the bottom-right corner
  const nextToastId = useRef(0)                      // a counter that survives re-renders, for each toast's key

  const [version, setVersion] = useState(0)          // add 1 to load the categories again

  useEffect(() => {                                   // runs at start, and after every reloadCategories()
    api('/categories/')
      .then(setCategories)
      .catch((err) => setError(err.message))
  }, [version])

  const reloadCategories = useCallback(() => setVersion((v) => v + 1), [])

  // Show a toast. variant is a Bootstrap colour ('success' or 'danger'); action is an optional { label, onClick } button.
  const showToast = useCallback((message, variant = 'success', action = null) => {
    nextToastId.current += 1                          // a new number for every toast
    const toast = { id: nextToastId.current, message, variant, action }
    setToasts((list) => [...list, toast])             // add it to the end of the stack
  }, [])

  // Remove one toast (its close button, its action button, or its 5 second timer)
  const closeToast = useCallback((id) => {
    setToasts((list) => list.filter((t) => t.id !== id))
  }, [])

  function goTo(key) {
    setError('')                // a new page starts without an old error
    setPage(key)
    window.location.hash = key  // the address becomes .../#budgets, so a refresh stays on this tab
  }

  // The same props for every page, passed with {...shared}
  const shared = { month, setMonth, categories, reloadCategories, setError, goTo, showToast }

  return (
    <>
      <NavBar pages={PAGES} page={page} onChange={goTo} />
      <main className="container py-4">
        <ErrorAlert message={error} onClose={() => setError('')} />
        {page === 'overview' && <OverviewPage {...shared} />}
        {page === 'transactions' && <TransactionsPage {...shared} />}
        {page === 'budgets' && <BudgetsPage {...shared} />}
        {page === 'categories' && <CategoriesPage {...shared} />}
        {page === 'import' && <ImportPage {...shared} />}
      </main>
      <Toasts toasts={toasts} onClose={closeToast} />
    </>
  )
}

export default App
