import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { exercisesApi } from '../api/endpoints'
import BodyPartGrid from '../components/exercises/BodyPartGrid'
import ExerciseResults from '../components/exercises/ExerciseResults'
import FilterSheet from '../components/exercises/FilterSheet'
import { NO_EQUIPMENT, type FilterValues } from '../components/exercises/filters'
import SearchField from '../components/exercises/SearchField'
import { ChevronLeftIcon, ChevronRightIcon, CloseIcon, HomeIcon, SlidersIcon } from '../components/icons'
import { useApi } from '../hooks/useApi'
import { bodyPartLabel } from '../utils/bodyParts'

// The filters live in the address, so the phone's back gesture steps out of a list.
const PARAMS = { q: 'q', bodyPart: 'part', equipment: 'gear', target: 'muscle' } as const

export default function Exercises() {
  const [params, setParams] = useSearchParams()
  const { data: options } = useApi(exercisesApi.filters)
  const [filtering, setFiltering] = useState(false)

  const get = (key: keyof FilterValues) => params.get(PARAMS[key]) ?? ''
  const filters: FilterValues = { q: get('q'), bodyPart: get('bodyPart'), equipment: get('equipment'), target: get('target') }
  const browsing = !params.has('all') && !Object.values(filters).some(Boolean)
  const active = [filters.equipment, filters.target].filter(Boolean).length

  function set(patch: Partial<FilterValues>) {
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        for (const [key, value] of Object.entries(patch)) {
          if (value) next.set(PARAMS[key as keyof FilterValues], value)
          else next.delete(PARAMS[key as keyof FilterValues])
        }
        return next
      },
      { replace: !browsing }, // leaving the front page is a step; refining a list is not
    )
  }

  useEffect(() => {
    window.scrollTo({ top: 0 })
  }, [browsing, filters.bodyPart])

  const title = filters.bodyPart
    ? bodyPartLabel(filters.bodyPart)
    : filters.equipment === NO_EQUIPMENT && !filters.target && !filters.q
      ? 'At home'
      : browsing
        ? 'Exercises'
        : filters.q
          ? 'Results'
          : 'All exercises'

  return (
    <section className="stack library">
      <div className="library-title">
        {!browsing && (
          <Link to="/exercises" className="icon-btn" aria-label="Back to all body parts">
            <ChevronLeftIcon />
          </Link>
        )}
        <h1>{title}</h1>
      </div>

      <div className="library-bar">
        <SearchField
          value={filters.q}
          placeholder={filters.bodyPart ? `Search in ${title}` : 'Search, e.g. bench press'}
          onChange={(q) => set({ q })}
        />
        <button
          type="button"
          className={`icon-btn lg${active ? ' on' : ''}`}
          aria-label={active ? `Filters, ${active} on` : 'Filters'}
          onClick={() => setFiltering(true)}
        >
          <SlidersIcon />
        </button>
      </div>

      {browsing ? (
        <>
          <Link to={`/exercises?gear=${NO_EQUIPMENT}`} className="page-hero home-card">
            <span className="home-card-icon">
              <HomeIcon />
            </span>
            <span className="grow">
              <strong>No gym today?</strong>
              <span className="small">{options ? `${options.homeCount} moves` : 'Moves'} you can do at home</span>
            </span>
            <ChevronRightIcon className="chev" />
          </Link>
          <h2 className="library-heading">Pick a muscle</h2>
          <BodyPartGrid counts={options?.bodyPartCounts} />
          <Link to="/exercises?all=1" className="btn btn-secondary btn-block">
            See all exercises
          </Link>
        </>
      ) : (
        <>
          {active > 0 && (
            <div className="chips active-filters" role="group" aria-label="Active filters">
              {(['equipment', 'target'] as const).map(
                (key) =>
                  filters[key] && (
                    <button key={key} type="button" className="chip on" aria-label={`Remove ${filters[key]}`} onClick={() => set({ [key]: '' })}>
                      {filters[key] === NO_EQUIPMENT ? 'At home' : filters[key]} <CloseIcon />
                    </button>
                  ),
              )}
            </div>
          )}
          <ExerciseResults filters={filters} onClear={() => setParams({ all: '1' }, { replace: true })} />
        </>
      )}

      <FilterSheet open={filtering} onClose={() => setFiltering(false)} value={filters} options={options} onChange={set} />
    </section>
  )
}
