import { render, screen, within } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { BillingPage } from './BillingPage'

const name = 'Route Nationale 1'
const charger = (id: string) => ({ id, status: 'AVAILABLE', maxPowerKw: 22, connectorType: 'Type 2' })
const session = (id: string, chargerId: string) => ({ id, driverId: 1, chargerId, status: 'COMPLETED', totalEnergyKwh: 1, createdAt: '2026-12-01T10:00:00Z' })
const invoice = (id: number, sessionId: string) => ({ id, sessionId, driverId: 1, totalAmount: 2, currency: 'TND', status: 'ISSUED', issuedAt: '2026-12-01T10:00:00Z' })

const overview = {
  drivers: [],
  stations: [
    { id: 1, name, address: `${name}, Sfax`, chargers: [charger('CP-1')] },
    { id: 6, name, address: `${name}, Bouchemma`, chargers: [charger('CP-6')] },
  ],
  sessions: [session('session-a', 'CP-1'), session('session-b', 'CP-1'), session('session-c', 'CP-6')],
  invoices: [invoice(1, 'session-a'), invoice(2, 'session-b'), invoice(3, 'session-c')],
  stationInvoices: [
    { stationId: 1, station: name, city: 'Sfax', totalAmount: 4, currency: 'TND' },
    { stationId: 6, station: name, city: 'Bouchemma', totalAmount: 2, currency: 'TND' },
  ],
  metrics: { driverCount: 0, stationCount: 2, sessionCount: 3, revenue: 6 },
}

it('stations with the same name are told apart by their city and counted separately', async () => {
  vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify(overview), { status: 200 })))
  render(<BillingPage />)

  const sfax = (await screen.findByText('Route Nationale 1 — Sfax')).closest('tr')!
  expect(within(sfax).getAllByRole('cell')[1]).toHaveTextContent('2')
  const other = screen.getByText('Route Nationale 1 — Bouchemma').closest('tr')!
  expect(within(other).getAllByRole('cell')[1]).toHaveTextContent('1')
})
