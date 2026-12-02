export default function TarjetaReporte({ item, onMarcarResuelto, onEliminar }) {
  let badgeStyle = 'badge-pendiente';
  if (item.estado === 'En Proceso') badgeStyle = 'badge-proceso';
  if (item.estado === 'Resuelto') badgeStyle = 'badge-resuelto';

  return (
    <div className="card card-sirve p-3 report-card">
      <div className="d-flex justify-content-between align-items-center mb-2">
        <span className="fw-bold text-dark fs-6">
          <i className="bi bi-geo-alt-fill text-danger me-1"></i> {item.ubicacion}
        </span>
        <span className={`badge ${badgeStyle} px-3 py-2 rounded-pill`}>
          {item.estado || 'Pendiente'}
        </span>
      </div>

      <p className="mb-1 text-secondary">
        <strong className="text-dark">{item.tipo}:</strong> {item.descripcion}
      </p>

      {item.imagen && (
        <div className="mt-2 mb-2">
          <img src={item.imagen} className="img-fluid img-evidencia border shadow-sm" alt="Evidencia pública anonimizada" />
          <small className="d-block text-muted mt-1">
            <i className="bi bi-shield-check text-success"></i> Imagen con anonimización automática (Ley N° 21.718)
          </small>
        </div>
      )}

      <div className="d-flex justify-content-between align-items-center pt-2 border-top mt-2 flex-wrap gap-2">
        <div className="small text-muted">
          <i className="bi bi-person me-1"></i> Reportado por: <strong>{item.autor_nombre || 'Vecino Verificado'}</strong> •{' '}
          {item.created_at ? new Date(item.created_at).toLocaleDateString() : 'Hoy'}
        </div>
        <div className="d-flex gap-2">
          {item.estado !== 'Resuelto' && (
            <button onClick={() => onMarcarResuelto(item.id)} className="btn btn-outline-success btn-sm">
              <i className="bi bi-check-circle me-1"></i> Resuelto
            </button>
          )}
          <button onClick={() => onEliminar(item.id)} className="btn btn-outline-danger btn-sm">
            <i className="bi bi-trash me-1"></i> Eliminar
          </button>
        </div>
      </div>
    </div>
  );
}