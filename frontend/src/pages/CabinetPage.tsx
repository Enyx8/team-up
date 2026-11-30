import { githubHref } from '../api/listings'
import type { AuthUser } from '../api/auth'
import type { CabinetActivity } from '../localStore'
import type { Listing } from '../types'
import { initialsFromName, ListingCard } from '../components/ListingCard'

export type CabinetTab = 'profile' | 'listings' | 'applies' | 'invites'

type CabinetPageProps = {
  me: AuthUser
  tab: CabinetTab
  myListings: Listing[]
  savedListings: Listing[]
  catalog: Listing[]
  activity: CabinetActivity[]
  loading: boolean
  loadError: string | null
  savedIds: Set<string>
  onTabChange: (tab: CabinetTab) => void
  onSave: (id: string) => void
  onContact: (item: Listing) => void
  onCatalog: () => void
  onCreate: () => void
}

const TABS: { id: CabinetTab; label: string }[] = [
  { id: 'profile', label: 'Профиль' },
  { id: 'listings', label: 'Мои анкеты' },
  { id: 'applies', label: 'Отклики' },
  { id: 'invites', label: 'Приглашения' },
]

function formatWhen(iso: string) {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' })
}

function findListing(id: string, pools: Listing[][]) {
  for (const pool of pools) {
    const found = pool.find((item) => item.id === id)
    if (found) return found
  }
  return null
}

