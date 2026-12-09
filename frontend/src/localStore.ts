import type { ListingKind } from './types'

const SAVED_KEY = 'dream-team.savedIds'
const USER_ID_KEY = 'dream-team.userId'

export type CabinetActivity = {
  listingId: string
  listingName: string
  listingKind: ListingKind
  action: 'apply' | 'invite'
  at: string
}

export function getStoredUserId(): string | null {
  return window.localStorage.getItem(USER_ID_KEY)
}

export function saveUserId(userId: string) {
  window.localStorage.setItem(USER_ID_KEY, userId)
}

export function clearUserId() {
  window.localStorage.removeItem(USER_ID_KEY)
}

function activityKey(userId: string) {
  return `dream-team.activity.${userId}`
}

export function loadActivity(userId: string): CabinetActivity[] {
  try {
    const raw = window.localStorage.getItem(activityKey(userId))
    if (!raw) return []
    const parsed = JSON.parse(raw) as unknown
    if (!Array.isArray(parsed)) return []
    return parsed.filter(isActivity)
  } catch {
    return []
  }
}

export function recordActivity(userId: string, entry: CabinetActivity): CabinetActivity[] {
  const current = loadActivity(userId).filter(
    (item) => !(item.listingId === entry.listingId && item.action === entry.action),
  )
  const next = [entry, ...current]
  window.localStorage.setItem(activityKey(userId), JSON.stringify(next))
  return next
}

export function loadSavedIds(): Set<string> {
  try {
    const raw = window.localStorage.getItem(SAVED_KEY)
    if (!raw) return new Set()
    const parsed = JSON.parse(raw) as unknown
    if (!Array.isArray(parsed)) return new Set()
    return new Set(parsed.filter((item): item is string => typeof item === 'string'))
  } catch {
    return new Set()
  }
}

export function saveSavedIds(ids: Set<string>) {
  window.localStorage.setItem(SAVED_KEY, JSON.stringify([...ids]))
}

function isActivity(value: unknown): value is CabinetActivity {
  if (!value || typeof value !== 'object') return false
  const item = value as CabinetActivity
  return (
    typeof item.listingId === 'string' &&
    typeof item.listingName === 'string' &&
    (item.listingKind === 'person' || item.listingKind === 'team') &&
    (item.action === 'apply' || item.action === 'invite') &&
    typeof item.at === 'string'
  )
}
