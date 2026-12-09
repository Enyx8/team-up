import { useState } from 'react'
import { stackIconSrc } from '../data/stackIcons'
import type { AuthUser } from '../api/auth'
import type { CabinetActivity } from '../localStore'
import type { Listing } from '../types'
import {
  ApplyIcon,
  HomeIcon,
  InviteIcon,
  ListingsIcon,
  SavedNavIcon,
  TeamsIcon,
} from '../components/Icons'
import { initialsFromName, ListingCard } from '../components/ListingCard'
import { StackIcon } from '../components/StackIcon'

export type CabinetTab = 'home' | 'listings' | 'teams' | 'applies' | 'invites' | 'saved'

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
  onEdit: (item: Listing) => void
  onDelete: (item: Listing) => Promise<boolean>
}

const NAV: { id: CabinetTab; label: string }[] = [
  { id: 'home', label: 'Обзор' },
  { id: 'listings', label: 'Мои анкеты' },
  { id: 'teams', label: 'Мои команды' },
  { id: 'applies', label: 'Отклики' },
  { id: 'invites', label: 'Приглашения' },
  { id: 'saved', label: 'Сохранённое' },
]

function ruWord(n: number, one: string, few: string, many: string) {
  const n10 = n % 10
  const n100 = n % 100
  if (n10 === 1 && n100 !== 11) return one
  if (n10 >= 2 && n10 <= 4 && (n100 < 12 || n100 > 14)) return few
  return many
}

function formatWhen(iso: string) {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  const now = new Date()
  if (date.toDateString() === now.toDateString()) return 'сегодня'
  return date.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' })
}

function findListing(id: string, pools: Listing[][]) {
  for (const pool of pools) {
    const found = pool.find((item) => item.id === id)
    if (found) return found
  }
  return null
}

function universityLabel(listings: Listing[]) {
  const fromListing = listings.find((item) => item.university && item.university !== '—')?.university
  return fromListing ?? 'Вуз не указан'
}

function courseLabel(me: AuthUser) {
  return me.course != null ? `${me.course} курс` : 'Курс не указан'
}

function roleLabel(listings: Listing[]) {
  const person = listings.find((item) => item.kind === 'person' && item.role)
  return person?.role ?? listings.find((item) => item.role)?.role ?? 'Роль не указана'
}

