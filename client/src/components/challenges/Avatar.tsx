/** The first letter of a name in a coloured circle. */
export default function Avatar({ name, id }: { name: string; id: string }) {
  const tone = [...id].reduce((sum, c) => sum + c.charCodeAt(0), 0) % 4
  return (
    <span className={`avatar tone-${tone}`} aria-hidden>
      {[...name.trim()][0]?.toUpperCase()}
    </span>
  )
}
