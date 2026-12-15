import { useEffect, useState } from 'react'
import {
  fetchDashboardCategories,
  fetchDashboardCategory,
  type DashboardStat,
} from '../api/dashboard'

type DashboardPageProps = {
  token: string
}

type LoadState = 'loading' | 'ready' | 'error'

const numberFormat = new Intl.NumberFormat('ru-RU')

function StatRows({
  items,
  maxCount,
}: {
  items: DashboardStat[]
  maxCount: number
}) {
  return (
    <ol className="dashboard-stat-list">
      {items.map((item) => (
        <li className="dashboard-stat-row" key={item.name}>
          <div className="dashboard-stat-heading">
            <span>{item.name}</span>
            <strong>{numberFormat.format(item.users_count)}</strong>
          </div>
          <span className="dashboard-stat-track" aria-hidden="true">
            <span
              className="dashboard-stat-fill"
              style={{ width: `${maxCount ? (item.users_count / maxCount) * 100 : 0}%` }}
            />
          </span>
        </li>
      ))}
    </ol>
  )
}

export function DashboardPage({ token }: DashboardPageProps) {
  const [categories, setCategories] = useState<DashboardStat[]>([])
  const [categoriesState, setCategoriesState] = useState<LoadState>('loading')
  const [categoriesError, setCategoriesError] = useState<string | null>(null)
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null)
  const [skills, setSkills] = useState<DashboardStat[]>([])
  const [skillsState, setSkillsState] = useState<LoadState>('ready')
  const [skillsError, setSkillsError] = useState<string | null>(null)
  const [refreshKey, setRefreshKey] = useState(0)

  useEffect(() => {
    const controller = new AbortController()

    fetchDashboardCategories(token, controller.signal)
      .then((items) => {
        setCategories(items)
        setCategoriesState('ready')
      })
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === 'AbortError') return
        setCategoriesError(
          error instanceof Error ? error.message : 'Не удалось загрузить категории.',
        )
        setCategoriesState('error')
      })

    return () => controller.abort()
  }, [token, refreshKey])

  useEffect(() => {
    if (!selectedCategory) return

    const controller = new AbortController()

    fetchDashboardCategory(token, selectedCategory, controller.signal)
      .then((items) => {
        setSkills(items)
        setSkillsState('ready')
      })
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === 'AbortError') return
        setSkillsError(error instanceof Error ? error.message : 'Не удалось загрузить навыки.')
        setSkillsState('error')
      })

    return () => controller.abort()
  }, [token, selectedCategory, refreshKey])

  const displayedItems = selectedCategory ? skills : categories
  const maxCount = displayedItems.reduce(
    (largest, item) => Math.max(largest, item.users_count),
    0,
  )
  const currentState = selectedCategory ? skillsState : categoriesState
  const currentError = selectedCategory ? skillsError : categoriesError

  function refreshDashboard() {
    if (selectedCategory) {
      setSkillsState('loading')
      setSkillsError(null)
    } else {
      setCategoriesState('loading')
      setCategoriesError(null)
    }
    setRefreshKey((key) => key + 1)
  }

  return (
    <section className="dashboard-page" aria-labelledby="dashboard-title">
      <header className="dashboard-heading">
        <div>
          <p className="dashboard-eyebrow">Панель администратора</p>
          <h1 id="dashboard-title">
            {selectedCategory ? `Навыки: ${selectedCategory}` : 'Статистика навыков'}
          </h1>
          <p className="dashboard-description">
            Показаны связи навыков с профилями из административного API. Это не число анкет.
          </p>
        </div>
        <div className="dashboard-actions">
          {selectedCategory ? (
            <button
              className="ghost"
              type="button"
              onClick={() => {
                setSelectedCategory(null)
                setSkillsState('ready')
                setSkillsError(null)
              }}
            >
              Все категории
            </button>
          ) : null}
          <button
            className="ghost"
            type="button"
            disabled={currentState === 'loading'}
            onClick={refreshDashboard}
          >
            Обновить
          </button>
        </div>
      </header>

      {currentState === 'loading' ? (
        <p className="dashboard-message" role="status">
          Загружаю статистику…
        </p>
      ) : currentError ? (
        <div className="dashboard-message dashboard-error" role="alert">
          <p>{currentError}</p>
          <button className="ghost" type="button" onClick={refreshDashboard}>
            Повторить
          </button>
        </div>
      ) : displayedItems.length === 0 ? (
        <p className="dashboard-message">Пока нет данных для отображения.</p>
      ) : (
        <article className="dashboard-panel">
          <div className="dashboard-panel-heading">
            <h2>{selectedCategory ? 'Навыки в категории' : 'Категории навыков'}</h2>
            <span>{displayedItems.length}</span>
          </div>
          {selectedCategory ? (
            <StatRows items={skills} maxCount={maxCount} />
          ) : (
            <ol className="dashboard-category-list">
              {categories.map((category) => (
                <li key={category.name}>
                  <button
                    className="dashboard-category-button"
                    type="button"
                    onClick={() => {
                      setSkills([])
                      setSkillsState('loading')
                      setSkillsError(null)
                      setSelectedCategory(category.name)
                    }}
                  >
                    <span className="dashboard-category-name">{category.name}</span>
                    <span className="dashboard-category-count">
                      {numberFormat.format(category.users_count)}
                    </span>
                    <span className="dashboard-stat-track" aria-hidden="true">
                      <span
                        className="dashboard-stat-fill"
                        style={{
                          width: `${maxCount ? (category.users_count / maxCount) * 100 : 0}%`,
                        }}
                      />
                    </span>
                  </button>
                </li>
              ))}
            </ol>
          )}
        </article>
      )}
    </section>
  )
}
