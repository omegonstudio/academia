'use client'

export type ActivityFilterValue = 'active' | 'inactive'
export type OnlineCourseListFilter = 'draft' | 'published' | 'archived'

export function ActivityFilter({
  value,
  onChange,
  activeCount,
  inactiveCount,
  noun,
}: {
  value: ActivityFilterValue
  onChange: (next: ActivityFilterValue) => void
  activeCount: number
  inactiveCount: number
  noun: string
}) {
  return (
    <div
      className="mb-5 flex flex-wrap gap-2"
      role="tablist"
      aria-label={`Filtrar ${noun} por estado`}
    >
      <FilterTab
        selected={value === 'active'}
        onClick={() => onChange('active')}
        label={`Activos (${activeCount})`}
      />
      <FilterTab
        selected={value === 'inactive'}
        onClick={() => onChange('inactive')}
        label={`Inactivos (${inactiveCount})`}
      />
    </div>
  )
}

export function OnlineCourseStatusFilter({
  value,
  onChange,
  draftCount,
  publishedCount,
  archivedCount,
}: {
  value: OnlineCourseListFilter
  onChange: (next: OnlineCourseListFilter) => void
  draftCount: number
  publishedCount: number
  archivedCount: number
}) {
  return (
    <div
      className="mb-5 flex flex-wrap gap-2"
      role="tablist"
      aria-label="Filtrar cursos online por estado"
    >
      <FilterTab
        selected={value === 'draft'}
        onClick={() => onChange('draft')}
        label={`Borradores (${draftCount})`}
      />
      <FilterTab
        selected={value === 'published'}
        onClick={() => onChange('published')}
        label={`Publicados (${publishedCount})`}
      />
      <FilterTab
        selected={value === 'archived'}
        onClick={() => onChange('archived')}
        label={`Archivados (${archivedCount})`}
      />
    </div>
  )
}

function FilterTab({
  selected,
  onClick,
  label,
}: {
  selected: boolean
  onClick: () => void
  label: string
}) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={selected}
      onClick={onClick}
      className={
        selected
          ? 'min-h-10 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground'
          : 'min-h-10 rounded-xl border border-border bg-surface px-4 py-2 text-sm font-semibold text-foreground hover:bg-surface-muted'
      }
    >
      {label}
    </button>
  )
}
