export type DashboardStat = {
  name: string
  users_count: number
}

export class DashboardApiError extends Error {
  status: number

  constructor(message: string, status: number) {
    super(message)
    this.name = 'DashboardApiError'
    this.status = status
  }
}

const API_BASE = import.meta.env.VITE_API_URL ?? 'http://127.0.0.1:8000'

function isDashboardStats(value: unknown): value is DashboardStat[] {
  return (
    Array.isArray(value) &&
    value.every(
      (item: unknown) =>
        typeof item === 'object' &&
        item !== null &&
        'name' in item &&
        typeof item.name === 'string' &&
        'users_count' in item &&
        typeof item.users_count === 'number' &&
        Number.isInteger(item.users_count) &&
        item.users_count >= 0,
    )
  )
}

async function fetchStats(path: string, token: string, signal: AbortSignal): Promise<DashboardStat[]> {
  let response: Response
  try {
    response = await fetch(`${API_BASE}/dashboard/${path}`, {
      headers: { Authorization: `Bearer ${token}` },
      signal,
    })
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw error
    throw new DashboardApiError('Не удалось связаться с API. Проверь, что сервер запущен.', 0)
  }

  if (!response.ok) {
    if (response.status === 401) {
      throw new DashboardApiError('Сессия истекла. Войди в аккаунт снова.', response.status)
    }
    if (response.status === 403) {
      throw new DashboardApiError('У аккаунта нет прав администратора.', response.status)
    }
    throw new DashboardApiError('Сервер не смог загрузить статистику.', response.status)
  }

  let payload: unknown
  try {
    payload = await response.json()
  } catch {
    throw new DashboardApiError('API вернул некорректный ответ.', response.status)
  }

  if (!isDashboardStats(payload)) {
    throw new DashboardApiError('Формат статистики от API не распознан.', response.status)
  }
  return payload
}

export function fetchDashboardCategories(
  token: string,
  signal: AbortSignal,
): Promise<DashboardStat[]> {
  return fetchStats('category', token, signal)
}

export function fetchDashboardCategory(
  token: string,
  category: string,
  signal: AbortSignal,
): Promise<DashboardStat[]> {
  return fetchStats(encodeURIComponent(category), token, signal)
}
