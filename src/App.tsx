import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import ProtectedRoute from './components/ProtectedRoute'
import Layout from './components/layout/Layout'
import NotFound from './pages/NotFound'
import Login from './pages/auth/Login'
import Register from './pages/auth/Register'
import Dashboard from './pages/dashboard/Dashboard'
import AdminLayout from './pages/admin/AdminLayout'
import ComercialList from './pages/admin/comerciales/ComercialList'
import ComercialCreate from './pages/admin/comerciales/ComercialCreate'
import ComercialEdit from './pages/admin/comerciales/ComercialEdit'
import LeadsList from './pages/admin/leads/LeadsList'
import Informes from './pages/admin/informes/Informes'
import ComercialLayout from './pages/comercial/ComercialLayout'
import ComercialLeads from './pages/comercial/leads/ComercialLeads'
import ComercialSeguimiento from './pages/comercial/seguimiento/ComercialSeguimiento'
import ComercialMisDatos from './pages/comercial/misDatos/ComercialMisDatos'
import AliadoLayout from './pages/aliado/AliadoLayout'
import AliadoDashboard from './pages/aliado/dashboard/AliadoDashboard'
import ReferidosList from './pages/aliado/referidos/ReferidosList'
import DatosBancarios from './pages/aliado/datosBancarios/DatosBancarios'
import MisDatos from './pages/aliado/misDatos/MisDatos'
import AliadoRanking from './pages/aliado/ranking/AliadoRanking'
import AliadoGrupo from './pages/aliado/grupo/AliadoGrupo'
import AliadosAdminList from './pages/admin/aliados/AliadosAdminList'
import AdminMisDatos from './pages/admin/misDatos/AdminMisDatos'
import ReferidosAdminList from './pages/admin/referidos/ReferidosAdminList'
import GremiosList from './pages/admin/gremios/GremiosList'
import GruposAdminList from './pages/admin/grupos/GruposAdminList'
import GremioCreate from './pages/admin/gremios/GremioCreate'
import AliadosList from './pages/aliados/AliadosList'
import AliadoDetail from './pages/aliados/AliadoDetail'
import CalendarioAdmin from './pages/admin/calendario/CalendarioAdmin'
import CalendarioComercial from './pages/comercial/calendario/CalendarioComercial'
import { ROUTES } from './constants/routes'

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Rutas públicas */}
          <Route path={ROUTES.LOGIN} element={<Login />} />
          <Route path={ROUTES.REGISTER} element={<Register />} />

          {/* Rutas admin — solo rol 'administrador' */}
          <Route element={<ProtectedRoute rol="administrador" />}>
            <Route path={ROUTES.ADMIN} element={<AdminLayout />}>
              <Route index element={<Navigate to="informes" replace />} />
              <Route path="comerciales" element={<ComercialList />} />
              <Route path="comerciales/nuevo" element={<ComercialCreate />} />
              <Route path="comerciales/:id/editar" element={<ComercialEdit />} />
              <Route path="aliados" element={<AliadosAdminList />} />
              <Route path="leads" element={<LeadsList />} />
              <Route path="referidos" element={<ReferidosAdminList />} />
              <Route path="informes" element={<Informes />} />
              <Route path="grupos" element={<GruposAdminList />} />
              <Route path="gremios" element={<GremiosList />} />
              <Route path="gremios/nuevo" element={<GremioCreate />} />
              <Route path="mis-datos" element={<AdminMisDatos />} />
              <Route path="calendario" element={<CalendarioAdmin />} />
            </Route>
          </Route>

          {/* Rutas comercial — solo rol 'comercial' */}
          <Route element={<ProtectedRoute rol="comercial" />}>
            <Route path={ROUTES.COMERCIAL_HOME} element={<ComercialLayout />}>
              <Route index element={<Navigate to={ROUTES.COMERCIAL_LEADS_CONTACTADOS} replace />} />
              <Route path="leads" element={<Navigate to="contactados" replace />} />
              <Route path="leads/contactados" element={<ComercialLeads />} />
              <Route path="leads/no-contactados" element={<ComercialLeads />} />
              <Route path="seguimiento" element={<ComercialSeguimiento />} />
              <Route path="mis-datos" element={<ComercialMisDatos />} />
              <Route path="calendario" element={<CalendarioComercial />} />
            </Route>
          </Route>

          {/* Rutas aliado — solo rol 'aliado' */}
          <Route element={<ProtectedRoute rol="aliado" />}>
            <Route path={ROUTES.ALIADO_HOME} element={<AliadoLayout />}>
              <Route path="dashboard" element={<AliadoDashboard />} />
              <Route path="referidos" element={<ReferidosList />} />
              <Route path="datos-bancarios" element={<DatosBancarios />} />
              <Route path="mis-datos" element={<MisDatos />} />
              <Route path="grupo" element={<AliadoGrupo />} />
              <Route path="ranking" element={<AliadoRanking />} />
            </Route>
          </Route>

          {/* Rutas con Layout general */}
          <Route path={ROUTES.HOME} element={<Layout />}>
            <Route index element={<Navigate to={ROUTES.LOGIN} replace />} />
            <Route path={ROUTES.DASHBOARD} element={<Dashboard />} />
            <Route path={ROUTES.ALIADOS} element={<AliadosList />} />
            <Route path={ROUTES.ALIADO_DETAIL} element={<AliadoDetail />} />
            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}

export default App
