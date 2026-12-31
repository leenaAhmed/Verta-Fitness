/** Equipment filter for moves that need none. */
export const NO_EQUIPMENT = 'none'

export interface FilterValues {
  q: string
  bodyPart: string
  equipment: string
  target: string
}

export const emptyFilters: FilterValues = { q: '', bodyPart: '', equipment: '', target: '' }
