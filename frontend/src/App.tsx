import { useEffect, useMemo, useState } from 'react'
import {
  AuthApiError,
  clearSession,
  deleteUser,
  fetchCurrentUser,
  getStoredDisplayName,
  getStoredToken,
  updateUserTelegram,
  type AuthUser,
} from './api/auth'
import {
  createListing,
  deleteListing,
  fetchListings,
  fetchUserListings,
  ListingApiError,
  updateListing,
} from './api/listings'
import { AuthDialog } from './components/AuthDialog'
import { CreateListingModal, type CreateListingPayload } from './components/CreateListingModal'
import { Header } from './components/Header'
import { ToastRegion } from './components/ToastRegion'
import {
  clearUserId,
  loadActivity,
  loadSavedIds,
  recordActivity,
  saveSavedIds,
  saveUserId,
  type CabinetActivity,
} from './localStore'
import { CabinetPage, type CabinetTab } from './pages/CabinetPage'
import { DashboardPage } from './pages/DashboardPage'
import { DiscoverPage } from './pages/DiscoverPage'
import type { DiscoverView, FiltersState, Listing, ToastMessage } from './types'

const emptyFilters: FiltersState = {
  search: '',
  stacks: [],
  university: '',
  format: '',
  sort: 'newest',
}

function matchesListing(item: Listing, view: DiscoverView, filters: FiltersState) {
  const expectedKind = view === 'people' ? 'person' : 'team'
  if (item.kind !== expectedKind) return false
  if (filters.university && item.university !== filters.university) return false
  if (filters.format && item.format !== filters.format) return false
  if (
    filters.stacks.length &&
    !item.skills.some((skill) =>
      filters.stacks.some((selected) => skill.toLowerCase().includes(selected.toLowerCase())),
    )
  ) {
    return false
  }

  const query = filters.search.trim().toLowerCase()
  if (query) {
    const searchable = [
      item.name,
      item.role,
      item.university,
      item.course,
      item.description,
      item.githubUrl ?? '',
      ...item.skills,
    ]
      .join(' ')
      .toLowerCase()
    if (!searchable.includes(query)) return false
  }

  return true
}

type CatalogLoadState = 'loading' | 'ready' | 'error'
type AppScreen = 'catalog' | 'cabinet' | 'dashboard'

