import type { CreateDriverInput, Driver, Overview } from '../types'

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const headers = new Headers(init?.headers)
  headers.set('Accept', 'application/json')
  if (init?.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }

  const response = await fetch(path, {
    ...init,
    headers,
  })

  if (!response.ok) {
    const body = await response.text()
    let message = body || response.statusText
    try {
      const problem = JSON.parse(body) as { detail?: unknown; title?: unknown }
      if (typeof problem.detail === 'string') message = problem.detail
      else if (typeof problem.title === 'string') message = problem.title
    } catch {
      // Keep the response body as the error when it is not JSON.
    }
    throw new Error(message || `Request failed (${response.status})`)
  }

  // 204 : pas de corps
  return (response.status === 204 ? undefined : await response.json()) as T
}

export const getOverview = () => request<Overview>('/api/admin/overview')

export const createDriver = (driver: CreateDriverInput) =>
  request<Driver>('/api/admin/drivers', {
    method: 'POST',
    body: JSON.stringify(driver),
  })

export const setDriverBlocked = (id: number, blocked: boolean) =>
  request<Driver>(`/api/admin/drivers/${id}/block`, {
    method: 'PATCH',
    body: JSON.stringify({ blocked }),
  })

export const setBadgeActive = (id: number, active: boolean) =>
  request<Driver>(`/api/admin/drivers/${id}/badge`, {
    method: 'PATCH',
    body: JSON.stringify({ active }),
  })

/** Ressources modifiables depuis la console. */
export type Resource = 'drivers' | 'stations' | 'chargers'

export const updateResource = (resource: Resource, id: number | string, body: Record<string, unknown>) =>
  request<unknown>(`/api/admin/${resource}/${encodeURIComponent(id)}`, { method: 'PATCH', body: JSON.stringify(body) })

export const deleteResource = (resource: Resource, id: number | string) =>
  request<void>(`/api/admin/${resource}/${encodeURIComponent(id)}`, { method: 'DELETE' })
