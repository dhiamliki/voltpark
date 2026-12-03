import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { StationsPage } from './StationsPage'

const overview = {
  drivers: [], sessions: [], invoices: [], stationInvoices: [],
  stations: [{
    id: 3, name: 'Station Agil', address: 'Marsa', city: 'La Marsa', latitude: 36.8, longitude: 10.3,
    pricePerKwh: 0.4, peakPricePerKwh: 0.5, offPeakPricePerKwh: 0.3, idleFeePerMinute: 0.1,
    chargers: [{ id: 'CP-1', status: 'AVAILABLE', maxPowerKw: 22, connectorType: 'Type 2' }],
  }],
  metrics: { driverCount: 0, stationCount: 1, sessionCount: 0, revenue: 0 },
}

function mockApi(write: () => Response) {
  const fetchMock = vi.fn(async (_url: RequestInfo | URL, init?: RequestInit) =>
    init?.method ? write() : new Response(JSON.stringify(overview), { status: 200 }),
  )
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

describe('StationsPage', () => {
  it('edits a charger and sends only the changed fields', async () => {
    const fetchMock = mockApi(() => new Response('{}', { status: 200 }))
    render(<StationsPage />)

    await userEvent.click(await screen.findByRole('button', { name: 'Modifier CP-1' }))
    const power = screen.getByLabelText('Puissance (kW)')
    await userEvent.clear(power)
    await userEvent.type(power, '50')
    await userEvent.selectOptions(screen.getByLabelText('Statut'), 'OUT_OF_SERVICE')
    await userEvent.click(screen.getByRole('button', { name: 'Enregistrer' }))

    expect(await screen.findByRole('status')).toHaveTextContent('CP-1')
    const [url, init] = fetchMock.mock.calls.find(([, i]) => i?.method === 'PATCH')!
    expect(url).toBe('/api/admin/chargers/CP-1')
    expect(JSON.parse(String(init?.body))).toEqual({ maxPowerKw: 50, status: 'OUT_OF_SERVICE' })
  })

  it('asks for confirmation and shows the ProblemDetail message when a deletion is refused', async () => {
    const fetchMock = mockApi(() => new Response(JSON.stringify({ detail: 'Cette station a encore des bornes' }), { status: 409 }))
    render(<StationsPage />)

    await userEvent.click(await screen.findByRole('button', { name: 'Supprimer la station Station Agil' }))
    expect(fetchMock.mock.calls.filter(([, i]) => i?.method === 'DELETE')).toHaveLength(0)
    const dialog = screen.getByRole('dialog')
    await userEvent.click(within(dialog).getByRole('button', { name: 'Confirmer la suppression' }))

    expect(await within(dialog).findByRole('alert')).toHaveTextContent('Cette station a encore des bornes')
  })

  it('deletes a charger (204 without body)', async () => {
    mockApi(() => new Response(null, { status: 204 }))
    render(<StationsPage />)

    await userEvent.click(await screen.findByRole('button', { name: 'Supprimer CP-1' }))
    await userEvent.click(screen.getByRole('button', { name: 'Confirmer la suppression' }))

    expect(await screen.findByRole('status')).toHaveTextContent('CP-1 : supprimé.')
  })
})
