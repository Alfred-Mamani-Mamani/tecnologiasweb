export default function TarjetaReporte({ item, usuario, esOficial, onMarcarResuelto, onEliminar }) {
  const esResuelto = (item.estado || '').toLowerCase() === 'resuelto';
  const esAutor = usuario && item.user_id === usuario.id;
  const puedeEliminar = esOficial || esAutor;

  const fechaTexto = item.created_at
    ? new Date(item.created_at).toLocaleDateString('es-CL')
    : 'Reciente';

  // Separar la dirección legible de las coordenadas técnicas
  const textoUbicacion = item.ubicacion || '';
  const matchCoords = textoUbicacion.match(/Lat:\s*(-?\d+(?:\.\d+)?).*?Long:\s*(-?\d+(?:\.\d+)?)/i);
  const gpsCorto = matchCoords
    ? `${Number(matchCoords[1]).toFixed(4)}, ${Number(matchCoords[2]).toFixed(4)}`
    : null;

  const direccionLimpia = item.localidad
    ? `${item.localidad}${item.comuna ? `, ${item.comuna}` : ''}`
    : textoUbicacion.replace(/Coordenadas:\s*\[.*?\]\s*\(?|\)?$/g, '').trim() || 'Ubicación georreferenciada';

  return (
    <div className="card border-0 shadow-sm rounded-3 report-card p-3 bg-white">
      <div className="d-flex justify-content-between align-items-start gap-2 mb-2">
        <div>
          <h6 className="fw-bold text-dark m-0">
            <i className="bi bi-geo-alt-fill text-danger me-1"></i>
            {direccionLimpia}
          </h6>
          {gpsCorto && (
            <small className="text-muted" style={{ fontSize: '0.75rem' }}>
              <i className="bi bi-crosshair me-1"></i>GPS: {gpsCorto}
            </small>
          )}
        </div>
        <span className={`badge rounded-pill px-3 py-1 ${esResuelto ? 'badge-resuelto' : 'badge-pendiente'}`}>
          {esResuelto ? '✓ Resuelto (24h)' : 'Pendiente'}
        </span>
      </div>

      <p className="mb-2 text-dark">
        <strong>{item.tipo}:</strong> <span className="text-muted">{item.descripcion}</span>
      </p>

      {item.imagen && (
        <div className="mb-3">
          <img src={item.imagen} alt="Evidencia reportada" className="img-fluid img-evidencia border" />
          <small className="d-block text-success mt-1">
            <i className="bi bi-shield-check me-1"></i> Imagen con anonimización automática (Ley N° 21.718)
          </small>
        </div>
      )}

      <div className="border-top pt-2 mt-2 d-flex flex-wrap justify-content-between align-items-center gap-2">
        <small className="text-muted">
          <i className="bi bi-person me-1"></i>
          Reportado por: <strong>{item.autor_nombre || 'Vecino de Tarapacá'}</strong> • {fechaTexto}
        </small>

        <div className="d-flex gap-2">
          {esOficial && !esResuelto && (
            <button
              onClick={() => onMarcarResuelto(item.id)}
              className="btn btn-outline-success btn-sm fw-semibold"
              title="Certificar solución como Entidad Oficial"
            >
              <i className="bi bi-patch-check-fill me-1"></i> Marcar Resuelto
            </button>
          )}

          {puedeEliminar && (
            <button
              onClick={() => onEliminar(item.id)}
              className="btn btn-outline-danger btn-sm fw-semibold"
            >
              <i className="bi bi-trash me-1"></i> Eliminar
            </button>
          )}
        </div>
      </div>
    </div>
  );
}