export default function Informes() {
  return (
    <>
      <div className="admin-topbar">
        <div>
          <h1>Informes</h1>
          <p>Generación de reportes</p>
        </div>
      </div>
      <div className="admin-content">
        <div style={{
          background: '#1a1c25',
          borderRadius: '12px',
          padding: '48px',
          textAlign: 'center',
          border: '1px dashed #2e3040',
        }}>
          <div style={{ fontSize: '40px', marginBottom: '16px' }}>📊</div>
          <p style={{ color: '#9ca3af', fontSize: '16px', margin: '0 0 8px' }}>Módulo de informes</p>
          <p style={{ color: '#4b5163', fontSize: '14px', margin: 0 }}>Próximamente disponible.</p>
        </div>
      </div>
    </>
  )
}
