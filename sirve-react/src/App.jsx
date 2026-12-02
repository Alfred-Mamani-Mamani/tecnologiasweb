import { useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { supabase } from './supabase';
import Navbar from './components/Navbar';
import Home from './pages/Home';
import Login from './pages/Login';
import Registro from './pages/Registro';
import Reportes from './pages/Reportes';

export default function App() {
  const [usuario, setUsuario] = useState(null);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setUsuario(data.session?.user ?? null);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      setUsuario(session?.user ?? null);
    });
    return () => listener.subscription.unsubscribe();
  }, []);

  return (
    <BrowserRouter>
      <Navbar usuario={usuario} />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/registro" element={<Registro />} />
        <Route path="/reportes" element={<Reportes usuario={usuario} />} />
      </Routes>
      <footer className="border-top py-4 bg-white text-center small text-muted">
        <div className="container">
          © 2026 Municipalidad de Iquique • Gestión de Emergencias | <strong>S.I.R.V.E. Tarapacá</strong>
        </div>
      </footer>
    </BrowserRouter>
  );
}