function App() {
  const [view, setView] = useState<DiscoverView>('teams')
  const [screen, setScreen] = useState<AppScreen>('catalog')
  const [cabinetTab, setCabinetTab] = useState<CabinetTab>('home')
  const [filters, setFilters] = useState<FiltersState>(emptyFilters)
  const [savedIds, setSavedIds] = useState<Set<string>>(() => loadSavedIds())
  const [modalOpen, setModalOpen] = useState(false)
  const [editListing, setEditListing] = useState<Listing | null>(null)
  const [authMode, setAuthMode] = useState<'login' | 'register' | null>(null)
  const [loginName, setLoginName] = useState<string | null>(() => getStoredDisplayName())
  const [me, setMe] = useState<AuthUser | null>(null)
  const [activity, setActivity] = useState<CabinetActivity[]>([])
  const [toasts, setToasts] = useState<ToastMessage[]>([])
  const [listings, setListings] = useState<Listing[]>([])
  const [catalogState, setCatalogState] = useState<CatalogLoadState>('loading')
  const [catalogError, setCatalogError] = useState<string | null>(null)
  const [myListings, setMyListings] = useState<Listing[]>([])
  const [myListingsState, setMyListingsState] = useState<CatalogLoadState>('ready')
  const [myListingsError, setMyListingsError] = useState<string | null>(null)

  useEffect(() => {
    const token = getStoredToken()
    if (!token) return
    fetchCurrentUser(token)
      .then((user) => {
        setMe(user)
        setLoginName(user.full_name)
        saveUserId(user.id)
        setActivity(loadActivity(user.id))
      })
      .catch(() => {
        clearSession()
        clearUserId()
        setLoginName(null)
        setMe(null)
      })
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    setCatalogState('loading')
    setCatalogError(null)
    fetchListings(controller.signal)
      .then((items) => {
        setListings(items)
        setCatalogState('ready')
      })
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === 'AbortError') return
        setCatalogState('error')
        setCatalogError('Не удалось загрузить анкеты. Проверь, что API запущен на порту 8000.')
        setListings([])
      })
    return () => controller.abort()
  }, [])

  useEffect(() => {
    if (screen !== 'cabinet' || !me) return
    const controller = new AbortController()
    setMyListingsState('loading')
    setMyListingsError(null)
    fetchUserListings(me.id, controller.signal)
      .then((items) => {
        setMyListings(items)
        setMyListingsState('ready')
      })
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === 'AbortError') return
        setMyListingsState('error')
        setMyListingsError('Не удалось загрузить твои анкеты.')
        setMyListings([])
      })
    return () => controller.abort()
  }, [screen, me])

  function showToast(title: string, message: string) {
    const id = Date.now() + Math.random()
    setToasts((current) => [...current, { id, title, message }])
    window.setTimeout(() => {
      setToasts((current) => current.filter((toast) => toast.id !== id))
    }, 4200)
  }

  const visibleListings = useMemo(() => {
    const filtered = listings.filter((item) => matchesListing(item, view, filters))
    if (filters.sort === 'experience') {
      return [...filtered].sort((a, b) => b.experience - a.experience)
    }
    if (filters.sort === 'name') {
      return [...filtered].sort((a, b) => a.name.localeCompare(b.name, 'ru'))
    }
    return [...filtered].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    )
  }, [listings, view, filters])

  const savedListings = useMemo(
    () => listings.filter((item) => savedIds.has(item.id)),
    [listings, savedIds],
  )
  const dashboardToken = screen === 'dashboard' ? getStoredToken() : null

  function handleSave(id: string) {
    const alreadySaved = savedIds.has(id)
    setSavedIds((current) => {
      const next = new Set(current)
      if (alreadySaved) next.delete(id)
      else next.add(id)
      saveSavedIds(next)
      return next
    })
    showToast(
      alreadySaved ? 'Убрано из сохранённых' : 'Анкета сохранена',
      alreadySaved ? 'Эта анкета больше не в избранном.' : 'Она в кабинете, в разделе «Сохранённое».',
    )
  }

  function handleContact(item: Listing) {
    const action = item.kind === 'team' ? 'Откликнуться' : 'Позвать в команду'
    if (me) {
      setActivity(
        recordActivity(me.id, {
          listingId: item.id,
          listingName: item.name,
          listingKind: item.kind,
          action: item.kind === 'team' ? 'apply' : 'invite',
          at: new Date().toISOString(),
        }),
      )
    }
    showToast(action, `В рабочей версии «${action}» откроет сообщение для ${item.name}.`)
  }

  function openCreate() {
    if (!getStoredToken()) {
      setAuthMode('login')
      showToast('Нужен вход', 'Войди или зарегистрируйся, затем опубликуй анкету.')
      return
    }
    setModalOpen(true)
  }

  async function handleCreateSubmit(payload: CreateListingPayload) {
    const token = getStoredToken()
    if (!token) {
      setModalOpen(false)
      setAuthMode('login')
      showToast('Нужен вход', 'Войди или зарегистрируйся, затем опубликуй анкету.')
      throw new ListingApiError('Нужен вход.', 401)
    }

    try {
      await createListing(token, payload)
    } catch (caught) {
      if (caught instanceof ListingApiError && caught.status === 401) {
        clearSession()
        clearUserId()
        setLoginName(null)
        setMe(null)
        setModalOpen(false)
        setAuthMode('login')
        showToast('Сессия истекла', caught.message)
      }
      throw caught
    }

    const items = await fetchListings()
    setListings(items)
    setCatalogState('ready')
    if (me) {
      try {
        setMyListings(await fetchUserListings(me.id))
      } catch {
        /* каталог уже обновлён */
      }
    }
    setModalOpen(false)
    setView(payload.kind === 'team' ? 'teams' : 'people')
    showToast('Анкета опубликована', 'Она уже в каталоге и в кабинете.')
  }

  function openEdit(item: Listing) {
    if (!getStoredToken()) {
      setAuthMode('login')
      showToast('Нужен вход', 'Войди, чтобы редактировать анкету.')
      return
    }
    setEditListing(item)
  }

  async function handleEditSubmit(payload: CreateListingPayload) {
    const token = getStoredToken()
    if (!token || !editListing) {
      setEditListing(null)
      setAuthMode('login')
      showToast('Нужен вход', 'Войди, чтобы редактировать анкету.')
      throw new ListingApiError('Нужен вход.', 401)
    }

    try {
      await updateListing(token, editListing.id, payload)
    } catch (caught) {
      if (caught instanceof ListingApiError && caught.status === 401) {
        clearSession()
        clearUserId()
        setLoginName(null)
        setMe(null)
        setEditListing(null)
        setAuthMode('login')
        showToast('Сессия истекла', caught.message)
      }
      throw caught
    }

    const items = await fetchListings()
    setListings(items)
    setCatalogState('ready')
    if (me) {
      try {
        const [fresh, freshMe] = await Promise.all([
          fetchUserListings(me.id),
          fetchCurrentUser(token),
        ])
        setMyListings(fresh)
        setMe(freshMe)
        setLoginName(freshMe.full_name)
        saveUserId(freshMe.id)
      } catch {
        /* каталог уже обновлён */
      }
    }
    setEditListing(null)
    showToast('Изменения сохранены', 'Карточка обновилась в каталоге и кабинете.')
  }

  async function handleDelete(item: Listing): Promise<boolean> {
    const token = getStoredToken()
    if (!token) {
      setAuthMode('login')
      showToast('Нужен вход', 'Войди, чтобы удалить анкету.')
      return false
    }

    const confirmed = window.confirm(
      me?.is_admin
        ? `Удалить анкету пользователя «${item.name}»? Это действие нельзя отменить.`
        : 'Вы точно уверены, что хотите удалить анкету? Это действие нельзя отменить.',
    )
    if (!confirmed) return false

    try {
      await deleteListing(token, item.id)
    } catch (caught) {
      if (caught instanceof ListingApiError && caught.status === 401) {
        clearSession()
        clearUserId()
        setLoginName(null)
        setMe(null)
        setAuthMode('login')
        showToast('Сессия истекла', caught.message)
        return false
      }
      showToast(
        'Не удалось удалить',
        caught instanceof Error ? caught.message : 'Попробуй ещё раз.',
      )
      return false
    }

    try {
      const items = await fetchListings()
      setListings(items)
      setCatalogState('ready')
      if (me) setMyListings(await fetchUserListings(me.id))
    } catch {
      /* карточка уже удалена */
    }
    showToast('Анкета удалена', 'Она больше не показывается в каталоге и кабинете.')
    return true
  }

  async function handleDeleteUser(item: Listing) {
    const token = getStoredToken()
    if (!token || !me?.is_admin) {
      showToast('Нет доступа', 'Для удаления пользователя нужна учётная запись администратора.')
      return
    }

    const isSelf = item.authorId === me.id
    const confirmed = window.confirm(
      `Удалить пользователя «${item.name}» и все его анкеты? Это действие нельзя отменить.${
        isSelf ? '\nВы также выйдете из своей учётной записи.' : ''
      }`,
    )
    if (!confirmed) return

    try {
      await deleteUser(token, item.authorId)
    } catch (caught) {
      if (caught instanceof AuthApiError && caught.status === 401) {
        clearSession()
        clearUserId()
        setLoginName(null)
        setMe(null)
        setScreen('catalog')
        setAuthMode('login')
        showToast('Сессия истекла', caught.message)
        return
      }
      showToast(
        'Не удалось удалить пользователя',
        caught instanceof Error ? caught.message : 'Попробуй ещё раз.',
      )
      return
    }

    setListings((current) => current.filter((listing) => listing.authorId !== item.authorId))
    if (isSelf) {
      clearSession()
      clearUserId()
      setLoginName(null)
      setMe(null)
      setMyListings([])
      setScreen('catalog')
    }

    try {
      const items = await fetchListings()
      setListings(items)
      setCatalogState('ready')
      setCatalogError(null)
    } catch {
      showToast('Пользователь удалён', 'Каталог скрыт локально, но не удалось обновить его с сервера.')
      return
    }
    showToast('Пользователь удалён', 'Его аккаунт и анкеты удалены.')
  }

  async function handleUpdateTelegram(telegram: string | null) {
    const token = getStoredToken()
    if (!token || !me) {
      throw new AuthApiError('Войди снова, чтобы изменить профиль.', 401)
    }

    try {
      const updatedUser = await updateUserTelegram(token, me.id, telegram)
      setMe(updatedUser)
      showToast('Профиль обновлён', 'Telegram сохранён.')
    } catch (caught) {
      if (caught instanceof AuthApiError && caught.status === 401) {
        clearSession()
        clearUserId()
        setLoginName(null)
        setMe(null)
        setScreen('catalog')
        setAuthMode('login')
      }
      throw caught
    }
  }

  return (
    <>
      <Header
        view={view}
        screen={screen}
        login={loginName}
        isAdmin={me?.is_admin ?? false}
        onViewChange={(next) => {
          setView(next)
          setScreen('catalog')
        }}
        onLogin={() => setAuthMode('login')}
        onRegister={() => setAuthMode('register')}
        onLogout={() => {
          clearSession()
          clearUserId()
          setLoginName(null)
          setMe(null)
          setActivity([])
          setMyListings([])
          setScreen('catalog')
        }}
        onCreate={openCreate}
        onCatalog={() => setScreen('catalog')}
        onCabinet={() => {
          if (!getStoredToken()) {
            setAuthMode('login')
            return
          }
          setScreen('cabinet')
          window.scrollTo(0, 0)
        }}
        onDashboard={() => {
          if (!me?.is_admin || !getStoredToken()) return
          setScreen('dashboard')
          window.scrollTo(0, 0)
        }}
      />

      <main id="top">
        {screen === 'dashboard' && me?.is_admin && dashboardToken ? (
          <DashboardPage token={dashboardToken} />
        ) : screen === 'cabinet' && me ? (
          <CabinetPage
            me={me}
            tab={cabinetTab}
            myListings={myListings}
            savedListings={savedListings}
            catalog={listings}
            activity={activity}
            loading={myListingsState === 'loading'}
            loadError={myListingsState === 'error' ? myListingsError : null}
            savedIds={savedIds}
            onTabChange={setCabinetTab}
            onSave={handleSave}
            onContact={handleContact}
            onCatalog={() => setScreen('catalog')}
            onCreate={openCreate}
            onEdit={openEdit}
            onDelete={handleDelete}
            onUpdateTelegram={handleUpdateTelegram}
          />
        ) : (
          <DiscoverPage
            view={view}
            filters={filters}
            listings={visibleListings}
            savedIds={savedIds}
            isAdmin={me?.is_admin ?? false}
            loading={catalogState === 'loading'}
            loadError={catalogState === 'error' ? catalogError : null}
            onFiltersChange={setFilters}
            onResetFilters={() => setFilters(emptyFilters)}
            onSave={handleSave}
            onContact={handleContact}
            onEdit={openEdit}
            onDelete={handleDelete}
            onDeleteUser={handleDeleteUser}
          />
        )}
      </main>

      <AuthDialog
        mode={authMode}
        onClose={() => setAuthMode(null)}
        onSwitch={setAuthMode}
        onSuccess={(user, kind) => {
          setMe(user)
          setLoginName(user.full_name)
          saveUserId(user.id)
          setActivity(loadActivity(user.id))
          setAuthMode(null)
          showToast(
            kind === 'register' ? 'Аккаунт создан' : 'Вход выполнен',
            kind === 'register' ? `${user.full_name}, ты в каталоге под своим именем.` : `Привет, ${user.full_name}.`,
          )
        }}
      />
      <CreateListingModal
        open={modalOpen || editListing !== null}
        defaultName={loginName ?? ''}
        initial={editListing}
        onClose={() => {
          setModalOpen(false)
          setEditListing(null)
        }}
        onSubmit={editListing ? handleEditSubmit : handleCreateSubmit}
      />
      <ToastRegion toasts={toasts} />
    </>
  )
}

export default App
