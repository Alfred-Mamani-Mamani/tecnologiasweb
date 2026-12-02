import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../supabase';

const NOTICIAS = [
  { id: '1', fuente: 'SENAPRED Tarapacá', badge: 'badge-senapred', icono: 'bi-broadcast', tiempo: 'Hace 20 min', titulo: 'Alerta por precipitaciones estivales en precordillera', resumen: 'Se prevén chubascos y tormentas eléctricas en Pozo Almonte, Pica y Camiña.', comuna: 'Pozo Almonte', sector: 'El Tamarugal', url: 'https://senapred.cl' },
  { id: '2', fuente: 'MOP / Vialidad', badge: 'badge-mop', icono: 'bi-truck', tiempo: 'Hace 1 hora', titulo: 'Trabajos de bacheo y reparación en Ruta A-16', resumen: 'Mantenimiento de calzada en la bajada de Alto Hospicio a Iquique.', comuna: 'Alto Hospicio', sector: 'Alto Hospicio / Iquique', url: 'https://mop.cl' },
  { id: '3', fuente: 'Muni Iquique', badge: 'badge-muni', icono: 'bi-building', tiempo: 'Hace 3 horas', titulo: 'Aviso de Marejadas en el litoral costero', resumen: 'Autoridad Marítima de Iquique llama a la precaución en el borde costero.', comuna: 'Iquique', sector: 'Iquique', url: 'https://iquique.cl' },
];

