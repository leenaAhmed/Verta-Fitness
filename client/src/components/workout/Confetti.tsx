const COLORS = ['var(--accent)', 'var(--warm)', 'var(--sun)', 'var(--sage)']

/** A short burst of falling confetti. Decorative only; hidden with Reduce Motion on. */
export default function Confetti() {
  return (
    <div className="confetti" aria-hidden>
      {Array.from({ length: 36 }, (_, i) => (
        <i
          key={i}
          style={{
            left: `${(i * 37) % 100}%`,
            background: COLORS[i % COLORS.length],
            animationDelay: `${(i * 73) % 700}ms`,
            animationDuration: `${1900 + ((i * 131) % 1100)}ms`,
          }}
        />
      ))}
    </div>
  )
}
