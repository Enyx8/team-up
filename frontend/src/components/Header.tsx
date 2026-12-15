import type { DiscoverView } from '../types'

type AppScreen = 'catalog' | 'cabinet' | 'dashboard'

type HeaderProps = {
  view: DiscoverView
  screen: AppScreen
  login: string | null
  isAdmin: boolean
  onViewChange: (view: DiscoverView) => void
  onLogin: () => void
  onRegister: () => void
  onLogout: () => void
  onCreate: () => void
  onCatalog: () => void
  onCabinet: () => void
  onDashboard: () => void
}

export function Header({
  view,
  screen,
  login,
  isAdmin,
  onViewChange,
  onLogin,
  onRegister,
  onLogout,
  onCreate,
  onCatalog,
  onCabinet,
  onDashboard,
}: HeaderProps) {
  return (
    <header className={screen === 'catalog' ? 'mast' : 'mast is-cabinet'}>
      <div className="mast-body">
        <div className="mast-title">
          <a className="wordmark" href="#discover" aria-label="Dream-Team — к каталогу" onClick={onCatalog}>
            <span className="wordmark-dream">dream</span>
            <span className="wordmark-rule" aria-hidden="true" />
            <span className="wordmark-team">team</span>
          </a>
          <div className="mast-actions">
            {login ? (
              <>
                {isAdmin ? (
                  <button
                    className="account-dashboard"
                    type="button"
                    aria-pressed={screen === 'dashboard'}
                    onClick={onDashboard}
                  >
                    Dashboard
                  </button>
                ) : null}
                <button
                  className="account-cabinet"
                  type="button"
                  aria-pressed={screen === 'cabinet'}
                  onClick={onCabinet}
                >
                  Мой кабинет
                </button>
                <button className="account-register" type="button" onClick={onLogout}>
                  Выйти
                </button>
              </>
            ) : (
              <>
                <button className="account-login" type="button" onClick={onLogin}>
                  <span className="account-icon" aria-hidden="true">
                    <svg width="16" height="16" viewBox="0 0 16 16">
                      <circle cx="8" cy="5.2" r="2.4" fill="currentColor" />
                      <path d="M3.2 13.2c.6-2.2 2.4-3.3 4.8-3.3s4.2 1.1 4.8 3.3" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
                    </svg>
                  </span>
                  Войти
                </button>
                <button className="account-register" type="button" onClick={onRegister}>
                  Зарегистрироваться
                </button>
              </>
            )}
            <button className="cta" type="button" onClick={onCreate}>
              Создать анкету
              <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
                <path d="M3 8h10M9 4l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          </div>
        </div>
        {screen === 'catalog' ? (
          <nav className="mast-nav" aria-label="Кого искать">
            <button
              className="view-teams"
              type="button"
              aria-pressed={view === 'teams'}
              onClick={() => onViewChange('teams')}
            >
              Найти команду
            </button>
            <button
              className="view-people"
              type="button"
              aria-pressed={view === 'people'}
              onClick={() => onViewChange('people')}
            >
              Ищу людей
            </button>
          </nav>
        ) : null}
      </div>
    </header>
  )
}
