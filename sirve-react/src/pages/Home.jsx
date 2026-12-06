import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../supabase';
import MapaInteractivo from '../components/MapaInteractivo';

const NOTICIAS_RESPALDO = [
  {
    id: '1',
    fuente: 'MOP / Vialidad Tarapacá',
    badge: 'badge-mop',
    icono: 'bi-truck',
    tiempo: '04 Dic 2026',
    titulo: 'Operativo MOP traslada 16 cargas sobredimensionadas entre Iquique y Alto Hospicio',
    resumen: 'Coordinación entre Vialidad, Carabineros y concesionaria resguardó el tránsito desde el Puerto hacia Ruta A-16 y Pozo Almonte.',
    comuna: 'Alto Hospicio',
    sector: 'Ruta A-16 / Alto Hospicio',
    url: 'https://radiopaulina.cl/2026/12/04/cargas-sobredimensionadas-puerto-iquique-mop/',
  },
  {
    id: '2',
    fuente: 'Vialidad / Ruta 1',
    badge: 'badge-senapred',
    icono: 'bi-sign-stop-fill',
    tiempo: '01 Dic 2026',
    titulo: 'Cortes programados y obras de seguridad vial en Ruta 1 al sur de Iquique',
    resumen: 'Trabajos contemplan mejora de trazados, repavimentación, muros de contención y saneamiento de aguas lluvias.',
    comuna: 'Iquique',
    sector: 'Ruta 1 / Borde Costero',
    url: 'https://radiopaulina.cl/2026/12/01/ruta-1-tendra-cortes-totales-de-transito-al-norte-de-tocopilla-desde-este-jueves/',
  },
  {
    id: '3',
    fuente: 'Muni Alto Hospicio',
    badge: 'badge-muni',
    icono: 'bi-cone-striped',
    tiempo: 'Nov 2026',
    titulo: 'Plan de bacheo de emergencia recupera más de 3.200 m² de calzadas en Alto Hospicio',
    resumen: 'Obras con fondos de emergencia del Gobierno Regional reparan pavimentos dañados en arterias principales y Cuesta El Pampino.',
    comuna: 'Alto Hospicio',
    sector: 'Alto Hospicio / Cuesta El Pampino',
    url: 'https://radiopaulina.cl/2026/11/24/alto-hospicio-aprueba-bacheo-de-emergencia-para-mas-de-3-200-metros-cuadrados-de-calles-danadas-por-el-sistema-frontal/',
  },
];

