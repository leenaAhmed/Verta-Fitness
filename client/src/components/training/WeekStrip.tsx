import { workoutsApi } from '../../api/endpoints'
import { useApi } from '../../hooks/useApi'
import { localDayKey } from '../../utils/format'
import { thisWeek, todayKey } from '../../utils/training'
import { CheckIcon, FlameIcon } from '../icons'

/** This week at a glance: a tick on every day with a workout. */
export default function WeekStrip({ streakWeeks }: { streakWeeks: number }) {
  const week = thisWeek()
  // A week can start in one year and end in the next.
  const { data } = useApi(async () => {
    const years = [...new Set([week[0].getFullYear(), week[6].getFullYear()])]
    return (await Promise.all(years.map(workoutsApi.days))).flat()
  })
  const trained = new Set(data?.map(localDayKey))
  const today = todayKey()
  const count = week.filter((d) => trained.has(localDayKey(d))).length

  return (
    <div className="card week">
      <div className="spread">
        <strong>{count === 0 ? 'A fresh week' : `${count} ${count === 1 ? 'day' : 'days'} this week`}</strong>
        {streakWeeks > 1 && (
          <span className="week-streak">
            <FlameIcon /> {streakWeeks} weeks in a row
          </span>
        )}
      </div>
      <ol>
        {week.map((d) => {
          const key = localDayKey(d)
          const done = trained.has(key)
          return (
            <li
              key={key}
              className={`${done ? 'done' : ''}${key === today ? ' today' : ''}`}
              aria-label={`${d.toLocaleDateString(undefined, { weekday: 'long' })}${done ? ', trained' : ''}`}
            >
              <span aria-hidden>{d.toLocaleDateString(undefined, { weekday: 'narrow' })}</span>
              <i aria-hidden>{done ? <CheckIcon /> : d.getDate()}</i>
            </li>
          )
        })}
      </ol>
    </div>
  )
}
