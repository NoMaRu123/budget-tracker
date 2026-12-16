import { useState } from 'react'
import { apiUpload } from '../api.js'
import { formatCents } from '../money.js'

// 1 -> "1 row", 45 -> "45 rows"
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`

// Import a bank-style CSV in two steps: check the file (nothing saved), look at the preview, then import.
// The page is in one "step" at a time: choose -> checking -> preview -> importing -> done
export default function ImportPage({ categories, setError, goTo, showToast }) {
  const [step, setStep] = useState('choose')
  const [file, setFile] = useState(null)             // the File the user picked (null = none yet)
  const [preview, setPreview] = useState(null)       // the validate reply: { valid, skipped, rows, errors }
  const [imported, setImported] = useState(0)        // how many rows the import saved
  const [inputKey, setInputKey] = useState(0)        // changing a box's key makes React build a fresh, empty one
  const names = Object.fromEntries(categories.map((c) => [c.id, c.name]))

  // Step 1: send the file to be checked. The server saves nothing yet.
  async function check(event) {
    event.preventDefault()
    setError('')
    setStep('checking')
    try {
      setPreview(await apiUpload('/transactions/import/validate', file))
      setStep('preview')
    } catch (err) {
      setError(err.message)                          // file-level problems: not .csv, over 1 MB, wrong header...
      startAgain()
    }
  }

  // Step 2: send the same file again. The server checks it again from scratch, then saves the valid rows.
  async function importRows() {
    setError('')
    setStep('importing')
    try {
      const reply = await apiUpload('/transactions/import', file)
      setImported(reply.imported)
      setStep('done')
      showToast(`${plural(reply.imported, 'transaction')} imported`)
    } catch (err) {
      setError(err.message)
      startAgain()
    }
  }

  // Back to an empty "choose a file" form
  function startAgain() {
    setFile(null)
    setPreview(null)
    setStep('choose')
    setInputKey((k) => k + 1)                        // empties the file box too
  }

  function cancel() {
    setError('')
    startAgain()
  }

  if (step === 'checking' || step === 'importing') {
    return (
      <div className="card">
        <div className="card-body d-flex align-items-center gap-3">
          <div className="spinner-border text-primary" role="status" aria-hidden="true"></div>
          <span>{step === 'checking' ? `Checking ${file.name}…` : `Importing ${plural(preview.valid, 'row')}…`}</span>
        </div>
      </div>
    )
  }

  if (step === 'done') {
    return (
      <div className="card">
        <div className="card-body">
          <div className="alert alert-success" role="status">{plural(imported, 'transaction')} imported.</div>
          <div className="d-flex gap-2">
            <button type="button" className="btn btn-primary" onClick={() => goTo('transactions')}>View transactions</button>
            <button type="button" className="btn btn-outline-secondary" onClick={startAgain}>Import another file</button>
          </div>
        </div>
      </div>
    )
  }

  if (step === 'preview') {
    return (
      <Preview
        preview={preview}
        names={names}
        fileName={file.name}
        onImport={importRows}
        onCancel={cancel}
      />
    )
  }

  // step === 'choose'
  return (
    <div className="card">
      <div className="card-header fw-semibold">Import transactions from a CSV file</div>
      <form className="card-body d-grid gap-3" onSubmit={check}>
        <div>
          <label htmlFor="import-file" className="form-label">CSV file</label>
          <input
            key={inputKey}
            id="import-file"
            type="file"
            accept=".csv"                                    // the file picker shows .csv files; the server checks again
            className="form-control"
            onChange={(e) => setFile(e.target.files[0] ?? null)} // files is a list; we take the first one
            aria-describedby="import-help"
            required
          />
          <div id="import-help" className="form-text">
            The first row must be exactly <code>date,description,amount,type,category</code>.
            Amount like <code>64.35</code>, type <code>expense</code> or <code>income</code>,
            and the category must already exist. CSV only, at most 1 MB and 1,000 rows.
          </div>
        </div>
        {file && <div className="text-body-secondary small">{file.name} ({(file.size / 1024).toFixed(1)} KB)</div>}
        <div>
          <button type="submit" className="btn btn-primary" disabled={!file}>Check file</button>
        </div>
      </form>
    </div>
  )
}

// What the check found: the rows that will be saved, and the rows that will be skipped and why
function Preview({ preview, names, fileName, onImport, onCancel }) {
  const { valid, skipped, rows, errors } = preview

  return (
    <div className="d-grid gap-4">
      <div className="card">
        <div className="card-header fw-semibold">Preview of {fileName}</div>
        <div className="card-body">
          {valid === 0 ? (
            <div className="alert alert-danger mb-3" role="status">None of the rows can be imported.</div>
          ) : (
            <p className={`mb-3 ${skipped ? 'text-warning-emphasis' : 'text-success'}`}>
              {plural(valid, 'row')} ready to import{skipped > 0 && `, ${plural(skipped, 'row')} will be skipped`}.
            </p>
          )}
          <div className="d-flex gap-2">
            {valid > 0 ? (
              <>
                <button type="button" className="btn btn-primary" onClick={onImport}>Import {plural(valid, 'row')}</button>
                <button type="button" className="btn btn-outline-secondary" onClick={onCancel}>Cancel</button>
              </>
            ) : (
              <button type="button" className="btn btn-primary" onClick={onCancel}>Choose another file</button>
            )}
          </div>
        </div>
      </div>

      {rows.length > 0 && (
        <div className="card">
          <div className="card-header fw-semibold">
            {valid > rows.length ? `The first ${rows.length} of ${valid} rows` : 'Rows to import'}
          </div>
          <div className="table-responsive">
            <table className="table align-middle mb-0">
              <thead>
                <tr><th>Date</th><th>Description</th><th>Category</th><th>Type</th><th className="text-end">Amount</th></tr>
              </thead>
              <tbody>
                {rows.map((r, i) => (                       // preview rows have no id yet, so the position is the key
                  <tr key={i}>
                    <td className="text-nowrap">{r.date}</td>
                    <td>{r.description}</td>
                    <td>{names[r.category_id]}</td>
                    <td>{r.type === 'income' ? 'Income' : 'Expense'}</td>
                    <td className={`text-end money ${r.type === 'income' ? 'text-success' : ''}`}>
                      {r.type === 'income' ? '+' : '-'}{formatCents(r.amount_cents)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {errors.length > 0 && (
        <div className="card border-danger">
          <div className="card-header fw-semibold text-danger">Rows that will be skipped</div>
          <div className="table-responsive">
            <table className="table align-middle mb-0">
              <thead>
                <tr><th>Row</th><th>Column</th><th>Problem</th></tr>
              </thead>
              <tbody>
                {errors.map((e, i) => (                     // one row of the file can have several problems
                  <tr key={i}>
                    <td>{e.row}</td>
                    <td>{e.column}</td>
                    <td>{e.message}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
