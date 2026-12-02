import { useEffect, useRef } from 'react';
import L from 'leaflet';

function obtenerEstiloPin(tipo = '', estado = '') {
  if (estado === 'Resuelto') {
    return { color: '#10b981', emoji: '✅', categoria: 'Resuelto' };
  }
  const t = tipo.toLowerCase();
  if (t.includes('agua') || t.includes('anegamiento') || t.includes('inundación') || t.includes('alcantarillado')) {
    return { color: '#0284c7', emoji: '💧', categoria: 'Clima y Agua' };
  }
  if (t.includes('alumbrado') || t.includes('cables') || t.includes('postación') || t.includes('semáforo')) {
    return { color: '#7c3aed', emoji: '⚡', categoria: 'Servicios / Señalización' };
  }
  if (t.includes('bache') || t.includes('derrumbe') || t.includes('señalética') || t.includes('pavimento')) {
    return { color: '#d97706', emoji: '🚧', categoria: 'Vialidad e Infraestructura' };
  }
  return { color: '#dc2626', emoji: '🚨', categoria: 'Seguridad / Emergencia' };
}

export default function MapaInteractivo({ reportes, puntoSeleccionado, onSeleccionarPunto }) {
  const mapRef = useRef(null);
  const instanceRef = useRef(null);
  const pinesLayerRef = useRef(null);
  const marcadorRef = useRef(null);

  useEffect(() => {
    if (instanceRef.current) return;
    const map = L.map(mapRef.current).setView([-20.2307, -70.1357], 12);

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© OpenStreetMap',
    }).addTo(map);

    pinesLayerRef.current = L.layerGroup().addTo(map);

    map.on('click', (e) => {
      onSeleccionarPunto(e.latlng.lat.toFixed(5), e.latlng.lng.toFixed(5));
    });

    instanceRef.current = map;
    return () => {
      map.remove();
      instanceRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!pinesLayerRef.current) return;
    pinesLayerRef.current.clearLayers();

    reportes.forEach((rep) => {
      const match = (rep.ubicacion || '').match(/Lat:\s*(-?\d+\.\d+),\s*Long:\s*(-?\d+\.\d+)/i);
      if (match) {
        const lat = parseFloat(match[1]);
        const lng = parseFloat(match[2]);
        const estilo = obtenerEstiloPin(rep.tipo, rep.estado);

        const iconoPin = L.divIcon({
          className: 'custom-pin-sirve',
          html: `<div style="background:${estilo.color}; color:#fff; width:30px; height:30px; border-radius:50%; display:flex; align-items:center; justify-content:center; border:2px solid #fff; box-shadow:0 2px 6px rgba(0,0,0,0.45); font-size:14px;">${estilo.emoji}</div>`,
          iconSize: [30, 30],
          iconAnchor: [15, 15],
        });

        const pin = L.marker([lat, lng], { icon: iconoPin });
        pin.bindPopup(
          `<strong>${estilo.emoji} ${rep.tipo}</strong><br/>` +
          `<span style="color:${estilo.color}; font-weight:bold;">${estilo.categoria}</span> · <small>${rep.comuna || ''} (${rep.localidad || ''})</small><br/>` +
          `${rep.descripcion}<br/><em>Estado: ${rep.estado || 'Pendiente'}</em>`
        );
        pin.addTo(pinesLayerRef.current);
      }
    });
  }, [reportes]);

  useEffect(() => {
    if (!instanceRef.current) return;
    if (marcadorRef.current) marcadorRef.current.remove();
    if (puntoSeleccionado) {
      marcadorRef.current = L.circleMarker([puntoSeleccionado.lat, puntoSeleccionado.lng], {
        radius: 9,
        fillColor: '#f59e0b',
        color: '#1b3832',
        weight: 2,
        fillOpacity: 1,
      })
        .bindPopup('📍 Ubicación seleccionada para el nuevo reporte')
        .addTo(instanceRef.current)
        .openPopup();
    }
  }, [puntoSeleccionado]);

  return (
    <div>
      <div
        ref={mapRef}
        style={{ height: '340px', width: '100%', borderRadius: '8px', border: '2px solid #e2e8f0' }}
        className="mb-2"
      />
      <div className="d-flex flex-wrap gap-3 small text-muted mb-2 px-1">
        <span>🚧 Vialidad / Derrumbes</span>
        <span>💧 Clima / Agua</span>
        <span>⚡ Eléctrico / Semáforos</span>
        <span>🚨 Accidentes / Seguridad</span>
        <span>✅ Resuelto</span>
      </div>
    </div>
  );
}