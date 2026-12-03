import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { DriversPage } from './DriversPage'

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })

function driver(id: number, name: string, badgeId: string, blocked = false) {
  return {
    id, name, badgeId, blocked, badgeActive: true,
    email: `${id}@voltpark.tn`, phoneNumber: null, createdAt: '2026-12-01T10:00:00Z',
  }
}

const overview = {
  drivers: [driver(2, 'Leila Hamdi', 'TAG-002'), driver(4, 'Nour Chaabane', 'TAG-004', true)],
  stations: [], sessions: [], invoices: [], stationInvoices: [],
  metrics: { driverCount: 2, stationCount: 0, sessionCount: 0, revenue: 0 },
}

function mockApi(patch: () => Response) {
  const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) =>
    init?.method === 'PATCH' ? patch() : json(String(input).endsWith('/overview') ? overview : {}),
  )
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

describe('DriversPage', () => {
  it('lists the drivers and blocks an account', async () => {
    const fetchMock = mockApi(() => json(driver(2, 'Leila Hamdi', 'TAG-002', true)))
    render(<DriversPage />)

    const row = (await screen.findByText('Leila Hamdi')).closest('tr')!
    await userEvent.click(within(row).getByRole('button', { name: 'Bloquer' }))

    expect(await screen.findByRole('status')).toHaveTextContent(/Le compte est bloqué/)
    const [url, init] = fetchMock.mock.calls.find(([, i]) => i?.method === 'PATCH')!
    expect(url).toBe('/api/admin/drivers/2/block')
    expect(JSON.parse(String(init?.body))).toEqual({ blocked: true })
  })

  it('shows the ProblemDetail message when the change fails', async () => {
    mockApi(() => json({ title: 'Service indisponible', status: 503, detail: 'Le service des sessions est injoignable.' }, 503))
    render(<DriversPage />)

    const row = (await screen.findByText('Nour Chaabane')).closest('tr')!
    await userEvent.click(within(row).getByRole('button', { name: 'Débloquer' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Le service des sessions est injoignable.')
  })
})
