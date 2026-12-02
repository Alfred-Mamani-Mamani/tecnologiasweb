import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../supabase';
import MapaInteractivo from '../components/MapaInteractivo';
import TarjetaReporte from '../components/TarjetaReporte';

export default function Reportes({ usuario }) {
  const navigate = useNavigate();
  const [reportes, setReportes] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [enviando, setEnviando] = useState(false);

  const [comuna, setComuna] = useState('Iquique');
  const [localidad, setLocalidad] = useState('');
  const [sector, setSector] = useState('');
  const [punto, setPunto] = useState(null);
  const [tipo, setTipo] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [fotoFile, setFotoFile] = useState(null);

  const [filtroComuna, setFiltroComuna] = useState('Todas');
  const [filtroEstado, setFiltroEstado] = useState('Todos');

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (!data.session) navigate('/login');
    });
    cargarReportes();
  }, []);

  const cargarReportes = async () => {
    setCargando(true);
    const { data, error } = await supabase
      .from('accidentes')
      .select('*')
      .order('created_at', { ascending: false });
    if (!error && data) setReportes(data);
    setCargando(false);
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
    setEnviando(true);
    const fotoPrivada = fotoFile ? await convertirBase64(fotoFile) : null;
    const fotoPublica = fotoFile ? await anonimizar(fotoFile) : null;

    const { error } = await supabase.from('accidentes').insert([
      {
        ubicacion: `${sector} (${localidad},${comuna})`,
        tipo,
        descripcion,
        user_id: usuario?.id,
        estado: 'Pendiente',
        imagen: fotoPublica,
        imagen_privada: fotoPrivada,
        comuna,
        localidad,
        autor_nombre: `Vecino de ${localidad} (${comuna})`,
      },
    ]);

    setEnviando(false);
    if (error) alert('Error: ' + error.message);
    else {
      alert('¡Reporte ingresado con éxito!');
      setLocalidad('');
      setSector('');
      setTipo('');
      setDescripcion('');
      setFotoFile(null);
      setPunto(null);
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

  const filtrados = reportes.filter(
    (item) =>
      (filtroEstado === 'Todos' || (item.estado || 'Pendiente') === filtroEstado) &&
      (filtroComuna === 'Todas' || item.comuna === filtroComuna)
  );

  return (
    <>
      <div className="dashboard-header mb-4">
        <div className="container">
          <span className="badge bg-white bg-opacity-10 text-white border border-light border-opacity-25 px-3 py-1 mb-2 small"><i className="bi bi-shield-lock-fill text-warning me-1"></i> ANONIMIZACIÓN AUTOMÁTICA LEY N° 21.718</span>
          <h2 className="fw-bold m-0 fs-1">Mapa Territorial de Alertas Comunitarias</h2>
          <p className="text-white-50 m-0 mt-1 fs-5">Plataforma georreferenciada de la Región de Tarapacá</p>
        </div>
      </div>

      <div className="container my-4" style={{ maxWidth: '950px' }}>
        <div className="card card-sirve mb-5">
          <div className="card-header card-header-sirve"><span><i className="bi bi-plus-circle-fill text-warning me-2"></i> Registrar Incidente en la Vía (SIRVE-3)</span></div>
          <div className="card-body p-4">
            <form onSubmit={manejarEnvio}>
              <div className="row g-3 mb-3">
                <div className="col-md-6"><label className="form-label fw-bold text-muted small">COMUNA:</label><select className="form-select bg-light" value={comuna} onChange={(e) => setComuna(e.target.value)}><option value="Iquique">Iquique</option><option value="Alto Hospicio">Alto Hospicio</option><option value="Pozo Almonte">Pozo Almonte</option><option value="Pica">Pica</option><option value="Huara">Huara</option><option value="Camiña">Camiña</option><option value="Colchane">Colchane</option></select></div>
                <div className="col-md-6"><label className="form-label fw-bold text-muted small">LOCALIDAD / SECTOR:</label><input type="text" className="form-control bg-light" required value={localidad} onChange={(e) => setLocalidad(e.target.value)} /></div>
              </div>
              <div className="mb-3">
                <label className="form-label fw-bold text-muted small">MARQUE EL PUNTO EXACTO EN EL MAPA:</label>
                <MapaInteractivo reportes={filtrados} puntoSeleccionado={punto} onSeleccionarPunto={(lat, lng) => { setPunto({ lat, lng }); setSector(`Coordenadas: [Lat: ${lat}, Long:${lng}]`); }} />
                <input type="text" className="form-control bg-light" required placeholder="Haga clic en el mapa" value={sector} onChange={(e) => setSector(e.target.value)} />
              </div>
              <div className="mb-3">
                <label className="form-label fw-bold text-muted small">
                  <i className="bi bi-exclamation-triangle-fill text-warning me-1"></i> TIPO DE INCIDENTE EN LA VÍA:
                </label>
                <select className="form-select bg-light" value={tipo} onChange={(e) => setTipo(e.target.value)} required>
                  <option value="">-- Seleccione la categoría del incidente --</option>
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
              <div className="mb-3"><label className="form-label fw-bold text-muted small">DESCRIPCIÓN:</label><textarea className="form-control bg-light" rows="3" required value={descripcion} onChange={(e) => setDescripcion(e.target.value)} /></div>
              <div className="mb-4"><label className="form-label fw-bold text-muted small">EVIDENCIA FOTOGRÁFICA:</label><input type="file" className="form-control bg-light" accept="image/*" onChange={(e) => setFotoFile(e.target.files[0])} /></div>
              <button type="submit" disabled={enviando} className="btn btn-sirve-primary w-100 py-3">{enviando ? 'Procesando...' : 'Enviar Reporte Georreferenciado'}</button>
            </form>
          </div>
        </div>

        <div className="card card-sirve mb-5">
          <div className="card-header bg-dark text-white p-3 d-flex flex-wrap justify-content-between gap-2">
            <span className="fw-bold fs-5">Reportes Comunitarios en Vivo</span>
            <div className="d-flex gap-2">
              <select className="form-select form-select-sm bg-secondary text-white border-0" value={filtroComuna} onChange={(e) => setFiltroComuna(e.target.value)}><option value="Todas">Todas las Comunas</option><option value="Iquique">Iquique</option><option value="Alto Hospicio">Alto Hospicio</option><option value="Pozo Almonte">Pozo Almonte</option><option value="Pica">Pica</option><option value="Huara">Huara</option><option value="Camiña">Camiña</option><option value="Colchane">Colchane</option></select>
              <select className="form-select form-select-sm bg-secondary text-white border-0" value={filtroEstado} onChange={(e) => setFiltroEstado(e.target.value)}><option value="Todos">Todos</option><option value="Pendiente">Pendientes</option><option value="Resuelto">Resueltos</option></select>
              <button onClick={cargarReportes} className="btn btn-outline-light btn-sm"><i className="bi bi-arrow-clockwise"></i></button>
            </div>
          </div>
          <div className="card-body p-3 bg-light">
            <div className="d-flex flex-column gap-3">
              {cargando && <div className="p-4 text-center bg-white rounded-3">Cargando...</div>}
              {!cargando && filtrados.length === 0 && <div className="p-4 text-center bg-white rounded-3">Sin reportes para este filtro.</div>}
              {filtrados.map((item) => <TarjetaReporte key={item.id} item={item} onMarcarResuelto={marcarResuelto} onEliminar={eliminarReporte} />)}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}