import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { supabase } from '../supabase';

export function esCuentaMaestra(usuario) {
  const email = (usuario?.email || '').toLowerCase();
  return (
    email.endsWith('@sirve.cl') ||
    email.endsWith('@muniquique.cl') ||
    email.endsWith('@senapred.cl') ||
    email.endsWith('@mop.gob.cl')
  );
}

export default function Navbar({ usuario }) {
  const [abierto, setAbierto] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const cerrarSesion = async () => {
    await supabase.auth.signOut();
    navigate('/login');
  };

  const esOficial = esCuentaMaestra(usuario);
  const pseudonimo = usuario
    ? `${usuario.user_metadata?.comuna || 'Tarapacá'} (${usuario.user_metadata?.localidad || 'Vecino'})`
    : null;

  return (
    <nav className="navbar navbar-expand-lg navbar-sirve py-3 sticky-top">
      <div className="container">
        <Link className="navbar-brand d-flex align-items-center" to="/">
          <div
            className="bg-dark text-white fw-bold rounded-circle d-flex align-items-center justify-content-center me-2 shadow-sm"
            style={{ width: '40px', height: '40px' }}
          >
            S
          </div>
          <div>
            <strong className="d-block text-dark lh-1 fs-5">S.I.R.V.E.</strong>
            <small className="text-muted">Tarapacá</small>
          </div>
        </Link>

        <button className="navbar-toggler" type="button" onClick={() => setAbierto(!abierto)}>
          <span className="navbar-toggler-icon"></span>
        </button>

        <div className={`collapse navbar-collapse ${abierto ? 'show' : ''}`}>
          <div className="navbar-nav ms-auto align-items-lg-center gap-2 mt-3 mt-lg-0">
            <Link
              to="/"
              className={`nav-link ${location.pathname === '/' ? 'text-dark fw-bold active' : 'text-muted'}`}
              onClick={() => setAbierto(false)}
            >
              <i className="bi bi-newspaper me-1"></i> Diario Regional
            </Link>
            <Link
              to="/reportes"
              className={`nav-link ${location.pathname === '/reportes' ? 'text-dark fw-bold active' : 'text-dark fw-bold'}`}
              onClick={() => setAbierto(false)}
            >
              <i className="bi bi-map-fill text-danger me-1"></i> Mapa de Reportes
            </Link>

            {usuario ? (
              <>
                {esOficial ? (
                  <span className="badge bg-primary text-white px-3 py-2 fw-semibold shadow-sm">
                    <i className="bi bi-patch-check-fill text-warning me-1"></i>
                    Entidad Oficial: <strong>{usuario.user_metadata?.nombre || usuario.email}</strong>
                  </span>
                ) : (
                  <span className="badge bg-light text-dark border px-3 py-2 fw-semibold">
                    <i className="bi bi-person-circle text-success me-1"></i>
                    Vecino: <strong>{pseudonimo}</strong>
                  </span>
                )}
                <button onClick={cerrarSesion} className="btn btn-outline-danger btn-sm rounded-2 px-3 fw-bold">
                  <i className="bi bi-box-arrow-right me-1"></i> Cerrar Sesión
                </button>
              </>
            ) : (
              <>
                <Link to="/login" className="nav-link text-dark fw-bold border-start ps-lg-3" onClick={() => setAbierto(false)}>
                  Iniciar sesión
                </Link>
                <Link to="/registro" className="btn btn-sirve-accent text-decoration-none" onClick={() => setAbierto(false)}>
                  <i className="bi bi-person-plus-fill me-1"></i> Crear cuenta
                </Link>
              </>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}