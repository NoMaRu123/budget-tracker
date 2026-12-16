import { formatCents } from '../money.js'

// "€20.00 left" in grey, or "€30.60 over" in red. cents is left_cents from the API: negative when over budget.
export default function LeftOrOver({ cents }) {
  return cents < 0
    ? <span className="text-danger ms-2">{formatCents(-cents)} over</span>  // -3060 -> "€30.60 over"
    : <span className="text-body-secondary ms-2">{formatCents(cents)} left</span>
}
