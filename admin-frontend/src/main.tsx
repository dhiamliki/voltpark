import { useEffect, useState } from "react";
import { BarChart3, Bolt, Building2, FileText, Users } from "lucide-react";
import "./style.css";

type Overview = {
  drivers: any[];
  stations: any[];
  sessions: any[];
  invoices: any[];
  metrics: {
    driverCount: number;
    stationCount: number;
    sessionCount: number;
    revenue: number;
  };
  stationInvoices: { station: string; totalAmount: number; currency: string }[];
};
const money = (value: number) =>
  `${Number(value ?? 0)
    .toFixed(3)
    .replace(".", ",")} DT`;
function App() {
  const [data, setData] = useState<Overview | null>(null);
  const [error, setError] = useState(false);
  useEffect(() => {
    fetch(
      import.meta.env.VITE_ADMIN_API_URL ||
        "/api/admin/overview",
    )
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then(setData)
      .catch(() => setError(true));
  }, []);
  if (error)
    return (
      <main className="center">
        <h1>Admin indisponible</h1>
        <p>Démarre admin-service puis recharge la page.</p>
      </main>
    );
  if (!data) return <main className="center">Chargement du dashboard…</main>;
  const cards = [
    [Users, "Conducteurs", data.metrics.driverCount],
    [Building2, "Stations", data.metrics.stationCount],
    [Bolt, "Sessions", data.metrics.sessionCount],
    [FileText, "Facturation totale", money(data.metrics.revenue)],
  ];
  return (
    <div className="shell">
      <aside>
        <div className="brand">
          <Bolt /> VoltPark <span>ADMIN</span>
        </div>
        <p>Administration réseau</p>
        <nav>
          <a className="active">
            <BarChart3 /> Tableau de bord
          </a>
          <a>
            <Users /> Conducteurs
          </a>
          <a>
            <Building2 /> Stations & bornes
          </a>
          <a>
            <FileText /> Factures par station
          </a>
        </nav>
      </aside>
      <main>
        <header>
          <div>
            <p className="eyebrow">VUE D’ENSEMBLE</p>
            <h1>Dashboard administrateur</h1>
            <p className="muted">
              Suivez le réseau, les clients et la facturation des stations.
            </p>
          </div>
          <button onClick={() => location.reload()}>Actualiser</button>
        </header>
        <section className="metrics">
          {cards.map(([Icon, label, value]) => {
            const I = Icon as typeof Users;
            return (
              <article>
                <span>
                  <I size={20} />
                </span>
                <p>{label as string}</p>
                <strong>{value as string | number}</strong>
              </article>
            );
          })}
        </section>
        <section className="grid">
          <article className="panel">
            <h2>Facturation par station</h2>
            <table>
              <thead>
                <tr>
                  <th>Station</th>
                  <th>Facture cumulée</th>
                </tr>
              </thead>
              <tbody>
                {data.stationInvoices.map((row) => (
                  <tr>
                    <td>{row.station}</td>
                    <td>{money(row.totalAmount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </article>
          <article className="panel">
            <h2>État des stations</h2>
            {data.stations.map((station) => (
              <div className="station">
                <div>
                  <strong>{station.name}</strong>
                  <small>{station.address}</small>
                </div>
                <b>
                  {station.chargers?.filter(
                    (c: any) => c.status === "AVAILABLE",
                  ).length ?? 0}
                  /{station.chargers?.length ?? 0} libres
                </b>
              </div>
            ))}
          </article>
        </section>
        <section className="panel">
          <h2>Conducteurs</h2>
          <table>
            <thead>
              <tr>
                <th>Nom</th>
                <th>E-mail</th>
                <th>Badge</th>
              </tr>
            </thead>
            <tbody>
              {data.drivers.map((driver) => (
                <tr>
                  <td>{driver.name}</td>
                  <td>{driver.email}</td>
                  <td>
                    <code>{driver.badgeId}</code>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </main>
    </div>
  );
}
export default App;
import { createRoot } from "react-dom/client";
createRoot(document.getElementById("root")!).render(<App />);
