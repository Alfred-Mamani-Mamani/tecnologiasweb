import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../supabase';
import MapaInteractivo from '../components/MapaInteractivo';
import TarjetaReporte from '../components/TarjetaReporte';
import { esCuentaMaestra } from '../components/Navbar';

// Calcula distancia en metros entre dos coordenadas (Haversine)
function calcularDistanciaMetros(lat1, lon1, lat2, lon2) {
  const R = 6371e3;
  const rad = Math.PI / 180;
  const dLat = (lat2 - lat1) * rad;
  const dLon = (lon2 - lon1) * rad;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * rad) * Math.cos(lat2 * rad) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export default function Reportes({ usuario }) {
  const navigate = useNavigate();
  const esOficial = esCuentaMaestra(usuario);

  const [reportes, setReportes] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [errorCarga, setErrorCarga] = useState('');
  const [enviando, setEnviando] = useState(false);

  const [comuna, setComuna] = useState('Iquique');
  const [localidad, setLocalidad] = useState('');
  const [buscandoDireccion, setBuscandoDireccion] = useState(false);
  const [sector, setSector] = useState('');
  const [punto, setPunto] = useState(null);
  const [cercanosEnMapa, setCercanosEnMapa] = useState([]);
  const [tipo, setTipo] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [fotoFile, setFotoFile] = useState(null);

  const [filtroComuna, setFiltroComuna] = useState('Todas');
  const [filtroEstado, setFiltroEstado] = useState('Todos');
  const [busqueda, setBusqueda] = useState('');

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (!data.session) navigate('/login');
    });
    cargarReportes();

    const canal = supabase
      .channel('reportes-live')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'accidentes' }, () => {
        cargarReportes();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(canal);
    };
  }, []);
