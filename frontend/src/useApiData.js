import { useCallback, useEffect, useState } from 'react'
import { api } from './api.js'

// A custom hook: loads one API address, and loads it again when the address changes (e.g. a new ?month=).
// Returns [data, reload]. The Overview and Budgets pages use it, so the fetching code lives in one place.
export function useApiData(path, initial, setError) {
  const [data, setData] = useState(initial)          // what the page shows until the answer arrives
  const [version, setVersion] = useState(0)          // add 1 to load again, e.g. after a save

  useEffect(() => {
    let current = true                                // becomes false if the address changes mid-request
    api(path)
      .then((reply) => { if (current) setData(reply) })
      .catch((err) => setError(err.message))
    return () => { current = false }                  // cleanup: ignore a late answer for an old month
  }, [path, version, setError])

  const reload = useCallback(() => setVersion((v) => v + 1), [])

  return [data, reload]
}
