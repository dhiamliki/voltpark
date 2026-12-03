import { useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { ArrowRight } from 'lucide-react'
import { DemoAccounts } from '../components/DemoAccounts'
import { Banner, ICON_STROKE } from '../components/ui'

export type LandingSection = 'home' | 'about' | 'services' | 'overview' | 'contact'

interface SectionProps {
  onEnterApp: () => void
}

/** Les faits du reseau, en fiche technique a cote du titre. */
const NETWORK_FACTS = [
  { title: '14 stations en Tunisie', text: 'Couverture de l’autoroute A1, du Grand Tunis et de Sfax.' },
  { title: '28 bornes multi-standards', text: 'Connecteurs CCS, CHAdeMO et Type 2 jusqu’à 150 kW.' },
  { title: 'Suivi en temps réel', text: 'Puissance instantanée, niveau de batterie et durée en direct.' },
  { title: 'Tarifs HP / HC transparents', text: 'Facturation claire en TND selon les heures pleines et creuses.' },
]

export function HomeSection({ onEnterApp }: SectionProps) {
  return (
    <>
      <section className="landing-hero">
        <div className="landing-hero__inner">
          <div>
            <h1>Bienvenue sur VoltPark</h1>
            <p className="landing-hero__lead">
              Localisez les bornes de recharge sur l’autoroute A1, le Grand Tunis et Sfax, accédez directement
              aux services des stations, suivez votre charge en direct et consultez vos factures en toute
              transparence.
            </p>
            <div className="landing-hero__actions">
              <button type="button" className="btn btn--signal" onClick={onEnterApp}>
                Accéder à la carte
              </button>
              <Link to="/services" className="link-button">
                Découvrir nos services <ArrowRight size={16} strokeWidth={ICON_STROKE} aria-hidden />
              </Link>
            </div>
          </div>
          <dl className="landing-hero__facts">
            {NETWORK_FACTS.map(({ title, text }) => (
              <div key={title}>
                <dt>{title}</dt>
                <dd>{text}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <div className="landing-section">
        <DemoAccounts />
      </div>
    </>
  )
}

export function AboutSection({ onEnterApp }: SectionProps) {
  const commitments = [
    {
      title: 'Consultation libre',
      text: 'Consultez toutes les stations sans compte, puis choisissez ou créez un compte pour charger, réserver et suivre vos factures.',
    },
    {
      title: 'Recharge immédiate ou planifiée',
      text: 'Branchez-vous dès votre arrivée sur une borne disponible, ou réservez votre créneau à l’avance pour éviter toute attente.',
    },
    {
      title: 'Maîtrise de votre consommation',
      text: 'Suivez les kWh consommés, les dépenses mensuelles et l’estimation de CO₂ évité depuis l’historique.',
    },
    {
      title: 'Tarifs lisibles et sans surprise',
      text: 'Consultez à l’avance le tarif par kWh en heures pleines, heures creuses et les frais d’occupation avant de charger.',
    },
  ]

  return (
    <div className="landing-section">
      <header className="landing-head">
        <h1>Votre partenaire de recharge électrique en Tunisie</h1>
        <p className="landing-lead">
          VoltPark accompagne les conducteurs de véhicules électriques au quotidien avec un réseau de bornes
          accessibles, une gestion fluide des recharges et une facturation claire pour tous vos trajets urbains et autoroutiers.
        </p>
      </header>

      <dl className="landing-rows">
        <div>
          <dt>Un réseau pensé pour vos trajets</dt>
          <dd>
            Retrouvez 7 aires équipées sur l’autoroute A1 entre Tunis et Sfax ainsi que des stations dans le
            Grand Tunis et à Sfax pour voyager sereinement.
          </dd>
        </div>
        <div>
          <dt>Bornes rapides et compatibles</dt>
          <dd>
            Des points de charge de 22 kW à 150 kW équipés des principaux standards (CCS, CHAdeMO et Type 2)
            pour répondre aux besoins de chaque véhicule.
          </dd>
        </div>
        <div>
          <dt>Transparence énergétique</dt>
          <dd>
            Chaque session génère un récapitulatif détaillé distinguant l’énergie consommée en heures pleines
            (08:00–20:00) et en heures creuses.
          </dd>
        </div>
      </dl>

      <section aria-labelledby="values-title">
        <h2 id="values-title" className="landing-subtitle">
          Pourquoi choisir VoltPark ?
        </h2>
        <div className="landing-columns">
          {commitments.map(({ title, text }) => (
            <div key={title}>
              <h3>{title}</h3>
              <p className="muted">{text}</p>
            </div>
          ))}
        </div>
      </section>

      <div className="landing-cta">
        <div>
          <h2>Prêt à recharger avec VoltPark ?</h2>
          <p className="muted">Ouvrez directement le tableau de bord pour voir les stations et tous leurs services.</p>
        </div>
        <div className="landing-cta__actions">
          <button type="button" className="btn btn--primary" onClick={onEnterApp}>
            Ouvrir le tableau de bord
          </button>
        </div>
      </div>
    </div>
  )
}

export function ServicesSection({ onEnterApp }: SectionProps) {
  const services = [
    {
      title: 'Localisation & disponibilité des bornes',
      description:
        'Visualisez en un coup d’œil les bornes libres, occupées ou indisponibles, filtrez par zone (Autoroute A1, Grand Tunis, Sfax) et trouvez la puissance adaptée.',
      details: [
        'Statut en temps réel et diagnostic SOAP de chaque borne',
        'Détail des connecteurs (CCS, CHAdeMO, Type 2) et puissances (kW)',
        'Recherche instantanée par ville, station ou opérateur',
      ],
    },
    {
      title: 'Recharge immédiate & suivi en direct',
      description:
        'Démarrez votre charge directement depuis la station choisie et suivez l’évolution de la session seconde par seconde.',
      details: [
        'Démarrage rapide sans authentification préalable',
        'Courbe de puissance instantanée et jauge de batterie en direct',
        'Arrêt sécurisé à tout moment depuis votre écran',
      ],
    },
    {
      title: 'Réservation de créneaux',
      description:
        'Planifiez vos arrêts recharge à l’avance sur des créneaux de 30 minutes à 2 heures pour avoir l’assurance de trouver une borne prête à votre arrivée.',
      details: [
        'Créneaux flexibles par tranches de 15 minutes',
        'Démarrage de la charge en un clic le moment venu',
        'Modification ou annulation libre avant le début du créneau',
      ],
    },
    {
      title: 'Facturation détaillée & historique',
      description:
        'Recevez immédiatement votre reçu à l’arrêt de la charge avec la répartition heures pleines / heures creuses et suivez vos statistiques du mois.',
      details: [
        'Ventilation heures pleines (08:00–20:00) et heures creuses',
        'Suivi des frais d’occupation éventuels en TND',
        'Bilan mensuel : kWh, dépenses, sessions et CO₂ évité',
      ],
    },
  ]

  return (
    <div className="landing-section">
      <header className="landing-head">
        <h1>Tout le parcours de recharge, de la carte à la facture</h1>
        <p className="landing-lead">
          Des services pensés pour simplifier chaque étape de votre recharge, du repérage d’une borne libre
          jusqu’au suivi complet de vos consommations.
        </p>
      </header>

      <div className="landing-rows">
        {services.map(({ title, description, details }) => (
          <article key={title}>
            <h2>{title}</h2>
            <div>
              <p>{description}</p>
              <ul className="landing-list">
                {details.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          </article>
        ))}
      </div>

      <div className="landing-cta">
        <div>
          <h2>Essayez nos services dès maintenant</h2>
          <p className="muted">Accédez directement au tableau de bord des stations et bornes.</p>
        </div>
        <div className="landing-cta__actions">
          <button type="button" className="btn btn--primary" onClick={onEnterApp}>
            Ouvrir le tableau de bord
          </button>
        </div>
      </div>
    </div>
  )
}

export function OverviewSection({ onEnterApp }: SectionProps) {
  const steps = [
    {
      step: '01',
      title: 'Trouver une borne',
      text: 'Repérez sur la carte ou la liste une station proche avec une borne disponible correspondant à votre véhicule.',
    },
    {
      step: '02',
      title: 'Démarrer ou réserver',
      text: 'Lancez la charge immédiatement ou réservez un créneau horaire à l’avance depuis la fiche station.',
    },
    {
      step: '03',
      title: 'Suivre en direct',
      text: 'Visualisez la puissance délivrée (kW), l’énergie cumulée (kWh) et la progression en temps réel.',
    },
    {
      step: '04',
      title: 'Consulter la facture',
      text: 'Recevez votre reçu détaillé HP / HC et retrouvez toutes vos sessions dans l’historique.',
    },
  ]

  const spaces = [
    {
      badge: 'Stations & Carte',
      title: 'Carte interactive et services des stations',
      text: 'Consultez les 14 stations en Tunisie, filtrez par corridor ou puissance et vérifiez tous les services, tarifs et connecteurs de chaque borne.',
    },
    {
      badge: 'Ma charge',
      title: 'Tableau de bord en temps réel',
      text: 'Gardez un œil sur la session active grâce à la jauge de batterie, au graphique de puissance instantanée et au contrôle d’arrêt sécurisé.',
    },
    {
      badge: 'Réservations',
      title: 'Planification des recharges',
      text: 'Réservez votre borne selon le jour, l’heure et la durée souhaitée, suivez le compte à rebours et démarrez la session dès l’ouverture du créneau.',
    },
    {
      badge: 'Historique',
      title: 'Suivi mensuel et factures',
      text: 'Accédez aux indicateurs du mois (énergie en kWh, montant total en DT, nombre de sessions, CO₂ évité) et consultez chaque facture détaillée.',
    },
  ]

  return (
    <div className="landing-section">
      <header className="landing-head">
        <h1>Comment fonctionne la plateforme au quotidien</h1>
        <p className="landing-lead">
          VoltPark rassemble dans une interface claire tout le nécessaire pour localiser une borne, recharger un véhicule et suivre les factures sans effort.
        </p>
      </header>

      <section aria-labelledby="journey-title">
        <h2 id="journey-title" className="landing-subtitle">
          Votre parcours en 4 étapes
        </h2>
        <ol className="landing-columns">
          {steps.map((item) => (
            <li key={item.step}>
              <span className="landing-step__num">{item.step}</span>
              <h3>{item.title}</h3>
              <p className="muted">{item.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="spaces-title">
        <h2 id="spaces-title" className="landing-subtitle">
          Les espaces clés de l’application
        </h2>
        <div className="landing-rows">
          {spaces.map(({ badge, title, text }) => (
            <article key={title}>
              <h3>{badge}</h3>
              <div>
                <p>
                  <strong>{title}</strong>
                </p>
                <p>{text}</p>
              </div>
            </article>
          ))}
        </div>
      </section>

      <div className="landing-cta">
        <div>
          <h2>Découvrir VoltPark sur le terrain</h2>
          <p className="muted">Ouvrez le tableau de bord pour consulter les stations et bornes disponibles.</p>
        </div>
        <div className="landing-cta__actions">
          <button type="button" className="btn btn--primary" onClick={onEnterApp}>
            Ouvrir le tableau de bord
          </button>
        </div>
      </div>
    </div>
  )
}

export function ContactSection() {
  const [values, setValues] = useState({ name: '', email: '', subject: '', message: '' })
  const [error, setError] = useState<string | null>(null)
  const [sent, setSent] = useState(false)

  const update = (field: keyof typeof values) => (e: { target: { value: string } }) =>
    setValues((prev) => ({ ...prev, [field]: e.target.value }))

  function submit(event: FormEvent) {
    event.preventDefault()
    if (!values.name.trim() || !values.email.trim() || !values.message.trim()) {
      setError('Veuillez renseigner votre nom, votre e-mail et votre message.')
      return
    }
    setError(null)
    setSent(true)
  }

  return (
    <div className="landing-section">
      <header className="landing-head">
        <h1>Contacter le service VoltPark</h1>
        <p className="landing-lead">
          Une question sur nos stations, les bornes ou la facturation ? Notre équipe vous répond rapidement.
        </p>
      </header>

      <div className="landing-contact">
        <dl className="landing-contact__facts">
          <div>
            <dt>Messagerie directe</dt>
            <dd>
              Écrivez-nous à :{' '}
              <a href="mailto:contact@voltpark.tn" className="link-button">
                contact@voltpark.tn
              </a>
            </dd>
          </div>
          <div>
            <dt>Zone de couverture</dt>
            <dd>Autoroute A1 (Tunis – Sfax), Grand Tunis et Sfax, Tunisie.</dd>
          </div>
          <div>
            <dt>Assistance conducteurs</dt>
            <dd>Support dédié 7j/7 pour le suivi des stations, vos réservations et vos factures.</dd>
          </div>
        </dl>

        <section aria-labelledby="contact-form-title">
          <h2 id="contact-form-title" className="section-title">
            Envoyer un message
          </h2>
          {sent ? (
            <div className="stack">
              <Banner tone="info" title="Message enregistré">
                Merci {values.name}. Votre message concernant « {values.subject || 'VoltPark'} » a bien été pris
                en compte.
              </Banner>
              <div>
                <button
                  type="button"
                  className="btn btn--outline"
                  onClick={() => {
                    setSent(false)
                    setValues({ name: '', email: '', subject: '', message: '' })
                  }}
                >
                  Envoyer un autre message
                </button>
              </div>
            </div>
          ) : (
            <form className="form" onSubmit={submit} noValidate>
              {error && <Banner tone="danger" title="Formulaire incomplet">{error}</Banner>}
              <label className="field">
                <span className="field__label">Nom complet</span>
                <input className="input" value={values.name} onChange={update('name')} placeholder="Votre nom" />
              </label>
              <label className="field">
                <span className="field__label">Adresse e-mail</span>
                <input
                  className="input"
                  type="email"
                  value={values.email}
                  onChange={update('email')}
                  placeholder="vous@exemple.tn"
                />
              </label>
              <label className="field">
                <span className="field__label">Sujet (optionnel)</span>
                <input
                  className="input"
                  value={values.subject}
                  onChange={update('subject')}
                  placeholder="Stations, réservation, facturation…"
                />
              </label>
              <label className="field">
                <span className="field__label">Message</span>
                <textarea
                  className="input input--textarea"
                  rows={4}
                  value={values.message}
                  onChange={update('message')}
                  placeholder="Décrivez votre demande…"
                />
              </label>
              <div className="form__actions">
                <button type="submit" className="btn btn--primary">
                  Envoyer le message
                </button>
              </div>
            </form>
          )}
        </section>
      </div>
    </div>
  )
}