function uniqueSkills(listings: Listing[]) {
  const seen = new Set<string>()
  const skills: string[] = []
  for (const listing of listings) {
    for (const skill of listing.skills) {
      if (seen.has(skill)) continue
      seen.add(skill)
      skills.push(skill)
    }
  }
  return skills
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
  onEdit,
  onDelete,
}: CabinetPageProps) {
  const [savedKind, setSavedKind] = useState<'teams' | 'people'>('teams')
  const [peek, setPeek] = useState<Listing | null>(null)

  async function requestDelete(item: Listing) {
    const deleted = await onDelete(item)
    if (deleted) setPeek(null)
  }
  const personListings = myListings.filter((item) => item.kind === 'person')
  const teamListings = myListings.filter((item) => item.kind === 'team')
  const applies = activity.filter((item) => item.action === 'apply')
  const invites = activity.filter((item) => item.action === 'invite')
  const university = universityLabel(myListings)
  const course = courseLabel(me)
  const role = roleLabel(myListings)
  const skills = uniqueSkills(myListings)
  const savedTeams = savedListings.filter((item) => item.kind === 'team')
  const savedPeople = savedListings.filter((item) => item.kind === 'person')
  const peekIsMine = peek ? myListings.some((item) => item.id === peek.id) : false
  const faceStyle = me.avatar_color ? { background: me.avatar_color } : undefined

  return (
    <div className="cabinet-shell">
      <aside className="cabinet-side">
        <nav className="cabinet-nav" aria-label="Разделы кабинета">
          {NAV.map((item) => (
            <button
              key={item.id}
              type="button"
              aria-current={tab === item.id ? 'page' : undefined}
              onClick={() => onTabChange(item.id)}
            >
              <NavGlyph id={item.id} />
              {item.label}
            </button>
          ))}
        </nav>
      </aside>

      <div className="cabinet-main">
        {tab === 'home' ? (
          <section className="cabinet-board" aria-labelledby="cabinet-home-title">
            <h1 id="cabinet-home-title" className="visually-hidden">
              Обзор кабинета
            </h1>
            <article className="cabinet-panel cabinet-hero">
              <span className="cabinet-face" style={faceStyle} aria-hidden="true">
                {initialsFromName(me.full_name)}
              </span>
              <div className="cabinet-who">
                <h2>{me.full_name}</h2>
                <p>
                  {university} · {course} · {role}
                </p>
              </div>
              <div className="cabinet-stats">
                <p>
                  <strong>{myListings.length}</strong>
                  {ruWord(myListings.length, 'анкета', 'анкеты', 'анкет')}
                </p>
                <p>
                  <strong>{applies.length}</strong>
                  {ruWord(applies.length, 'отклик', 'отклика', 'откликов')}
                </p>
                <p>
                  <strong>{invites.length}</strong>
                  {ruWord(invites.length, 'приглашение', 'приглашения', 'приглашений')}
                </p>
                <p>
                  <strong>{savedListings.length}</strong>
                  {ruWord(savedListings.length, 'закладка', 'закладки', 'закладок')}
                </p>
              </div>
            </article>

            <div className="cabinet-split">
              <article className="cabinet-panel">
                <h2>Мои анкеты</h2>
                {personListings.length ? (
                  personListings.map((item) => (
                    <ListingMini
                      key={item.id}
                      item={item}
                      onOpen={setPeek}
                      onEdit={onEdit}
                      onDelete={requestDelete}
                    />
                  ))
                ) : (
                  <EmptyLine
                    text="Своей анкеты пока нет. Опубликуй себя — карточка сразу попадёт в каталог."
                    action="Создать анкету"
                    onAction={onCreate}
                  />
                )}
              </article>
              <article className="cabinet-panel">
                <h2>Последние действия</h2>
                <div className="cabinet-feed">
                  {applies.slice(0, 3).map((entry) => (
                    <p key={`${entry.action}-${entry.listingId}`}>
                      Отклик на команду «{entry.listingName}»
                      <time>{formatWhen(entry.at)}</time>
                    </p>
                  ))}
                  {invites.slice(0, 2).map((entry) => (
                    <p key={`${entry.action}-${entry.listingId}`}>
                      Ты позвал «{entry.listingName}»
                      <time>{formatWhen(entry.at)}</time>
                    </p>
                  ))}
                  {!applies.length && !invites.length ? <p>Пока нет откликов и приглашений</p> : null}
                  <p>Входящих приглашений нет</p>
                </div>
              </article>
            </div>

            <article className="cabinet-panel">
              <h2>Стек из анкеты</h2>
              {skills.length ? (
                <div className="cabinet-stack-board">
                  {skills.map((skill) => (
                    <img key={skill} src={stackIconSrc(skill)} alt={skill} />
                  ))}
                </div>
              ) : (
                <p className="cabinet-empty">Стек появится, когда опубликуешь анкету.</p>
              )}
            </article>
          </section>
        ) : null}

        {tab === 'listings' ? (
          <section className="cabinet-board" aria-labelledby="cabinet-listings-title">
            <article className="cabinet-panel">
              <h2 id="cabinet-listings-title">Мои анкеты</h2>
              {loadError ? (
                <EmptyLine text={loadError} />
              ) : loading ? (
                <p className="cabinet-empty">Загружаем твои анкеты…</p>
              ) : personListings.length ? (
                personListings.map((item) => (
                  <ListingMini
                    key={item.id}
                    item={item}
                    onOpen={setPeek}
                    onEdit={onEdit}
                    onDelete={requestDelete}
                  />
                ))
              ) : (
                <EmptyLine
                  text="У тебя ещё нет анкеты. Опубликуй себя — карточка сразу попадёт в каталог."
                  action="Создать анкету"
                  onAction={onCreate}
                />
              )}
            </article>
          </section>
        ) : null}

        {tab === 'teams' ? (
          <section className="cabinet-board" aria-labelledby="cabinet-teams-title">
            <article className="cabinet-panel">
              <h2 id="cabinet-teams-title">Мои команды</h2>
              {loadError ? (
                <EmptyLine text={loadError} />
              ) : loading ? (
                <p className="cabinet-empty">Загружаем команды…</p>
              ) : teamListings.length ? (
                teamListings.map((item) => (
                  <ListingMini
                    key={item.id}
                    item={item}
                    onOpen={setPeek}
                    onEdit={onEdit}
                    onDelete={requestDelete}
                  />
                ))
              ) : (
                <EmptyLine
                  text="Нет запроса команды. Опубликуй «ищу людей» — анкета появится здесь и в каталоге."
                  action="Создать анкету"
                  onAction={onCreate}
                />
              )}
            </article>
          </section>
        ) : null}

        {tab === 'applies' ? (
          <section className="cabinet-board" aria-labelledby="cabinet-applies-title">
            <article className="cabinet-panel">
              <h2 id="cabinet-applies-title">Отклики</h2>
              <p className="cabinet-meta">Команды, которым ты нажал «Откликнуться».</p>
              {applies.length ? (
                <div className="cabinet-lane">
                  {applies.map((entry) => {
                    const listing = findListing(entry.listingId, [catalog, myListings])
                    return (
                      <Ticket
                        key={`${entry.action}-${entry.listingId}`}
                        kind="apply"
                        title={listing?.role ?? entry.listingName}
                        cap={`${listing ? 'Ищут в команду' : 'Команда'} · ${listing?.format ?? ''}`}
                        who={
                          listing
                            ? `${listing.name} · ${listing.university}`
                            : `${entry.listingName} · анкеты уже нет в каталоге`
                        }
                        status="Отправлено"
                        onOpen={listing ? () => setPeek(listing) : undefined}
                      />
                    )
                  })}
                </div>
              ) : (
                <EmptyLine
                  text="Нажми «Откликнуться» на карточке команды в каталоге. Список живёт на этом компьютере: на сервер заявки ещё не уходят."
                  action="К каталогу"
                  onAction={onCatalog}
                />
              )}
            </article>
          </section>
        ) : null}

        {tab === 'invites' ? (
          <section className="cabinet-board" aria-labelledby="cabinet-invites-title">
            <article className="cabinet-panel">
              <h2 id="cabinet-invites-title">Приглашения</h2>
              <p className="cabinet-meta">Тебя позвали в команду. Можно принять или отказаться.</p>
              <EmptyLine
                text="Входящих приглашений нет. Они появятся здесь, когда заявки начнут ходить через API."
                action="К каталогу"
                onAction={onCatalog}
              />
              {invites.length ? (
                <>
                  <p className="cabinet-meta">Кого ты позвал — пока только пометка на этом компьютере.</p>
                  <div className="cabinet-lane">
                    {invites.map((entry) => {
                      const listing = findListing(entry.listingId, [catalog, myListings])
                      return (
                        <Ticket
                          key={`${entry.action}-${entry.listingId}`}
                          kind="invite"
                          title={listing?.name ?? entry.listingName}
                          cap={listing ? `Студент · ${listing.format}` : 'Студент'}
                          who={
                            listing
                              ? `Ты позвал как ${listing.role}`
                              : `${entry.listingName} · анкеты уже нет в каталоге`
                          }
                          status="Отправлено"
                          onOpen={listing ? () => setPeek(listing) : undefined}
                        />
                      )
                    })}
                  </div>
                </>
              ) : null}
            </article>
          </section>
        ) : null}

        {tab === 'saved' ? (
          <section className="cabinet-board" aria-labelledby="cabinet-saved-title">
            <article className="cabinet-panel">
              <h2 id="cabinet-saved-title">Сохранённое</h2>
              <div className="seg" role="group" aria-label="Что показать">
                <button
                  type="button"
                  aria-pressed={savedKind === 'teams'}
                  onClick={() => setSavedKind('teams')}
                >
                  Команды
                </button>
                <button
                  type="button"
                  aria-pressed={savedKind === 'people'}
                  onClick={() => setSavedKind('people')}
                >
                  Анкеты
                </button>
              </div>
              {savedKind === 'teams' ? (
                savedTeams.length ? (
                  <div className="cabinet-saved-list">
                    {savedTeams.map((item) => (
                      <ListingMini key={item.id} item={item} onOpen={setPeek} saved />
                    ))}
                  </div>
                ) : (
                  <EmptyLine
                    text="Закладка на карточке команды в каталоге появится здесь."
                    action="К каталогу"
                    onAction={onCatalog}
                  />
                )
              ) : savedPeople.length ? (
                <div className="cabinet-saved-list">
                  {savedPeople.map((item) => (
                    <ListingMini key={item.id} item={item} onOpen={setPeek} saved />
                  ))}
                </div>
              ) : (
                <EmptyLine
                  text="Закладка на карточке студента в каталоге появится здесь."
                  action="К каталогу"
                  onAction={onCatalog}
                />
              )}
            </article>
          </section>
        ) : null}
      </div>

      {peek ? (
        <ListingCard
          item={peek}
          saved={savedIds.has(peek.id)}
          showContact={!peekIsMine}
          onEdit={peekIsMine ? onEdit : undefined}
          onDelete={peekIsMine ? requestDelete : undefined}
          surface="dialog"
          onSave={onSave}
          onContact={onContact}
          onDialogClose={() => setPeek(null)}
        />
      ) : null}
    </div>
  )
}

