import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { beforeEach, describe, expect, it } from 'vitest'
import { ChargeProvider } from '../state/ChargeContext'
import { DriverProvider } from '../state/DriverContext'
import { json, mockApi } from '../test/mockApi'
import { HistoryPage } from './HistoryPage'

/** Une grandeur et son unite sont dans deux elements : on compare le texte complet. */
const qty = (text: string) => (_: string, element: Element | null) => element?.className === 'qty' && element.textContent === text

const sessions = [
  {
    id: 'h-1',
    driverId: 2,
    chargerId: 'CP-460375-1',
    status: 'COMPLETED',
    startedAt: '2026-11-28T08:00:00Z',
    stoppedAt: '2026-11-28T09:12:34Z',
    totalEnergyKwh: 24.8,
  },
  {
    id: 'h-2',
    driverId: 2,
    chargerId: 'CP-460375-2',
    status: 'COMPLETED',
    startedAt: '2026-11-25T08:00:00Z',
    stoppedAt: '2026-11-25T08:30:00Z',
    totalEnergyKwh: 10,
  },
]
const invoices = [
  {
    id: 7,
    sessionId: 'h-1',
    driverId: 2,
    totalEnergyKwh: 24.8,
    peakKwh: 15.2,
    offPeakKwh: 9.6,
    peakEnergyCost: 9.12,
    offPeakEnergyCost: 3.84,
    idleFee: 0,
    totalAmount: 12.96,
    currency: 'TND',
    status: 'ISSUED',
    issuedAt: '2026-11-28T09:12:34Z',
  },
]

describe('Historique et factures', () => {
  beforeEach(() => {
    localStorage.setItem('voltpark.driverId', '2')
    mockApi((url) => {
      if (url.includes('/sessions?driverId=2')) return json(sessions)
      if (url.includes('/invoices?driverId=2')) return json(invoices)
      return undefined
    })
  })

  it('a session row shows the amount of its invoice, its station and a link to the invoice', async () => {
    render(
      <MemoryRouter>
        <DriverProvider>
          <ChargeProvider>
            <HistoryPage />
          </ChargeProvider>
        </DriverProvider>
      </MemoryRouter>,
    )
    const table = await screen.findByRole('table')
    const row = within(table).getByText('28/11/2026').closest('tr') as HTMLElement
    expect(within(row).getByText(qty('12,960 DT'))).toBeInTheDocument()
    expect(within(row).getByText('Shell Sidi Khelifa - Direction Tunis')).toBeInTheDocument()
    expect(within(row).getByText('01:12:34')).toBeInTheDocument()
    expect(within(row).getByRole('link', { name: 'Facture n° 7' })).toHaveAttribute('href', '/factures/7')
    // session sans facture : aucun montant affiche
    const other = within(table).getByText('25/11/2026').closest('tr') as HTMLElement
    expect(within(other).getAllByText('—').length).toBeGreaterThan(0)

    // l'onglet Factures montre le meme montant
    await userEvent.click(screen.getByRole('tab', { name: 'Factures' }))
    const invoiceRow = within(await screen.findByRole('table')).getByText('28/11/2026').closest('tr') as HTMLElement
    expect(within(invoiceRow).getByText(qty('12,960 DT'))).toBeInTheDocument()
  })
})
