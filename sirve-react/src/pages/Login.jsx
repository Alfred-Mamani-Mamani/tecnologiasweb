import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { supabase } from '../supabase';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) alert('Error al ingresar: ' + error.message);
    else navigate('/reportes');
  };

  return (
    <div className="container-fluid p-0">
      <div className="row g-0 min-vh-100">
        <div className="col-lg-6 d-none d-lg-flex hero-left">
          <div>
            <div className="d-flex align-items-center mb-5">
              <div className="bg-white text-dark fw-bold rounded-circle d-flex align-items-center justify-content-center me-2" style={{ width: '40px', height: '40px' }}>S</div>
              <div><strong className="d-block text-white fs-5">S.I.R.V.E.</strong><small className="text-white-50">Tarapacá</small></div>
            </div>
            <small className="text-uppercase fw-bold text-white-50">PORTAL CIUDADANO</small>
            <h1 className="hero-title mt-2">Qué bueno<br />tenerte <span>de vuelta.</span></h1>
            <p className="text-white-50 mt-3 fs-5">Ingresa a tu cuenta para registrar o dar seguimiento a reportes en tu comuna.</p>
            <Link to="/" className="text-decoration-none text-white fw-bold mt-3 d-inline-block"><i className="bi bi-arrow-left me-1"></i> Volver al inicio</Link>
          </div>
          <small className="text-white-50">S.I.R.V.E. Tarapacá • Sistema Comunal de Emergencias</small>
        </div>
        <div className="col-lg-6 d-flex align-items-center justify-content-center py-5">
          <div className="form-container">
            <div className="d-flex justify-content-between text-muted small mb-4"><span className="fw-bold"><i className="bi bi-shield-lock me-1"></i> ACCESO SEGURO</span><span>01 / 02</span></div>
            <h2 className="fw-bold mb-1">Iniciar sesión</h2>
            <p className="text-muted small mb-4">Ingresa tus credenciales registradas.</p>
            <form onSubmit={handleLogin}>
              <div className="mb-3"><label className="form-label small fw-bold text-muted">Correo electrónico</label><input type="email" className="form-control bg-light" required value={email} onChange={(e) => setEmail(e.target.value)} /></div>
              <div className="mb-4"><label className="form-label small fw-bold text-muted">Contraseña</label><input type="password" className="form-control bg-light" required value={password} onChange={(e) => setPassword(e.target.value)} /></div>
              <button type="submit" className="btn btn-sirve-primary w-100 shadow-sm">Ingresar al Sistema <i className="bi bi-arrow-right ms-1"></i></button>
            </form>
            <div className="text-center mt-4 pt-3 border-top small">¿Aún no tienes cuenta? <Link to="/registro" className="text-danger fw-bold text-decoration-none">Regístrate aquí</Link></div>
          </div>
        </div>
      </div>
    </div>
  );
}