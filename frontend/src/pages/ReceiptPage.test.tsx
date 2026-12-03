import { render, screen, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router'
import { beforeEach, describe, expect, it } from 'vitest'
import { ChargeProvider } from '../state/ChargeContext'
import { DriverProvider } from '../state/DriverContext'
import { json, mockApi } from '../test/mockApi'
import { ReceiptPage } from './ReceiptPage'

/** Une grandeur et son unite sont dans deux elements : on compare le texte complet. */
const qty = (text: string) => (_: string, element: Element | null) => element?.className === 'qty' && element.textContent === text

const session = {
  id: 's-9',
  driverId: 2,
  chargerId: 'CP-460375-1',
  status: 'COMPLETED',
  transactionId: 42,
  startedAt: '2026-11-30T10:00:00Z',
  stoppedAt: '2026-11-30T10:02:00Z',
  // demarrage en attente 40 s : l'attente ne compte pas dans la duree
  meteringStartedAt: '2026-11-30T10:00:40Z',
  meteringEndedAt: '2026-11-30T10:01:59Z',
  totalEnergyKwh: 14.7,
}

// facture telle que session-service la calcule : 10,5 x 0,600 + 4,2 x 0,400 + 0
const invoice = {
  id: 31,
  sessionId: 's-9',
  driverId: 2,
  totalEnergyKwh: 14.7,
  peakKwh: 10.5,
  offPeakKwh: 4.2,
  peakEnergyCost: 6.3,
  offPeakEnergyCost: 1.68,
  energyCost: 7.98,
  idleDurationMinutes: 0,
  idleFee: 0,
  totalAmount: 7.98,
  currency: 'TND',
  status: 'ISSUED',
  issuedAt: '2026-11-30T10:02:00Z',
}

function renderReceipt(status = 'ISSUED') {
  mockApi((url) => {
    if (url.endsWith('/sessions/s-9')) return json(session)
    if (url.endsWith('/sessions/s-9/invoice')) return json({ ...invoice, status })
    return undefined
  })
  return render(
    <MemoryRouter initialEntries={['/charge/terminee/s-9']}>
      <DriverProvider>
        <ChargeProvider>
          <Routes>
            <Route path="/charge/terminee/:sessionId" element={<ReceiptPage />} />
          </Routes>
        </ChargeProvider>
      </DriverProvider>
    </MemoryRouter>,
  )
}

describe('Charge terminée', () => {
  beforeEach(() => {
    localStorage.setItem('voltpark.driverId', '2')
  })

  it('shows HP, HC, occupancy fee and the invoice total computed by the backend', async () => {
    renderReceipt()

    expect(await screen.findByRole('heading', { name: 'Charge terminée !' })).toBeInTheDocument()
    expect(await screen.findByText(qty('6,300 DT'))).toBeInTheDocument()
    expect(screen.getByText(qty('1,680 DT'))).toBeInTheDocument()
    expect(screen.getByText(qty('0,000 DT'))).toBeInTheDocument()
    const total = screen.getByText('Total').parentElement as HTMLElement
    expect(within(total).getByText(qty('7,980 DT'))).toBeInTheDocument()
    expect(await screen.findByText('× 0,600 DT/kWh')).toBeInTheDocument()
    // charge simulee x60 : 79 s de mesures = 79 min de charge
    expect(screen.getByText('01:19:00')).toBeInTheDocument()
    expect(screen.getByText('Émise')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Voir la facture/ })).toHaveAttribute('href', '/factures/31')
    expect(screen.getByRole('link', { name: 'Retour à la carte' })).toHaveAttribute('href', '/carte')
  })

  it('an invoice waiting for energy shows the pending status and no amounts', async () => {
    renderReceipt('PENDING_ENERGY')
    expect(await screen.findByText('En attente d’énergie')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Recalculer/ })).toBeInTheDocument()
    expect(screen.queryByText(qty('7,980 DT'))).not.toBeInTheDocument()
  })
})
