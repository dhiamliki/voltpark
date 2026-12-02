import { useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import {
  Activity,
  ArrowRight,
  BatteryCharging,
  CalendarDays,
  CheckCircle2,
  Clock,
  Compass,
  FileText,
  Globe,
  Headphones,
  Leaf,
  Mail,
  MapPin,
  Send,
  ShieldCheck,
  Sparkles,
  UserPlus,
  Users,
  Zap,
} from 'lucide-react'
import { WelcomeScene } from '../components/Illustrations'
import { Banner, ICON_STROKE, Pill } from '../components/ui'

export type LandingSection = 'home' | 'about' | 'services' | 'overview' | 'contact'

interface SectionProps {
  onEnterApp: () => void
  onOpenAccount: () => void
  entering?: boolean
}

export function HomeSection({ onEnterApp, onOpenAccount, entering }: SectionProps) {
  return (
    <div className="landing-section">
      <section className="landing-hero">
        <div className="landing-hero__text">
          <Pill tone="accent" dot>
            Réseau de recharge électrique · Tunisie
          </Pill>
          <h1>Bienvenue sur VoltPark</h1>
          <p className="landing-hero__lead">
            Localisez les bornes de recharge sur l’autoroute A1, le Grand Tunis et Sfax, démarrez votre
            session avec votre badge RFID, suivez votre charge en direct et consultez vos factures en toute
            transparence.
          </p>
          <div className="landing-hero__actions">
            <button type="button" className="btn btn--primary" onClick={onEnterApp} disabled={entering}>
              <Zap size={18} strokeWidth={2} fill="currentColor" aria-hidden />
              {entering ? 'Ouverture…' : 'Accéder à la carte'}
            </button>
            <button type="button" className="btn btn--outline" onClick={onOpenAccount}>
              <UserPlus size={18} strokeWidth={ICON_STROKE} aria-hidden />
              Créer un compte
            </button>
            <Link to="/services" className="link-button">
              Découvrir nos services <ArrowRight size={16} strokeWidth={ICON_STROKE} aria-hidden />
            </Link>
          </div>
        </div>
        <div className="landing-hero__highlights" aria-label="Points clés de la plateforme">
          <div className="landing-stat card">
            <span className="landing-stat__icon tone-accent" aria-hidden>
              <MapPin size={20} strokeWidth={ICON_STROKE} />
            </span>
            <div>
              <strong>14 stations en Tunisie</strong>
              <p className="muted">Couverture de l’autoroute A1, du Grand Tunis et de Sfax.</p>
            </div>
          </div>
          <div className="landing-stat card">
            <span className="landing-stat__icon tone-success" aria-hidden>
              <Zap size={20} strokeWidth={2} />
            </span>
            <div>
              <strong>28 bornes multi-standards</strong>
              <p className="muted">Connecteurs CCS, CHAdeMO et Type 2 jusqu’à 150 kW.</p>
            </div>
          </div>
          <div className="landing-stat card">
            <span className="landing-stat__icon tone-info" aria-hidden>
              <Activity size={20} strokeWidth={ICON_STROKE} />
            </span>
            <div>
              <strong>Suivi en temps réel</strong>
              <p className="muted">Puissance instantanée, niveau de batterie et durée en direct.</p>
            </div>
          </div>
          <div className="landing-stat card">
            <span className="landing-stat__icon tone-warning" aria-hidden>
              <FileText size={20} strokeWidth={ICON_STROKE} />
            </span>
            <div>
              <strong>Tarifs HP / HC transparents</strong>
              <p className="muted">Facturation claire en TND selon les heures pleines et creuses.</p>
            </div>
          </div>
        </div>
      </section>

      <section className="landing-quicknav" aria-label="Explorer VoltPark">
        <Link to="/about" className="card landing-quickcard">
          <Users size={20} strokeWidth={ICON_STROKE} aria-hidden />
          <div>
            <h3>À propos</h3>
            <p className="muted">Découvrez la vision VoltPark, le réseau en Tunisie et nos engagements.</p>
          </div>
          <ArrowRight size={16} strokeWidth={ICON_STROKE} aria-hidden />
        </Link>
        <Link to="/services" className="card landing-quickcard">
          <Sparkles size={20} strokeWidth={ICON_STROKE} aria-hidden />
          <div>
            <h3>Services</h3>
            <p className="muted">Localisation des bornes, charge en direct, réservations et facturation.</p>
          </div>
          <ArrowRight size={16} strokeWidth={ICON_STROKE} aria-hidden />
        </Link>
        <Link to="/overview" className="card landing-quickcard">
          <Compass size={20} strokeWidth={ICON_STROKE} aria-hidden />
          <div>
            <h3>Aperçu</h3>
            <p className="muted">Comment recharger étape par étape et vue d’ensemble des fonctionnalités.</p>
          </div>
          <ArrowRight size={16} strokeWidth={ICON_STROKE} aria-hidden />
        </Link>
        <Link to="/contact" className="card landing-quickcard">
          <Mail size={20} strokeWidth={ICON_STROKE} aria-hidden />
          <div>
            <h3>Contact</h3>
            <p className="muted">Contacter le service VoltPark pour toute question ou assistance.</p>
          </div>
          <ArrowRight size={16} strokeWidth={ICON_STROKE} aria-hidden />
        </Link>
      </section>

      <div className="welcome__scene landing-scene">
        <WelcomeScene />
      </div>
    </div>
  )
}

export function AboutSection({ onEnterApp, onOpenAccount }: SectionProps) {
  const commitments = [
    {
      icon: Zap,
      title: 'Simplicité au quotidien',
      text: 'Un seul badge RFID suffit pour déverrouiller une borne, lancer votre session et retrouver toutes vos factures au même endroit.',
    },
    {
      icon: Clock,
      title: 'Recharge immédiate ou planifiée',
      text: 'Branchez-vous dès votre arrivée sur une borne disponible, ou réservez votre créneau à l’avance pour éviter toute attente.',
    },
    {
      icon: Leaf,
      title: 'Maîtrise de votre consommation',
      text: 'Suivez vos kWh consommés, vos dépenses mensuelles et votre estimation de CO₂ évité depuis votre historique personnel.',
    },
    {
      icon: ShieldCheck,
      title: 'Tarifs lisibles et sans surprise',
      text: 'Consultez à l’avance le tarif par kWh en heures pleines, heures creuses et les éventuels frais d’occupation avant de charger.',
    },
  ]

  return (
    <div className="landing-section">
      <header className="landing-head">
        <Pill tone="accent" icon={<Globe size={14} strokeWidth={ICON_STROKE} aria-hidden />}>
          À propos de VoltPark
        </Pill>
        <h1>Votre partenaire de recharge électrique en Tunisie</h1>
        <p className="landing-lead">
          VoltPark accompagne les conducteurs de véhicules électriques au quotidien avec un réseau de bornes
          accessibles, une gestion fluide des recharges par badge RFID et une facturation claire pour tous
          vos trajets urbains et autoroutiers.
        </p>
      </header>

      <div className="landing-grid landing-grid--3">
        <article className="card card--padded landing-card">
          <span className="landing-card__icon tone-accent" aria-hidden>
            <MapPin size={22} strokeWidth={ICON_STROKE} />
          </span>
          <h2>Un réseau pensé pour vos trajets</h2>
          <p className="muted">
            Retrouvez 7 aires équipées sur l’autoroute A1 entre Tunis et Sfax ainsi que des stations dans le
            Grand Tunis et à Sfax pour voyager sereinement.
          </p>
        </article>
        <article className="card card--padded landing-card">
          <span className="landing-card__icon tone-success" aria-hidden>
            <BatteryCharging size={22} strokeWidth={ICON_STROKE} />
          </span>
          <h2>Bornes rapides et compatibles</h2>
          <p className="muted">
            Des points de charge de 22 kW à 150 kW équipés des principaux standards (CCS, CHAdeMO et Type 2)
            pour répondre aux besoins de chaque véhicule.
          </p>
        </article>
        <article className="card card--padded landing-card">
          <span className="landing-card__icon tone-info" aria-hidden>
            <FileText size={22} strokeWidth={ICON_STROKE} />
          </span>
          <h2>Transparence énergétique</h2>
          <p className="muted">
            Chaque session génère un récapitulatif détaillé distinguant l’énergie consommée en heures pleines
            (08:00–20:00) et en heures creuses.
          </p>
        </article>
      </div>

      <section className="card card--padded landing-team" aria-labelledby="values-title">
        <div className="landing-team__header">
          <div>
            <h2 id="values-title">Pourquoi choisir VoltPark ?</h2>
            <p className="muted">Une expérience conçue pour rendre chaque recharge rapide, fiable et prévisible.</p>
          </div>
        </div>
        <div className="landing-grid landing-grid--2">
          {commitments.map(({ icon: Icon, title, text }) => (
            <div key={title} className="landing-member">
              <span className="landing-card__icon tone-accent" aria-hidden>
                <Icon size={20} strokeWidth={ICON_STROKE} />
              </span>
              <div>
                <h3>{title}</h3>
                <p className="muted">{text}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <div className="landing-cta card card--padded">
        <div>
          <h2>Prêt à recharger avec VoltPark ?</h2>
          <p className="muted">Ouvrez la carte des stations ou créez votre profil conducteur dès maintenant.</p>
        </div>
        <div className="landing-cta__actions">
          <button type="button" className="btn btn--outline" onClick={onOpenAccount}>
            Créer un compte
          </button>
          <button type="button" className="btn btn--primary" onClick={onEnterApp}>
            Accéder à la carte <ArrowRight size={16} strokeWidth={ICON_STROKE} aria-hidden />
          </button>
        </div>
      </div>
    </div>
  )
}

export function ServicesSection({ onEnterApp, onOpenAccount }: SectionProps) {
  const services = [
    {
      icon: MapPin,
      tone: 'accent' as const,
      title: 'Localisation & disponibilité des bornes',
      description:
        'Visualisez en un coup d’œil les bornes libres, occupées ou indisponibles, filtrez par zone (Autoroute A1, Grand Tunis, Sfax) et trouvez la puissance adaptée.',
      details: [
        'Statut en temps réel de chaque point de charge',
        'Détail des connecteurs (CCS, CHAdeMO, Type 2) et puissances (kW)',
        'Recherche instantanée par ville, station ou opérateur',
      ],
    },
    {
      icon: Zap,
      tone: 'success' as const,
      title: 'Recharge immédiate & suivi en direct',
      description:
        'Démarrez votre charge directement depuis la station choisie avec votre badge RFID et suivez l’évolution de la session seconde par seconde.',
      details: [
        'Démarrage rapide par badge RFID personnel',
        'Courbe de puissance instantanée et jauge de batterie en direct',
        'Arrêt sécurisé à tout moment depuis votre écran',
      ],
    },
    {
      icon: CalendarDays,
      tone: 'info' as const,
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
      icon: FileText,
      tone: 'warning' as const,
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
        <Pill tone="accent" icon={<Sparkles size={14} strokeWidth={ICON_STROKE} aria-hidden />}>
          Services VoltPark
        </Pill>
        <h1>Tout le parcours de recharge, de la carte à la facture</h1>
        <p className="landing-lead">
          Des services pensés pour simplifier chaque étape de votre recharge, du repérage d’une borne libre
          jusqu’au suivi complet de vos consommations.
        </p>
      </header>

      <div className="landing-grid landing-grid--2">
        {services.map(({ icon: Icon, tone, title, description, details }) => (
          <article key={title} className="card card--padded landing-card">
            <span className={`landing-card__icon tone-${tone}`} aria-hidden>
              <Icon size={22} strokeWidth={ICON_STROKE} />
            </span>
            <h2>{title}</h2>
            <p className="muted">{description}</p>
            <ul className="landing-list">
              {details.map((item) => (
                <li key={item}>
                  <CheckCircle2 size={15} strokeWidth={2} aria-hidden />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </article>
        ))}
      </div>

      <div className="landing-cta card card--padded">
        <div>
          <h2>Essayez nos services dès maintenant</h2>
          <p className="muted">Accédez à la carte des bornes ou créez votre compte conducteur.</p>
        </div>
        <div className="landing-cta__actions">
          <button type="button" className="btn btn--outline" onClick={onOpenAccount}>
            Créer un compte
          </button>
          <button type="button" className="btn btn--primary" onClick={onEnterApp}>
            Ouvrir la carte <ArrowRight size={16} strokeWidth={ICON_STROKE} aria-hidden />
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
      text: 'Repérez sur la carte une station proche avec une borne disponible correspondant à votre véhicule.',
    },
    {
      step: '02',
      title: 'Démarrer ou réserver',
      text: 'Lancez la charge immédiatement avec votre badge RFID ou réservez un créneau horaire à l’avance.',
    },
    {
      step: '03',
      title: 'Suivre en direct',
      text: 'Visualisez la puissance délivrée (kW), l’énergie cumulée (kWh) et la progression en temps réel.',
    },
    {
      step: '04',
      title: 'Consulter la facture',
      text: 'Recevez votre reçu détaillé HP / HC et retrouvez toutes vos sessions dans votre historique.',
    },
  ]

  const spaces = [
    {
      icon: MapPin,
      badge: 'Carte',
      title: 'Carte interactive des stations',
      text: 'Consultez les 14 stations en Tunisie, filtrez par corridor (Autoroute A1, Grand Tunis, Sfax) et vérifiez les tarifs et connecteurs de chaque borne avant de vous déplacer.',
    },
    {
      icon: BatteryCharging,
      badge: 'Ma charge',
      title: 'Tableau de bord en temps réel',
      text: 'Gardez un œil sur votre session active grâce à la jauge de batterie, au graphique de puissance instantanée et au contrôle d’arrêt sécurisé.',
    },
    {
      icon: CalendarDays,
      badge: 'Réservations',
      title: 'Planification de vos recharges',
      text: 'Réservez votre borne selon le jour, l’heure et la durée souhaitée, suivez le compte à rebours et démarrez votre session dès l’ouverture du créneau.',
    },
    {
      icon: FileText,
      badge: 'Historique',
      title: 'Suivi mensuel et factures',
      text: 'Accédez à vos indicateurs du mois (énergie en kWh, montant total en DT, nombre de sessions, CO₂ évité) et consultez chaque facture détaillée.',
    },
  ]

  return (
    <div className="landing-section">
      <header className="landing-head">
        <Pill tone="info" icon={<Compass size={14} strokeWidth={ICON_STROKE} aria-hidden />}>
          Aperçu de VoltPark
        </Pill>
        <h1>Comment fonctionne la plateforme au quotidien</h1>
        <p className="landing-lead">
          VoltPark rassemble dans une interface claire tout ce dont un conducteur a besoin pour localiser une
          borne, recharger son véhicule et suivre ses factures sans effort.
        </p>
      </header>

      <section className="card card--padded" aria-labelledby="journey-title">
        <h2 id="journey-title" className="card__title">
          Votre parcours en 4 étapes
        </h2>
        <div className="landing-steps">
          {steps.map((item) => (
            <div key={item.step} className="landing-step">
              <span className="landing-step__num">{item.step}</span>
              <h3>{item.title}</h3>
              <p className="muted">{item.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section aria-labelledby="spaces-title">
        <h2 id="spaces-title" className="section-title">
          Les espaces clés de l’application
        </h2>
        <div className="landing-grid landing-grid--2">
          {spaces.map(({ icon: Icon, badge, title, text }) => (
            <article key={title} className="card card--padded landing-card">
              <div className="landing-card__top">
                <span className="landing-card__icon tone-accent" aria-hidden>
                  <Icon size={20} strokeWidth={ICON_STROKE} />
                </span>
                <Pill tone="neutral" small>
                  {badge}
                </Pill>
              </div>
              <h3>{title}</h3>
              <p className="muted">{text}</p>
            </article>
          ))}
        </div>
      </section>

      <div className="landing-cta card card--padded">
        <div>
          <h2>Découvrir VoltPark sur le terrain</h2>
          <p className="muted">Ouvrez la carte pour consulter les stations et bornes disponibles autour de vous.</p>
        </div>
        <div className="landing-cta__actions">
          <button type="button" className="btn btn--primary" onClick={onEnterApp}>
            Accéder à la carte <ArrowRight size={16} strokeWidth={ICON_STROKE} aria-hidden />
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
        <Pill tone="accent" icon={<Mail size={14} strokeWidth={ICON_STROKE} aria-hidden />}>
          Contact
        </Pill>
        <h1>Contacter le service VoltPark</h1>
        <p className="landing-lead">
          Une question sur nos stations, la création de votre badge RFID ou votre facturation ? Notre équipe
          vous répond rapidement.
        </p>
      </header>

      <div className="landing-contact">
        <div className="stack">
          <div className="card card--padded landing-card">
            <span className="landing-card__icon tone-accent" aria-hidden>
              <Mail size={20} strokeWidth={ICON_STROKE} />
            </span>
            <h2>Messagerie directe</h2>
            <p className="muted">
              Écrivez-nous à : <a href="mailto:contact@voltpark.tn">contact@voltpark.tn</a>
            </p>
          </div>
          <div className="card card--padded landing-card">
            <span className="landing-card__icon tone-info" aria-hidden>
              <MapPin size={20} strokeWidth={ICON_STROKE} />
            </span>
            <h2>Zone de couverture</h2>
            <p className="muted">Autoroute A1 (Tunis – Sfax), Grand Tunis et Sfax, Tunisie.</p>
          </div>
          <div className="card card--padded landing-card">
            <span className="landing-card__icon tone-success" aria-hidden>
              <Headphones size={20} strokeWidth={ICON_STROKE} />
            </span>
            <h2>Assistance conducteurs</h2>
            <p className="muted">
              Support dédié 7j/7 pour l’activation de votre badge, vos réservations et le suivi de vos
              factures.
            </p>
          </div>
        </div>

        <section className="card card--padded" aria-labelledby="contact-form-title">
          <h2 id="contact-form-title" className="card__title">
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
                  placeholder="Stations, badge RFID, réservation…"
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
                  <Send size={16} strokeWidth={ICON_STROKE} aria-hidden /> Envoyer le message
                </button>
              </div>
            </form>
          )}
        </section>
      </div>
    </div>
  )
}