function NavGlyph({ id }: { id: CabinetTab }) {
  if (id === 'home') return <HomeIcon />
  if (id === 'listings') return <ListingsIcon />
  if (id === 'teams') return <TeamsIcon />
  if (id === 'applies') {
    return (
      <span className="cabinet-nav-pic apply" aria-hidden="true">
        <ApplyIcon />
      </span>
    )
  }
  if (id === 'invites') {
    return (
      <span className="cabinet-nav-pic invite" aria-hidden="true">
        <InviteIcon />
      </span>
    )
  }
  return <SavedNavIcon />
}

function ListingMini({
  item,
  onOpen,
  onEdit,
  onDelete,
  saved,
}: {
  item: Listing
  onOpen: (item: Listing) => void
  onEdit?: (item: Listing) => void
  onDelete?: (item: Listing) => void
  saved?: boolean
}) {
  const isTeam = item.kind === 'team'
  const title = isTeam ? item.role || item.name : item.name
  const meta = saved
    ? isTeam
      ? `${item.name} · ${item.university} · закладка команды`
      : `${item.role} · ${item.university} · закладка анкеты`
    : isTeam
      ? `Ищут ${item.role} · ${item.university} · ты автор`
      : `${item.role} · ${item.format}`
  return (
    <article className={`cabinet-mini ${isTeam ? 'team' : 'person'}`}>
      <button className="cabinet-mini-open" type="button" onClick={() => onOpen(item)}>
        <h3>{title}</h3>
        <p className="cabinet-meta">{meta}</p>
        {item.skills.length ? (
          <div className="cabinet-chips">
            {item.skills.slice(0, 4).map((skill) => (
              <span key={skill}>
                <StackIcon name={skill} />
                {skill}
              </span>
            ))}
          </div>
        ) : null}
      </button>
      {onEdit || onDelete ? (
        <div className="cabinet-mini-actions">
          {onEdit ? (
            <button className="ghost cabinet-mini-edit" type="button" onClick={() => onEdit(item)}>
              Редактировать
            </button>
          ) : null}
          {onDelete ? (
            <button className="cabinet-mini-delete" type="button" onClick={() => onDelete(item)}>
              Удалить
            </button>
          ) : null}
        </div>
      ) : null}
    </article>
  )
}

function Ticket({
  kind,
  title,
  cap,
  who,
  status,
  onOpen,
}: {
  kind: 'apply' | 'invite'
  title: string
  cap: string
  who: string
  status: string
  onOpen?: () => void
}) {
  return (
    <article className={`cabinet-ticket ${kind}`}>
      <div className="cabinet-ticket-cap">
        <h3>{title}</h3>
        <p>{cap}</p>
      </div>
      <div className="cabinet-ticket-body">
        <div>
          <p className="cabinet-who-line">{who}</p>
          <span className="cabinet-chip-status">{status}</span>
        </div>
        {onOpen ? (
          <div className="cabinet-row-actions">
            <button className="ghost" type="button" onClick={onOpen}>
              Открыть
            </button>
          </div>
        ) : null}
      </div>
    </article>
  )
}

function EmptyLine({
  text,
  action,
  onAction,
}: {
  text: string
  action?: string
  onAction?: () => void
}) {
  return (
    <div className="cabinet-empty-block">
      <p className="cabinet-empty">{text}</p>
      {action && onAction ? (
        <button className="cta" type="button" onClick={onAction}>
          {action}
        </button>
      ) : null}
    </div>
  )
}