export default function Home() {
  const [comunaFiltro, setComunaFiltro] = useState('Todas');
  const [noticiasReales, setNoticiasReales] = useState(NOTICIAS_RESPALDO);
  const [reportesEnvivo, setReportesEnvivo] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');

  const cargarNoticiasReales = async () => {
    try {
      // Consulta enfocada exclusivamente en carreteras, rutas y tránsito de Tarapacá
      const query = encodeURIComponent(
        '("Ruta A-16" OR "Ruta 1" OR "Ruta 5" OR "Cuesta El Pampino" OR "bacheo" OR "corte de tránsito" OR "vialidad") ("Iquique" OR "Alto Hospicio" OR "Tarapacá" OR "Pozo Almonte")'
      );
      const rssUrl = encodeURIComponent(
        `https://news.google.com/rss/search?q=${query}&hl=es-419&gl=CL&ceid=CL:es-419`
      );
      const res = await fetch(`https://api.rss2json.com/v1/api.json?rss_url=${rssUrl}`);
      if (!res.ok) throw new Error('Error feed noticias');
      const json = await res.json();

      if (json.status === 'ok' && Array.isArray(json.items) && json.items.length > 0) {
        // Ordenar de la más reciente a la más antigua
        const ordenadas = [...json.items].sort(
          (a, b) => new Date(b.pubDate) - new Date(a.pubDate)
        );

        const formateadas = ordenadas.slice(0, 3).map((item, idx) => {
          const textoCompleto = `${item.title} ${item.description || ''}`;
          let comunaDetectada = 'Iquique';
          if (/hospicio|pampino|a-16/i.test(textoCompleto)) comunaDetectada = 'Alto Hospicio';
          else if (/pozo almonte|tamarugal|ruta 5/i.test(textoCompleto)) comunaDetectada = 'Pozo Almonte';
          else if (/pica/i.test(textoCompleto)) comunaDetectada = 'Pica';
          else if (/huara/i.test(textoCompleto)) comunaDetectada = 'Huara';
          else if (/colchane/i.test(textoCompleto)) comunaDetectada = 'Colchane';

          const limpiarHtml = (html) => html.replace(/<[^>]*>?/gm, '').trim();
          const resumenLimpio = limpiarHtml(item.description || '');

          return {
            id: item.guid || String(idx),
            fuente: item.author || 'Vialidad / Prensa Tarapacá',
            badge: idx === 0 ? 'badge-mop' : idx === 1 ? 'badge-senapred' : 'badge-muni',
            icono: idx === 0 ? 'bi-truck' : idx === 1 ? 'bi-sign-stop-fill' : 'bi-cone-striped',
            tiempo: item.pubDate
              ? new Date(item.pubDate).toLocaleDateString('es-CL', { day: '2-digit', month: 'short', year: 'numeric' })
              : 'Reciente',
            titulo: item.title.split(' - ')[0],
            resumen: resumenLimpio ? resumenLimpio.slice(0, 135) + '...' : 'Boletín de contingencia vial y estado de rutas en la Región de Tarapacá.',
            comuna: comunaDetectada,
            sector: comunaDetectada,
            url: item.link,
          };
        });
        setNoticiasReales(formateadas);
      }
    } catch {
      setNoticiasReales(NOTICIAS_RESPALDO);
    }
  };

  const cargarReportesHome = async () => {
    const { data, error: fallo } = await supabase
      .from('accidentes')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(6);

    if (fallo) {
      setError('No se pudieron cargar las alertas comunitarias.');
    } else {
      setError('');
      setReportesEnvivo(data || []);
    }
    setCargando(false);
  };

  useEffect(() => {
    cargarNoticiasReales();
    cargarReportesHome();

    const canal = supabase
      .channel('home-accidentes-live')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'accidentes' }, () => {
        cargarReportesHome();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(canal);
    };
  }, []);

  const noticias = comunaFiltro === 'Todas'
    ? noticiasReales
    : noticiasReales.filter((n) => n.comuna === comunaFiltro || n.sector.includes(comunaFiltro));

  const reportes = comunaFiltro === 'Todas'
    ? reportesEnvivo
    : reportesEnvivo.filter((r) => r.comuna === comunaFiltro);

  return (
    <>
      <div className="ticker-bar">
        <div className="container d-flex justify-content-between align-items-center">
          <div>
            <span className="badge bg-danger text-uppercase me-2">
              <i className="bi bi-broadcast"></i> Última Hora
            </span>
            <span className="small">Monitoreo continuo de rutas, carreteras y emergencias en Tarapacá.</span>
          </div>
          <div className="d-none d-md-flex align-items-center text-white-50 small">
            <span className="live-pulse"></span> Conectado en vivo
          </div>
        </div>
      </div>

      <div className="hero-diario">
        <div className="container">
          <div className="row align-items-center g-4">
            <div className="col-lg-8">
              <span className="badge bg-white bg-opacity-10 text-white border border-light border-opacity-25 px-3 py-1 mb-2 small">
                <i className="bi bi-rss-fill text-warning me-1"></i> BOLETÍN VIAL Y PRENSA REGIONAL EN VIVO
              </span>
              <h1 className="fw-bold fs-1 m-0">Diario Oficial de Emergencias e Incidentes</h1>
              <p className="text-white-50 mt-2 fs-5 m-0">
                Consolidado en tiempo real de estado de rutas en Tarapacá, MOP Vialidad y la Red Ciudadana.
              </p>
            </div>
            <div className="col-lg-4">
              <div className="bg-white bg-opacity-10 p-3 rounded-4 border border-light border-opacity-25 shadow-sm">
                <small className="text-white-50 d-block fw-semibold">
                  <i className="bi bi-geo-alt-fill text-warning me-1"></i> ESTADO VIAL REGIONAL
                </small>
                <strong className="fs-5 text-warning">Monitoreo Activo de Rutas</strong>
                <small className="d-block text-white-50 mt-1">
                  Ruta A-16, Ruta 1, Ruta 5 Norte y reportes vecinales
                </small>
              </div>
            </div>
          </div>
        </div>
      </div>

      <main className="container my-5">
        {/* Mapa Público de Consulta en Tiempo Real */}
<div className="card border-0 shadow-sm rounded-4 p-3 p-md-4 mb-4 bg-white">
  <div className="d-flex flex-wrap justify-content-between align-items-center mb-3 gap-2">
    <div>
      <h5 className="fw-bold text-dark m-0">
        <i className="bi bi-map-fill text-danger me-2"></i>
        Mapa Regional de Incidentes Activos (Acceso Público)
      </h5>
      <small className="text-muted">
        Visualiza en tiempo real los reportes geolocalizados en Tarapacá. Inicia sesión para publicar o gestionar alertas.
      </small>
    </div>
    <Link to="/reportes" className="btn btn-outline-danger btn-sm fw-bold">
      <i className="bi bi-plus-circle me-1"></i> Reportar Incidente
    </Link>
  </div>

  <MapaInteractivo
    reportes={reportes}
    puntoSeleccionado={null}
    onSeleccionarPunto={() => {}}
  />
</div>
        <div className="d-flex flex-wrap justify-content-between align-items-center mb-4 gap-3 bg-white p-3 rounded-4 shadow-sm border">
          <div>
            <h5 className="fw-bold m-0 text-dark">
              <i className="bi bi-funnel-fill text-danger me-2"></i>Contingencia Vial y Alertas por Comuna
            </h5>
          </div>
          <select
            className="form-select bg-light fw-bold"
            style={{ maxWidth: '260px' }}
            value={comunaFiltro}
            onChange={(e) => setComunaFiltro(e.target.value)}
          >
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

        {error && <div className="alert alert-danger rounded-3">{error}</div>}
        {cargando && <p className="text-muted text-center py-3">Sincronizando noticias viales y alertas en vivo...</p>}

        <div className="row g-4">
          {noticias.map((n) => (
            <div className="col-md-6 col-lg-4" key={n.id}>
              <div className="card card-noticia p-4 h-100">
                <div className="d-flex justify-content-between align-items-center mb-3">
                  <span className={`badge badge-fuente ${n.badge}`}>
                    <i className={`bi ${n.icono} me-1`}></i> {n.fuente}
                  </span>
                  <small className="text-muted">{n.tiempo}</small>
                </div>
                <h5 className="fw-bold text-dark">{n.titulo}</h5>
                <p className="text-muted small">{n.resumen}</p>
                <div className="border-top pt-3 mt-auto d-flex justify-content-between align-items-center">
                  <span className="badge bg-light text-dark border">{n.sector}</span>
                  <a href={n.url} target="_blank" rel="noreferrer" className="small fw-bold text-decoration-none">
                    Leer noticia real ↗
                  </a>
                </div>
              </div>
            </div>
          ))}

          {!cargando && reportes.map((rep) => (
            <div className="col-md-6 col-lg-4" key={rep.id}>
              <div className="card card-noticia p-4 h-100">
                <div className="d-flex justify-content-between align-items-center mb-3">
                  <span className="badge badge-fuente badge-alerta">
                    <i className="bi bi-people-fill me-1"></i> Alerta Vecinal S.I.R.V.E.
                  </span>
                  <span className={`badge ${rep.estado === 'Resuelto' ? 'bg-success' : 'bg-warning text-dark'}`}>
                    {rep.estado || 'Pendiente'}
                  </span>
                </div>
                <h5 className="fw-bold text-dark">{rep.tipo}</h5>
                <p className="text-muted small">{rep.descripcion}</p>
                <div className="border-top pt-3 mt-auto d-flex justify-content-between align-items-center">
                  <span className="badge bg-light text-dark border">{rep.comuna || 'Tarapacá'}</span>
                  <Link to="/reportes" className="small fw-bold text-danger text-decoration-none">
                    Ver en Mapa →
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="cta-banner-sirve text-white p-4 p-md-5 mt-5 text-center">
          <h2 className="fw-bold fs-2">¿Presencias una emergencia o daño en la vía?</h2>
          <p className="text-white-50 fs-5 mb-4 mx-auto" style={{ maxWidth: '700px' }}>
            Sube tu reporte georreferenciado al mapa regional con anonimización automática según la Ley N° 21.718.
          </p>
          <div className="d-flex justify-content-center gap-3 flex-wrap">
            <Link to="/reportes" className="btn btn-sirve-accent btn-lg text-decoration-none">
              <i className="bi bi-geo-alt-fill me-1"></i> Ir al Mapa de Reportes
            </Link>
            <Link to="/registro" className="btn btn-outline-light btn-lg rounded-3">
              <i className="bi bi-person-plus-fill me-1"></i> Registrarme como Vecino
            </Link>
          </div>
        </div>

        <div className="legal-banner mt-5 shadow-sm">
          <h5 className="fw-bold text-dark mb-1">
            <i className="bi bi-shield-lock-fill text-success me-2"></i>
            Protección de Datos Personales (Ley N° 19.628 y Reforma Ley N° 21.718)
          </h5>
          <p className="text-muted small m-0">
            Las fotografías publicadas por la comunidad son procesadas con difuminado automático de privacidad (caras y patentes).
          </p>
        </div>
      </main>
    </>
  );
}