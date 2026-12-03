import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { describe, expect, it } from 'vitest'
import { App } from './App'
import { ChargeProvider } from './state/ChargeContext'
import { DriverProvider } from './state/DriverContext'
import { SearchProvider } from './state/SearchContext'
import { calls, json, mockApi } from './test/mockApi'

function renderApp(path = '/') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <DriverProvider>
        <ChargeProvider>
          <SearchProvider>
            <App />
          </SearchProvider>
        </ChargeProvider>
      </DriverProvider>
    </MemoryRouter>,
  )
}

describe('parcours', () => {
  it('first visit shows the landing page and navigates between sections', async () => {
    mockApi()
    renderApp('/')

    expect(screen.getByRole('heading', { name: 'Bienvenue sur VoltPark' })).toBeInTheDocument()

    await userEvent.click(screen.getByRole('link', { name: 'À propos' }))
    expect(await screen.findByRole('heading', { name: /partenaire de recharge électrique en Tunisie/i })).toBeInTheDocument()

    await userEvent.click(screen.getByRole('link', { name: 'Services' }))
    expect(await screen.findByRole('heading', { name: /Tout le parcours de recharge/i })).toBeInTheDocument()

    await userEvent.click(screen.getByRole('link', { name: 'Aperçu' }))
    expect(await screen.findByRole('heading', { name: /Comment fonctionne la plateforme au quotidien/i })).toBeInTheDocument()

    await userEvent.click(screen.getByRole('link', { name: 'Contact' }))
    expect(await screen.findByRole('heading', { name: /Contacter le service VoltPark/i })).toBeInTheDocument()
  })

  it('the welcome page shows the demo accounts with their kind of refusal', async () => {
    mockApi()
    renderApp('/')

    expect(await screen.findByRole('button', { name: /Nour Chaabane.*compte bloqué/ })).toBeInTheDocument()
    expect(screen.queryByText('Conducteur Ordinaire')).not.toBeInTheDocument()
    const sami = screen.getByRole('button', { name: /Sami Riahi/ })
    expect(sami).toHaveTextContent('Compte démo · badge révoqué sur la borne')

    await userEvent.click(sami)
    expect(localStorage.getItem('voltpark.driverId')).toBe('5')
    expect(await screen.findAllByRole('link', { name: /Réservations/ })).not.toHaveLength(0)
  })

  it('entering the map without an account does not select a demo account and blocks reservations', async () => {
    mockApi()
    renderApp('/accueil')

    const enterButtons = await screen.findAllByRole('button', { name: /Accéder à la carte/ })
    await userEvent.click(enterButtons[0])

    expect(localStorage.getItem('voltpark.driverId')).toBeNull()
    expect(screen.getAllByRole('link', { name: /Réservations/ }).length).toBeGreaterThan(0)

    await userEvent.click(screen.getAllByRole('link', { name: /Réservations/ })[0])
    expect(await screen.findByText('Compte conducteur requis')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Réserver' })).not.toBeInTheDocument()
  })

  it('creating an account from settings selects the new driver and shows its generated badge', async () => {
    const fetchMock = mockApi((url, method, body) =>
      method === 'POST' && url.endsWith('/drivers')
        ? json({ id: 9, badgeId: 'TAG-006', ...(body as Record<string, unknown>) }, 201)
        : undefined,
    )
    renderApp('/parametres')

    await userEvent.type(screen.getByLabelText('Nom'), 'Sami Ben Ali')
    await userEvent.type(screen.getByLabelText('Email'), 'sami@voltpark.tn')
    expect(screen.queryByLabelText('Badge RFID')).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: /Créer le conducteur/ }))

    const posts = calls(fetchMock, 'POST', '/drivers')
    expect(posts).toHaveLength(1)
    expect(JSON.parse(String(posts[0][1]?.body))).not.toHaveProperty('badgeId')
    expect(await screen.findByText('Compte créé')).toBeInTheDocument()
    expect(screen.getByText('TAG-006')).toBeInTheDocument()
    expect(localStorage.getItem('voltpark.driverId')).toBe('9')
    expect(await screen.findAllByRole('link', { name: /Historique et factures/ })).not.toHaveLength(0)
  })

  it('an active charge shows the sticky bar on other pages', async () => {
    localStorage.setItem('voltpark.driverId', '2')
    mockApi((url) =>
      url.includes('/sessions?driverId=2')
        ? json([{ id: 'a-1', driverId: 2, chargerId: 'CP-460375-1', status: 'ACTIVE', startedAt: new Date().toISOString() }])
        : undefined,
    )
    renderApp('/historique')

    const bar = await screen.findByRole('link', { name: /Charge en cours à Shell Sidi Khelifa/ })
    expect(bar).toHaveAttribute('href', '/charge')
  })

  it('the history page merges charges and invoices in two tabs', async () => {
    localStorage.setItem('voltpark.driverId', '2')
    mockApi()
    renderApp('/historique')

    expect(await screen.findByRole('tab', { name: 'Sessions' })).toHaveAttribute('aria-selected', 'true')
    await userEvent.click(screen.getByRole('tab', { name: /Factures/ }))
    expect(screen.getByRole('tab', { name: /Factures/ })).toHaveAttribute('aria-selected', 'true')
    expect(await screen.findByText('Aucune facture pour l’instant')).toBeInTheDocument()
  })
})