export function CabinetPage({
  me,
  tab,
  myListings,
  savedListings,
  catalog,
  activity,
  loading,
  loadError,
  savedIds,
  onTabChange,
  onSave,
  onContact,
  onCatalog,
  onCreate,
}: CabinetPageProps) {
  const university =
    myListings.find((item) => item.university && item.university !== '—')?.university ?? 'Не указан'
  const course = me.course != null ? `${me.course} курс` : 'Курс не указан'
  const githubLink = me.github_url ? githubHref(me.github_url) : null
  const applies = activity.filter((item) => item.action === 'apply')
  const invites = activity.filter((item) => item.action === 'invite')

  return (
    <section className="discover cabinet" aria-labelledby="cabinet-title">
      <div className="cabinet-head">
        <h1 id="cabinet-title">Кабинет</h1>
        <div className="cabinet-tabs" role="tablist" aria-label="Разделы кабинета">
          {TABS.map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={tab === item.id}
              className={tab === item.id ? 'active' : undefined}
              onClick={() => onTabChange(item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {tab === 'profile' ? (
        <>
          <div className="cabinet-id">
            <div className="cabinet-id-photo">
              <img className="cabinet-id-banner" src="/profile-header.jpg" alt="" />
              <span className="cabinet-avatar" aria-hidden="true">
                {initialsFromName(me.full_name)}
              </span>
            </div>
            <div className="cabinet-id-body">
              <h2 className="cabinet-name">{me.full_name}</h2>
              <ul className="cabinet-facts">
                <li>{university}</li>
                <li>{course}</li>
                <li>{me.email}</li>
                {me.telegram ? <li>{me.telegram}</li> : null}
              </ul>
              {githubLink ? (
                <button
                  className="profile-github cabinet-github"
                  type="button"
                  onClick={() => window.open(githubLink, '_blank', 'noopener,noreferrer')}
                >
                  <img className="profile-github-mark" src="/stack-icons/github.svg" alt="" width={18} height={18} />
                  <span className="profile-github-label">GitHub</span>
                  <span className="profile-github-url">{githubLink}</span>
                </button>
              ) : (
                <p className="cabinet-muted">GitHub можно указать в анкете</p>
              )}
              <div className="cabinet-stats">
                <p><strong>{myListings.length}</strong> анкет</p>
                <p><strong>{applies.length}</strong> откликов</p>
                <p><strong>{invites.length}</strong> приглашений</p>
                <p><strong>{savedListings.length}</strong> закладок</p>
              </div>
            </div>
          </div>
          <h3 className="cabinet-section-title">Сохранённые анкеты</h3>
          {savedListings.length ? (
            <div className="listings-grid cabinet-grid">
              {savedListings.map((item) => (
                <ListingCard
                  key={item.id}
                  item={item}
                  saved={savedIds.has(item.id)}
                  onSave={onSave}
                  onContact={onContact}
                />
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <h3>Пока пусто</h3>
              <p>Закладка на карточке в каталоге появится здесь.</p>
              <button className="cta" type="button" onClick={onCatalog}>
                К каталогу
              </button>
            </div>
          )}
        </>
      ) : null}

      {tab === 'listings' ? (
        loadError ? (
          <div className="empty-state">
            <h3>Анкеты не загрузились</h3>
            <p>{loadError}</p>
          </div>
        ) : loading ? (
          <div className="empty-state">
            <h3>Загружаем твои анкеты…</h3>
          </div>
        ) : myListings.length ? (
          <div className="listings-grid cabinet-grid">
            {myListings.map((item) => (
              <ListingCard
                key={item.id}
                item={item}
                saved={savedIds.has(item.id)}
                showContact={false}
                onSave={onSave}
                onContact={onContact}
              />
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <h3>У тебя ещё нет анкеты</h3>
            <p>Опубликуй себя или запрос команды — карточка сразу попадёт в каталог.</p>
            <button className="cta" type="button" onClick={onCreate}>
              Создать анкету
            </button>
          </div>
        )
      ) : null}

      {tab === 'applies' ? (
        <ActivityPanel
          title="Куда ты откликнулся"
          emptyTitle="Откликов пока нет"
          emptyText="Нажми «Откликнуться» на карточке команды в каталоге. Список живёт на этом компьютере: на сервер заявки ещё не уходят."
          note="Кто откликнулся на твои команды, появится здесь, когда появится API заявок."
          items={applies}
          catalog={catalog}
          myListings={myListings}
          savedIds={savedIds}
          onSave={onSave}
          onContact={onContact}
          onCatalog={onCatalog}
        />
      ) : null}

      {tab === 'invites' ? (
        <ActivityPanel
          title="Кого ты позвал"
          emptyTitle="Приглашений пока нет"
          emptyText="Нажми «Позвать в команду» на карточке студента. Пока это только пометка на этом компьютере."
          note="Кто позвал тебя в команду, появится здесь, когда появится API заявок."
          items={invites}
          catalog={catalog}
          myListings={myListings}
          savedIds={savedIds}
          onSave={onSave}
          onContact={onContact}
          onCatalog={onCatalog}
        />
      ) : null}
    </section>
  )
}

type ActivityPanelProps = {
  title: string
  emptyTitle: string
  emptyText: string
  note: string
  items: CabinetActivity[]
  catalog: Listing[]
  myListings: Listing[]
  savedIds: Set<string>
  onSave: (id: string) => void
  onContact: (item: Listing) => void
  onCatalog: () => void
}

function ActivityPanel({
  title,
  emptyTitle,
  emptyText,
  note,
  items,
  catalog,
  myListings,
  savedIds,
  onSave,
  onContact,
  onCatalog,
}: ActivityPanelProps) {
  return (
    <>
      <h2 className="cabinet-section-title">{title}</h2>
      {items.length ? (
        <ul className="activity-list">
          {items.map((entry) => {
            const listing = findListing(entry.listingId, [catalog, myListings])
            return (
              <li key={`${entry.action}-${entry.listingId}`}>
                {listing ? (
                  <ListingCard
                    item={listing}
                    saved={savedIds.has(listing.id)}
                    onSave={onSave}
                    onContact={onContact}
                  />
                ) : (
                  <div className="activity-fallback">
                    <p className="card-lead">{entry.listingName}</p>
                    <p className="cabinet-muted">
                      {formatWhen(entry.at)}
                      {entry.listingKind === 'team' ? ' · команда' : ' · студент'} · анкеты уже нет в каталоге
                    </p>
                  </div>
                )}
              </li>
            )
          })}
        </ul>
      ) : (
        <div className="empty-state">
          <h3>{emptyTitle}</h3>
          <p>{emptyText}</p>
          <button className="cta" type="button" onClick={onCatalog}>
            К каталогу
          </button>
        </div>
      )}
      <p className="cabinet-note">{note}</p>
    </>
  )
}
