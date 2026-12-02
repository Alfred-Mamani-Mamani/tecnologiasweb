import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { supabase } from '../supabase';

export default function Registro() {
  const [nombre, setNombre] = useState('');
  const [rut, setRut] = useState('');
  const [comuna, setComuna] = useState('Iquique');
  const [localidad, setLocalidad] = useState('');
  const [email, setEmail] = useState('');
  const [telefono, setTelefono] = useState('');
  const [password, setPassword] = useState('');
  const [cargando, setCargando] = useState(false);
  const navigate = useNavigate();

  const handleRegister = async (e) => {
    e.preventDefault();
    setCargando(true);
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { nombre, rut, comuna, localidad, telefono } },
    });
    setCargando(false);
    if (error) alert('Error al registrarse: ' + error.message);
    else {
      alert('¡Registro exitoso! Ya puede ingresar con sus credenciales.');
      navigate('/login');
    }
  };

  return (
    <div className="container-fluid p-0">
      <div className="row g-0 min-vh-100">
        <div className="col-lg-5 d-none d-lg-flex hero-left">
          <div>
            <div className="d-flex align-items-center mb-5">
              <div className="bg-white text-dark fw-bold rounded-circle d-flex align-items-center justify-content-center me-2" style={{ width: '40px', height: '40px' }}>S</div>
              <div><strong className="d-block text-white fs-5">S.I.R.V.E.</strong><small className="text-white-50">Tarapacá</small></div>
            </div>
            <small className="text-uppercase fw-bold text-white-50">RED CIUDADANA VERIFICADA</small>
            <h1 className="hero-title mt-2">Hagamos de Tarapacá una región <span>más segura.</span></h1>
            <Link to="/" className="text-decoration-none text-white fw-bold mt-3 d-inline-block"><i className="bi bi-arrow-left me-1"></i> Volver al Portal</Link>
          </div>
          <small className="text-white-50">Cumplimiento Ley N° 19.628 / N° 21.718</small>
        </div>
        <div className="col-lg-7 d-flex align-items-center justify-content-center py-5">
          <div className="form-container my-auto">
            <div className="d-flex justify-content-between text-muted small mb-3"><span className="fw-bold"><i className="bi bi-person-check-fill me-1 text-success"></i> REGISTRO VERIFICADO</span><span>02 / 02</span></div>
            <h3 className="fw-bold mb-1">Crear Cuenta Ciudadana</h3>
            <form onSubmit={handleRegister}>
              <div className="row g-2 mb-3">
                <div className="col-md-6"><label className="form-label small fw-bold text-muted">Nombre completo</label><input type="text" className="form-control bg-light" required value={nombre} onChange={(e) => setNombre(e.target.value)} /></div>
                <div className="col-md-6"><label className="form-label small fw-bold text-muted">RUT</label><input type="text" className="form-control bg-light" required value={rut} onChange={(e) => setRut(e.target.value)} /></div>
              </div>
              <div className="row g-2 mb-3">
                <div className="col-md-6"><label className="form-label small fw-bold text-muted">Comuna</label><select className="form-select bg-light" value={comuna} onChange={(e) => setComuna(e.target.value)}><option value="Iquique">Iquique</option><option value="Alto Hospicio">Alto Hospicio</option><option value="Pozo Almonte">Pozo Almonte</option><option value="Pica">Pica</option><option value="Huara">Huara</option><option value="Camiña">Camiña</option><option value="Colchane">Colchane</option></select></div>
                <div className="col-md-6"><label className="form-label small fw-bold text-muted">Localidad / Sector</label><input type="text" className="form-control bg-light" required value={localidad} onChange={(e) => setLocalidad(e.target.value)} /></div>
              </div>
              <div className="row g-2 mb-3">
                <div className="col-md-6"><label className="form-label small fw-bold text-muted">Correo electrónico</label><input type="email" className="form-control bg-light" required value={email} onChange={(e) => setEmail(e.target.value)} /></div>
                <div className="col-md-6"><label className="form-label small fw-bold text-muted">Teléfono</label><input type="tel" className="form-control bg-light" required value={telefono} onChange={(e) => setTelefono(e.target.value)} /></div>
              </div>
              <div className="mb-3"><label className="form-label small fw-bold text-muted">Contraseña</label><input type="password" className="form-control bg-light" minLength={8} required value={password} onChange={(e) => setPassword(e.target.value)} /></div>
              <div className="form-check mb-4 small text-muted"><input className="form-check-input" type="checkbox" required /><label className="form-check-label">Acepto tratamiento de datos según Ley N° 19.628 y N° 21.718.</label></div>
              <button type="submit" disabled={cargando} className="btn btn-sirve-primary w-100 shadow-sm">{cargando ? 'Creando cuenta...' : 'Registrarse en S.I.R.V.E.'}</button>
            </form>
            <div className="text-center mt-4 pt-3 border-top small">¿Ya tienes cuenta? <Link to="/login" className="text-danger fw-bold text-decoration-none">Inicia sesión</Link></div>
          </div>
        </div>
      </div>
    </div>
  );
}