useEffect(() => {
    if (!punto) {
      setCercanosEnMapa([]);
      return;
    }

    const cercanos = reportes
      .map((rep) => {
        if ((rep.estado || 'Pendiente').toLowerCase() !== 'pendiente') return null;
        const matchRep = (rep.ubicacion || '').match(/Lat:\s*(-?\d+(?:\.\d+)?).*?Long:\s*(-?\d+(?:\.\d+)?)/i);
        if (!matchRep) return null;
        const dist = Math.round(
          calcularDistanciaMetros(punto.lat, punto.lng, Number(matchRep[1]), Number(matchRep[2]))
        );
        return dist <= 250 ? { ...rep, distanciaMetros: dist } : null;
      })
      .filter(Boolean);

    setCercanosEnMapa(cercanos);
  }, [punto, reportes]);
  const cargarReportes = async () => {
    setCargando(true);
    const { data, error } = await supabase
      .from('accidentes')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      setErrorCarga('Error al sincronizar reportes con Supabase: ' + error.message);
      setCargando(false);
      return;
    }

    setErrorCarga('');
    const lista = data || [];
    const ahora = Date.now();
    const limite24h = 24 * 60 * 60 * 1000;

    // Purga automática de reportes resueltos con 24h o más de antigüedad
    const vencidos = lista.filter(
      (r) => r.estado === 'Resuelto' && r.created_at && ahora - new Date(r.created_at).getTime() >= limite24h
    );

    if (vencidos.length > 0) {
      const idsVencidos = vencidos.map((v) => v.id);
      await supabase.from('accidentes').delete().in('id', idsVencidos);
      setReportes(lista.filter((r) => !idsVencidos.includes(r.id)));
    } else {
      setReportes(lista);
    }

    setCargando(false);
  };

  // Al hacer clic en el mapa: guarda coordenadas y autocompleta dirección
  const manejarSeleccionMapa = async (lat, lng) => {
    const latNum = Number(lat);
    const lngNum = Number(lng);
    setPunto({ lat: latNum, lng: lngNum });
    setSector(`Coordenadas: [Lat: ${lat}, Long:${lng}]`);

    setBuscandoDireccion(true);
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${latNum}&lon=${lngNum}&accept-language=es`
      );
      if (res.ok) {
        const data = await res.json();
        const addr = data.address || {};
        const calle = addr.road || addr.pedestrian || addr.suburb || addr.neighbourhood || addr.hamlet || '';
        const numero = addr.house_number ? ` #${addr.house_number}` : '';
        const sectorDetectado = calle ? `${calle}${numero}` : 'Sector georreferenciado';
        setLocalidad(sectorDetectado);

        const textoLugar = `${addr.city || ''} ${addr.town || ''} ${addr.village || ''} ${addr.county || ''}`.toLowerCase();
        if (textoLugar.includes('hospicio')) setComuna('Alto Hospicio');
        else if (textoLugar.includes('pozo almonte')) setComuna('Pozo Almonte');
        else if (textoLugar.includes('pica')) setComuna('Pica');
        else if (textoLugar.includes('huara')) setComuna('Huara');
        else if (textoLugar.includes('camiña')) setComuna('Camiña');
        else if (textoLugar.includes('colchane')) setComuna('Colchane');
        else if (textoLugar.includes('iquique')) setComuna('Iquique');
      }
    } catch {
      if (!localidad) setLocalidad('Punto georreferenciado');
    }
    setBuscandoDireccion(false);
  };

  const convertirBase64 = (file) =>
    new Promise((res, rej) => {
      const r = new FileReader();
      r.readAsDataURL(file);
      r.onload = () => res(r.result);
      r.onerror = rej;
    });

  const anonimizar = (file) =>
    new Promise((res) => {
      const img = new Image();
      img.src = URL.createObjectURL(file);
      img.onload = () => {
        const c = document.createElement('canvas');
        const ctx = c.getContext('2d');
        c.width = img.width;
        c.height = img.height;
        ctx.drawImage(img, 0, 0);
        ctx.fillStyle = 'rgba(0,0,0,0.6)';
        ctx.filter = 'blur(12px)';
        ctx.fillRect(img.width * 0.2, img.height * 0.5, img.width * 0.6, img.height * 0.35);
        res(c.toDataURL('image/jpeg', 0.85));
      };
    });

  const manejarEnvio = async (e) => {
    e.preventDefault();

    const matchActual = sector.match(/Lat:\s*(-?\d+\.\d+),\s*Long:\s*(-?\d+\.\d+)/);
    if (!punto && !matchActual) {
      alert('Por favor, haz clic en el mapa para marcar la ubicación exacta del incidente.');
      return;
    }

    // Confirmación extra si hay un reporte activo del MISMO tipo en la zona cercana
    const duplicadoMismoTipo = cercanosEnMapa.find((rep) => rep.tipo === tipo);
    if (duplicadoMismoTipo) {
      const confirmar = window.confirm(
        `⚠️ Ya existe un reporte activo de "${tipo}" en este mismo sector (${duplicadoMismoTipo.localidad || duplicadoMismoTipo.comuna}).\n\n¿Confirmas que se trata de un incidente diferente y deseas publicarlo?`
      );
      if (!confirmar) return;
    }

    setEnviando(true);
    const fotoPrivada = fotoFile ? await convertirBase64(fotoFile) : null;
    const fotoPublica = fotoFile ? await anonimizar(fotoFile) : null;
    const sectorFinal = localidad.trim() || 'Sector georreferenciado';

    const { error } = await supabase.from('accidentes').insert([
      {
        ubicacion: `${sector} (${sectorFinal}, ${comuna})`,
        tipo,
        descripcion,
        user_id: usuario?.id,
        estado: 'Pendiente',
        imagen: fotoPublica,
        imagen_privada: fotoPrivada,
        comuna,
        localidad: sectorFinal,
        autor_nombre: `Vecino de ${sectorFinal} (${comuna})`,
      },
    ]);

    setEnviando(false);
    if (error) {
      alert('Error: ' + error.message);
    } else {
      alert('¡Reporte ingresado con éxito! Se aplicó anonimización automática a la evidencia.');
      setLocalidad('');
      setSector('');
      setTipo('');
      setDescripcion('');
      setFotoFile(null);
      setPunto(null);
      setCercanosEnMapa([]);
      e.target.reset();
      cargarReportes();
    }
  };

  const marcarResuelto = async (id) => {
    await supabase.from('accidentes').update({ estado: 'Resuelto' }).eq('id', id);
    cargarReportes();
  };

  const eliminarReporte = async (id) => {
    if (window.confirm('¿Desea eliminar este reporte?')) {
      await supabase.from('accidentes').delete().eq('id', id);
      cargarReportes();
    }
  };

  const filtrados = reportes.filter((item) => {
    const cumpleEstado = filtroEstado === 'Todos' || (item.estado || 'Pendiente') === filtroEstado;
    const cumpleComuna = filtroComuna === 'Todas' || item.comuna === filtroComuna;
    const texto = busqueda.toLowerCase().trim();
    const cumpleTexto =
      !texto ||
      (item.tipo || '').toLowerCase().includes(texto) ||
      (item.descripcion || '').toLowerCase().includes(texto) ||
      (item.localidad || '').toLowerCase().includes(texto);
    return cumpleEstado && cumpleComuna && cumpleTexto;
  });

  return (
    <>
      <div className="dashboard-header mb-4">
        <div className="container">
          <span className="badge bg-white bg-opacity-10 text-white border border-light border-opacity-25 px-3 py-1 mb-2 small">
            <i className="bi bi-shield-lock-fill text-warning me-1"></i> ANONIMIZACIÓN AUTOMÁTICA LEY N° 21.718
          </span>
          <h2 className="fw-bold m-0 fs-1">Mapa Territorial de Alertas Comunitarias</h2>
          <p className="text-white-50 m-0 mt-1 fs-5">Plataforma georreferenciada de la Región de Tarapacá</p>
        </div>
      </div>

      <div className="container-fluid px-3 px-lg-5 my-4" style={{ maxWidth: '1400px' }}>
        <div className="row g-4 align-items-start">
          {/* COLUMNA IZQUIERDA: Mapa y Formulario */}
          <div className="col-lg-5">
            <div className="card card-sirve">
              <div className="card-header card-header-sirve">
                <span><i className="bi bi-plus-circle-fill text-warning me-2"></i> Registrar Incidente en la Vía (SIRVE-3)</span>
              </div>
              <div className="card-body p-4">
                <form onSubmit={manejarEnvio}>
                  <div className="mb-3">
                    <label className="form-label fw-bold text-muted small">
                      1. MARQUE EL PUNTO EN EL MAPA (AUTOCOMPLETA DIRECCIÓN):
                    </label>
                    <MapaInteractivo
                      reportes={filtrados}
                      puntoSeleccionado={punto}
                      onSeleccionarPunto={manejarSeleccionMapa}
                    />
                    <div className="mt-2 d-flex align-items-center justify-content-between bg-light border rounded-2 px-3 py-2 small">
                      {punto ? (
                        <span className="text-success fw-semibold">
                          <i className="bi bi-geo-alt-fill me-1"></i>
                          Punto fijado en el mapa ({Number(punto.lat).toFixed(4)}, {Number(punto.lng).toFixed(4)})
                        </span>
                      ) : (
                        <span className="text-muted">
                          <i className="bi bi-hand-index-thumb me-1"></i>
                          Haz clic sobre la calle o ruta del mapa para ubicar el incidente
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Aviso inmediato si ya existen reportes activos a menos de 250 metros */}
                  {cercanosEnMapa.length > 0 && (
                    <div className="alert alert-warning border-warning py-2 px-3 small mb-3 shadow-sm">
                      <div className="fw-bold mb-1">
                        <i className="bi bi-exclamation-triangle-fill me-1"></i>
                        ¡Atención! Hay {cercanosEnMapa.length} reporte(s) activo(s) a menos de 250 m:
                      </div>
                      <ul className="mb-1 ps-3">
                        {cercanosEnMapa.map((c) => (
                          <li key={c.id}>
                            <strong>{c.tipo}</strong> — {c.localidad || c.comuna} ({c.distanciaMetros} m)
                          </li>
                        ))}
                      </ul>
                      <span className="text-muted">Si es un incidente diferente, puedes continuar normalmente.</span>
                    </div>
                  )}

                  <div className="row g-2 mb-3">
                    <div className="col-md-5">
                      <label className="form-label fw-bold text-muted small">COMUNA:</label>
                      <select className="form-select bg-light" value={comuna} onChange={(e) => setComuna(e.target.value)}>
                        <option value="Iquique">Iquique</option>
                        <option value="Alto Hospicio">Alto Hospicio</option>
                        <option value="Pozo Almonte">Pozo Almonte</option>
                        <option value="Pica">Pica</option>
                        <option value="Huara">Huara</option>
                        <option value="Camiña">Camiña</option>
                        <option value="Colchane">Colchane</option>
                      </select>
                    </div>
                    <div className="col-md-7">
                      <label className="form-label fw-bold text-muted small">
                        DIRECCIÓN / SECTOR {buscandoDireccion && <span className="text-primary">(Detectando...)</span>}:
                      </label>
                      <input
                        type="text"
                        className="form-control bg-light"
                        placeholder="Se completa al hacer clic en el mapa"
                        required
                        value={localidad}
                        onChange={(e) => setLocalidad(e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="mb-3">
                    <label className="form-label fw-bold text-muted small">
                      <i className="bi bi-exclamation-triangle-fill text-warning me-1"></i> TIPO DE INCIDENTE:
                    </label>
                    <select className="form-select bg-light" value={tipo} onChange={(e) => setTipo(e.target.value)} required>
                      <option value="">-- Seleccione la categoría --</option>
                      <optgroup label="🛣️ Infraestructura y Vialidad">
                        <option value="Bache / Pavimento Dañado">Bache / Pavimento Dañado en Carretera</option>
                        <option value="Derrumbe / Desprendimiento">Derrumbe / Desprendimiento de Rocas</option>
                        <option value="Semáforo Defectuoso">Semáforo Defectuoso / Sin Luz</option>
                        <option value="Señalética / Barrera Dañada">Señalética / Barrera de Contención Dañada</option>
                      </optgroup>
                      <optgroup label="🌧️ Emergencias Clima y Agua">
                        <option value="Acumulación de Agua / Anegamiento">Acumulación de Agua / Anegamiento por Lluvia</option>
                        <option value="Fuga de Agua / Alcantarillado">Fuga de Agua Potable / Colapso Alcantarillado</option>
                        <option value="Inundación de Calzada">Inundación en Calzada o Sector</option>
                      </optgroup>
                      <optgroup label="⚡ Servicios Básicos">
                        <option value="Falla de Alumbrado Público">Falla de Alumbrado Público / Oscuridad</option>
                        <option value="Cables Caídos / Postación en Riesgo">Cables Eléctricos Caídos / Postación Dañada</option>
                      </optgroup>
                      <optgroup label="🚨 Seguridad y Medio Ambiente">
                        <option value="Accidente Vehicular / Abandono">Accidente de Tránsito / Vehículo Abandonado</option>
                        <option value="Microbasural / Escombros">Microbasural / Acumulación Voluminosa de Escombros</option>
                        <option value="Riesgo de Derrumbe Estructural">Riesgo de Derrumbe Estructural / Muro Inestable</option>
                      </optgroup>
                    </select>
                  </div>

                  <div className="mb-3">
                    <label className="form-label fw-bold text-muted small">DESCRIPCIÓN:</label>
                    <textarea
                      className="form-control bg-light"
                      rows="2"
                      placeholder="Describe brevemente la emergencia o riesgo vial..."
                      required
                      value={descripcion}
                      onChange={(e) => setDescripcion(e.target.value)}
                    />
                  </div>

                  <div className="mb-4">
                    <label className="form-label fw-bold text-muted small">EVIDENCIA FOTOGRÁFICA (OPCIONAL):</label>
                    <input type="file" className="form-control bg-light" accept="image/*" onChange={(e) => setFotoFile(e.target.files[0])} />
                  </div>

                  <button type="submit" disabled={enviando} className="btn btn-sirve-primary w-100 py-3">
                    {enviando ? 'Procesando y anonimizando...' : 'Enviar Reporte Georreferenciado'}
                  </button>
                </form>
              </div>
            </div>
          </div>

          {/* COLUMNA DERECHA: Feed en Vivo */}
          <div className="col-lg-7">
            <div className="card card-sirve">
              <div className="card-header card-header-sirve p-3 d-flex flex-wrap justify-content-between align-items-center gap-2">
                <span className="fw-bold fs-5 d-flex align-items-center">
                  <span className="live-pulse"></span> Reportes en Vivo ({filtrados.length})
                </span>
                <div className="d-flex flex-wrap gap-2">
                  <input
                    type="search"
                    className="form-control form-control-sm bg-white text-dark border-0"
                    style={{ minWidth: '170px' }}
                    placeholder="Buscar sector o tipo..."
                    value={busqueda}
                    onChange={(e) => setBusqueda(e.target.value)}
                  />
                  <select
                    className="form-select form-select-sm bg-light text-dark border-0 fw-semibold"
                    style={{ minWidth: '155px' }}
                    value={filtroComuna}
                    onChange={(e) => setFiltroComuna(e.target.value)}
                  >
                    <option value="Todas">Todas las Comunas</option>
                    <option value="Iquique">Iquique</option>
                    <option value="Alto Hospicio">Alto Hospicio</option>
                    <option value="Pozo Almonte">Pozo Almonte</option>
                    <option value="Pica">Pica</option>
                    <option value="Huara">Huara</option>
                    <option value="Camiña">Camiña</option>
                    <option value="Colchane">Colchane</option>
                  </select>
                  <select
                    className="form-select form-select-sm bg-light text-dark border-0 fw-semibold"
                    style={{ minWidth: '120px' }}
                    value={filtroEstado}
                    onChange={(e) => setFiltroEstado(e.target.value)}
                  >
                    <option value="Todos">Todos</option>
                    <option value="Pendiente">Pendientes</option>
                    <option value="Resuelto">Resueltos</option>
                  </select>
                  <button onClick={cargarReportes} className="btn btn-outline-light btn-sm" title="Actualizar">
                    <i className="bi bi-arrow-clockwise"></i>
                  </button>
                </div>
              </div>

              <div className="card-body p-3" style={{ maxHeight: '820px', overflowY: 'auto' }}>
                <div className="d-flex flex-column gap-3">
                  {cargando && <div className="p-4 text-center bg-light rounded-3 text-muted">Cargando reportes desde Supabase...</div>}
                  {errorCarga && <div className="alert alert-danger m-0">{errorCarga}</div>}
                  {!cargando && !errorCarga && filtrados.length === 0 && (
                    <div className="p-4 text-center bg-light rounded-3 text-muted">No hay reportes que coincidan con el filtro actual.</div>
                  )}
                  {filtrados.map((item) => (
                    <TarjetaReporte
                      key={item.id}
                      item={item}
                      usuario={usuario}
                      esOficial={esOficial}
                      onMarcarResuelto={marcarResuelto}
                      onEliminar={eliminarReporte}
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}