export default function Home() {
  const [comunaFiltro, setComunaFiltro] = useState('Todas');
  const [reportesEnvivo, setReportesEnvivo] = useState([]);

  useEffect(() => {
    supabase.from('accidentes').select('*').order('created_at', { ascending: false }).limit(6)
      .then(({ data }) => setReportesEnvivo(data || []));
  }, []);

  const noticias = comunaFiltro === 'Todas' ? NOTICIAS : NOTICIAS.filter((n) => n.comuna === comunaFiltro || n.sector.includes(comunaFiltro));
  const reportes = comunaFiltro === 'Todas' ? reportesEnvivo : reportesEnvivo.filter((r) => r.comuna === comunaFiltro);

  return (
    <>
      <div className="ticker-bar">
        <div className="container d-flex justify-content-between">
          <div><span className="badge bg-danger text-uppercase me-2"><i className="bi bi-broadcast"></i> Última Hora</span><span className="small">Monitoreo continuo de emergencias en la Región de Tarapacá.</span></div>
          <div className="d-none d-md-block text-white-50 small"><i className="bi bi-clock me-1"></i> Actualizado en vivo</div>
        </div>
      </div>

      <div className="hero-diario">
        <div className="container">
          <div className="row align-items-center g-4">
            <div className="col-lg-8">
              <span className="badge bg-white bg-opacity-10 text-white border border-light border-opacity-25 px-3 py-1 mb-2 small"><i className="bi bi-rss-fill text-warning me-1"></i> BOLETÍN OFICIAL Y PRENSA REGIONAL</span>
              <h1 className="fw-bold fs-1 m-0">Diario Oficial de Emergencias e Incidentes</h1>
              <p className="text-white-50 mt-2 fs-5 m-0">Consolidado de noticias de SENAPRED, MOP, Municipios y la Red Ciudadana.</p>
            </div>
            <div className="col-lg-4">
              <div className="bg-white bg-opacity-10 p-3 rounded-3 border border-light border-opacity-25">
                <small className="text-white-50 d-block"><i className="bi bi-geo-alt-fill text-danger me-1"></i> ESTADO REGIONAL</small>
                <strong className="fs-5 text-warning">Alerta Temprana Preventiva</strong>
                <small className="d-block text-white-50 mt-1">Lluvias estivales en precordillera / Marejadas en costa</small>
              </div>
            </div>
          </div>
        </div>
      </div>

      <main className="container my-5">
        <div className="d-flex flex-wrap justify-content-between align-items-center mb-4 gap-3 bg-white p-3 rounded-3 shadow-sm border">
          <div><h5 className="fw-bold m-0"><i className="bi bi-funnel-fill text-primary me-1"></i> Noticias y Alertas por Comuna</h5></div>
          <select className="form-select bg-light fw-bold" style={{ maxWidth: '250px' }} value={comunaFiltro} onChange={(e) => setComunaFiltro(e.target.value)}>
            <option value="Todas">Toda la Región de Tarapacá</option>
            <option value="Iquique">Iquique</option>
            <option value="Alto Hospicio">Alto Hospicio</option>
            <option value="Pozo Almonte">Pozo Almonte</option>
            <option value="Pica">Pica</option>
            <option value="Huara">Huara</option>
            <option value="Colchane">Colchane</option>
            <option value="Camiña">Camiña</option>
          </select>
        </div>

        <div className="row g-4">
          {noticias.map((n) => (
            <div className="col-md-6 col-lg-4" key={n.id}>
              <div className="card card-noticia p-4 h-100">
                <div className="d-flex justify-content-between mb-3"><span className={`badge badge-fuente ${n.badge}`}><i className={`bi ${n.icono} me-1`}></i> {n.fuente}</span><small className="text-muted">{n.tiempo}</small></div>
                <h5 className="fw-bold text-dark">{n.titulo}</h5><p className="text-muted small">{n.resumen}</p>
                <div className="border-top pt-2 mt-auto d-flex justify-content-between"><span className="badge bg-light text-dark border">{n.sector}</span><a href={n.url} target="_blank" rel="noreferrer" className="small fw-bold text-decoration-none">Leer en fuente ↗</a></div>
              </div>
            </div>
          ))}
          {reportes.map((rep) => (
            <div className="col-md-6 col-lg-4" key={rep.id}>
              <div className="card card-noticia p-4 h-100">
                <div className="d-flex justify-content-between mb-3"><span className="badge badge-fuente badge-alerta"><i className="bi bi-people-fill me-1"></i> Alerta Vecinal S.I.R.V.E.</span><small className="text-muted">{rep.estado || 'En vivo'}</small></div>
                <h5 className="fw-bold text-dark">{rep.tipo}</h5><p className="text-muted small">{rep.descripcion}</p>
                <div className="border-top pt-2 mt-auto d-flex justify-content-between"><span className="badge bg-light text-dark border">{rep.comuna || 'Tarapacá'}</span><Link to="/reportes" className="small fw-bold text-danger text-decoration-none">Ver en Mapa →</Link></div>
              </div>
            </div>
          ))}
        </div>

        <div className="bg-dark text-white p-4 p-md-5 rounded-3 mt-5 shadow text-center">
          <h2 className="fw-bold fs-2">¿Presencias una emergencia o daño en la vía?</h2>
          <p className="text-white-50 fs-5 mb-4 mx-auto" style={{ maxWidth: '700px' }}>Sube tu reporte georreferenciado al mapa regional con anonimización automática según la Ley N° 21.718.</p>
          <div className="d-flex justify-content-center gap-3 flex-wrap">
            <Link to="/reportes" className="btn btn-sirve-accent btn-lg text-decoration-none"><i className="bi bi-geo-alt-fill me-1"></i> Ir al Mapa de Reportes</Link>
            <Link to="/registro" className="btn btn-outline-light btn-lg"><i className="bi bi-person-plus-fill me-1"></i> Registrarme como Vecino</Link>
          </div>
        </div>

        <div className="legal-banner mt-5 shadow-sm">
          <h5 className="fw-bold text-dark mb-1"><i className="bi bi-shield-lock-fill text-success me-2"></i>Protección de Datos Personales (Ley N° 19.628 y Reforma Ley N° 21.718)</h5>
          <p className="text-muted small m-0">Las fotografías publicadas por la comunidad son procesadas con difuminado automático de privacidad (caras y patentes).</p>
        </div>
      </main>
    </>
  );
}