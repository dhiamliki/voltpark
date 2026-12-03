export type Driver = {
  id: number
  name: string
  email: string
  badgeId: string
  phoneNumber: string | null
  blocked: boolean
  badgeActive: boolean
  createdAt: string
}

export type Charger = {
  id: string
  status: string
  maxPowerKw: number
  connectorType: string | null
}

export type Station = {
  id: number
  name: string
  address: string
  city: string | null
  latitude: number | null
  longitude: number | null
  pricePerKwh: number
  peakPricePerKwh: number
  offPeakPricePerKwh: number
  idleFeePerMinute: number
  chargers: Charger[]
}

export type ChargingSession = {
  id: string
  driverId: number
  chargerId: string
  status: string
  totalEnergyKwh: number | null
  createdAt: string
}

export type Invoice = {
  id: number
  sessionId: string
  driverId: number
  totalAmount: number
  currency: string
  status: string
  issuedAt: string
}

export type Overview = {
  drivers: Driver[]
  stations: Station[]
  sessions: ChargingSession[]
  invoices: Invoice[]
  metrics: {
    driverCount: number
    stationCount: number
    sessionCount: number
    revenue: number
  }
  stationInvoices: {
    stationId: number
    station: string
    city: string
    totalAmount: number
    currency: string
  }[]
}

export type CreateDriverInput = {
  name: string
  email: string
  phoneNumber?: string
}
