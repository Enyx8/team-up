import { Filters } from '../components/Filters'
import { ListingCard } from '../components/ListingCard'
import type { DiscoverView, FiltersState, Listing } from '../types'

type DiscoverPageProps = {
  view: DiscoverView
  filters: FiltersState
  listings: Listing[]
  savedIds: Set<string>
  isAdmin: boolean
  loading?: boolean
  loadError?: string | null
  onFiltersChange: (filters: FiltersState) => void
  onResetFilters: () => void
  onSave: (id: string) => void
  onContact: (item: Listing) => void
  onEdit: (item: Listing) => void
  onDelete: (item: Listing) => void
  onDeleteUser: (item: Listing) => void
}

function pluralize(count: number, one: string, few: string, many: string) {
  const n10 = count % 10
  const n100 = count % 100
  if (n10 === 1 && n100 !== 11) return one
  if (n10 >= 2 && n10 <= 4 && (n100 < 12 || n100 > 14)) return few
  return many
}

export function DiscoverPage({
  view,
  filters,
  listings,
  savedIds,
  isAdmin,
  loading = false,
  loadError = null,
  onFiltersChange,
  onResetFilters,
  onSave,
  onContact,
  onEdit,
  onDelete,
  onDeleteUser,
}: DiscoverPageProps) {
  const noun =
    view === 'people'
      ? pluralize(listings.length, 'человек', 'человека', 'человек')
      : pluralize(listings.length, 'команда', 'команды', 'команд')

  return (
    <section id="discover" className="discover">
      <Filters
        filters={filters}
        countLabel={`${listings.length} ${noun}`}
        onChange={onFiltersChange}
        onReset={onResetFilters}
      />
      <div className="listings-grid" aria-live="polite">
        {loadError ? (
          <div className="empty-state">
            <h3>Каталог недоступен</h3>
            <p>{loadError}</p>
          </div>
        ) : loading ? (
          <div className="empty-state">
            <h3>Загружаем анкеты…</h3>
          </div>
        ) : listings.length ? (
          listings.map((item) => (
            <ListingCard
              key={item.id}
              item={item}
              saved={savedIds.has(item.id)}
              isAdmin={isAdmin}
              onEdit={isAdmin ? onEdit : undefined}
              onDelete={isAdmin ? onDelete : undefined}
              onDeleteUser={isAdmin ? onDeleteUser : undefined}
              showContact={!isAdmin}
              onSave={onSave}
              onContact={onContact}
            />
          ))
        ) : (
          <div className="empty-state">
            <h3>По этим фильтрам никого нет</h3>
            <p>Сними стек или сбрось поиск.</p>
            <button className="cta" type="button" onClick={onResetFilters}>
              Сбросить фильтры
            </button>
          </div>
        )}
      </div>
    </section>
  )
}
