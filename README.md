# Campuslands Aliados

Portal web para la gestión de aliados, referidos y comerciales de Campuslands. Permite a los aliados registrar referidos, a los comerciales gestionar sus leads y a los administradores controlar todo el sistema.

---

## Stack tecnológico

| Capa | Tecnología |
|------|-----------|
| Frontend | React 19 + TypeScript |
| Routing | React Router DOM v7 |
| Build | Vite |
| Backend / BD | Supabase (PostgreSQL + Auth) |
| Gráficas | Recharts |
| HTTP externo | Axios (n8n webhooks) |
| Deploy | Vercel |

---

## Variables de entorno

Crear un archivo `.env` en la raíz con:

```env
VITE_SUPABASE_URL=https://<proyecto>.supabase.co
VITE_SUPABASE_ANON_KEY=<anon_key>
VITE_SUPABASE_ROLE_KEY=<service_role_key>   # Necesaria para operaciones de admin (crear/eliminar usuarios auth)
VITE_N8N_BASE_URL=<url_instancia_n8n>       # Opcional
VITE_N8N_API_KEY=<api_key_n8n>              # Opcional
```

> `VITE_SUPABASE_ROLE_KEY` es la `service_role` key de Supabase. Se usa en `src/lib/supabaseAdmin.ts` para operaciones que requieren permisos elevados (crear/eliminar usuarios en `auth.users`). **Nunca exponerla públicamente.**

---

## Instalación y desarrollo local

```bash
npm install
npm run dev
```

Para build de producción:

```bash
npm run build
```

---

## Roles y autenticación

El sistema tiene tres roles. Al iniciar sesión, se determina el rol consultando en paralelo las tablas `administrador`, `aliado` y `comercial` buscando el `auth_user_id` del usuario autenticado.

| Rol | Redirección al login | Acceso |
|-----|---------------------|--------|
| `administrador` | `/admin` | Gestión total del sistema |
| `aliado` | `/aliado/dashboard` | Portal propio de referidos |
| `comercial` | `/comercial/leads/contactados` | Gestión de leads asignados |

**Archivos clave de auth:**
- `src/services/auth.service.ts` — login, logout, registro de aliados, `determinarRol()`
- `src/context/AuthContext.tsx` — estado global del usuario autenticado
- `src/lib/supabase.ts` — cliente Supabase anon
- `src/lib/supabaseAdmin.ts` — cliente Supabase con service role

### Restricción por gremio (aliados)

Si un aliado no tiene `gremio_id` asignado, al entrar al portal se le muestra un modal bloqueante que le impide operar hasta que el administrador le asigne un gremio. Ver `src/pages/aliado/AliadoLayout.tsx`.

---

## Código de aliado

Cada aliado tiene un código único generado automáticamente al registrarse.

**Formato:**
```
Con documento:    AL-{2 primeras letras del nombre}{últimos 3 dígitos del doc}-{id}
Sin documento:    AL-{2 primeras letras del nombre}-{id}

Ejemplo con doc:  AL-JE082-10   (Jesus, doc: 1096066082, id: 10)
Ejemplo sin doc:  AL-OM-7       (Omaira, sin documento, id: 7)
```

**Flujo de generación** (en `registrarAliado()`, `src/services/auth.service.ts`):
1. Se crea el usuario en `auth.users` (Supabase Auth)
2. Se inserta el registro en la tabla `aliado` **sin código aún**
3. Se obtiene el `id` generado por la BD
4. Se calcula el código con `generarCodigoAliado(nombre, documento, id)`
5. Se hace `UPDATE` al registro con el código final

> El código es la FK que vincula al aliado con sus referidos (`referido.codigo_aliado`). No cambia una vez creado.

---

## Estructura de archivos

```
src/
├── App.tsx                        # Configuración de todas las rutas
├── main.tsx                       # Punto de entrada
├── constants/
│   └── routes.ts                  # Constantes de todas las rutas
├── context/
│   └── AuthContext.tsx            # Estado global de autenticación
├── lib/
│   ├── supabase.ts                # Cliente Supabase (anon key)
│   └── supabaseAdmin.ts           # Cliente Supabase (service role)
├── services/
│   ├── auth.service.ts            # Auth: login, registro, determinarRol
│   ├── aliado.service.ts          # Perfil aliado, stats, eliminar, admin ops
│   ├── comercial.service.ts       # Perfil comercial, leads, contactado, seguimiento
│   ├── comerciales.service.ts     # CRUD comerciales (admin), eliminar
│   ├── referidos.service.ts       # CRUD referidos del aliado
│   ├── gremio.service.ts          # CRUD gremios y subgremios
│   ├── cuentaBancaria.service.ts  # Datos bancarios del aliado
│   ├── leads.service.ts           # Listado de leads para admin
│   └── informes.service.ts        # Agregaciones para reportes
├── types/
│   ├── auth.types.ts              # AliadoRegisterCredentials, LoginCredentials, etc.
│   ├── aliado.types.ts            # Tipos de aliado
│   └── comercial.types.ts         # Tipos de comercial y leads
└── pages/
    ├── auth/
    │   ├── Login.tsx              # Inicio de sesión
    │   └── Register.tsx           # Registro público de aliados
    ├── admin/
    │   ├── AdminLayout.tsx        # Layout y sidebar del admin
    │   ├── AdminDashboard.tsx     # Dashboard admin
    │   ├── aliados/
    │   │   └── AliadosAdminList.tsx  # Listar, editar, filtrar, eliminar aliados
    │   ├── comerciales/
    │   │   ├── ComercialList.tsx     # Listar y eliminar comerciales
    │   │   ├── ComercialCreate.tsx   # Crear comercial
    │   │   └── ComercialEdit.tsx     # Editar comercial
    │   ├── gremios/
    │   │   ├── GremiosList.tsx       # Listar gremios y subgremios
    │   │   └── GremioCreate.tsx      # Crear gremio con subgremios
    │   ├── leads/
    │   │   └── LeadsList.tsx         # Vista admin de todos los leads
    │   └── informes/
    │       └── Informes.tsx          # Gráficas y reportes
    ├── aliado/
    │   ├── AliadoLayout.tsx          # Layout, sidebar y control de gremio
    │   ├── dashboard/
    │   │   └── AliadoDashboard.tsx   # Stats personales: referidos, ganancias, gráfica
    │   ├── referidos/
    │   │   └── ReferidosList.tsx     # Lista de referidos con filtros y comercial asignado
    │   ├── datosBancarios/
    │   │   └── DatosBancarios.tsx    # Gestión cuenta bancaria para comisiones
    │   ├── misDatos/
    │   │   └── MisDatos.tsx          # Editar perfil personal
    │   └── ranking/
    │       └── AliadoRanking.tsx     # Ranking mensual de aliados
    └── comercial/
        ├── ComercialLayout.tsx       # Layout con sidebar desplegable de Leads
        ├── leads/
        │   └── ComercialLeads.tsx    # Leads contactados / no contactados
        ├── seguimiento/
        │   └── ComercialSeguimiento.tsx  # Seguimiento de leads
        └── misDatos/
            └── ComercialMisDatos.tsx     # Editar perfil del comercial
```

---

## Rutas de la aplicación

### Públicas
| Ruta | Componente | Descripción |
|------|-----------|-------------|
| `/login` | `Login.tsx` | Inicio de sesión |
| `/register` | `Register.tsx` | Registro de aliado |

### Admin `/admin/*`
| Ruta | Descripción |
|------|-------------|
| `/admin` | Dashboard con métricas generales |
| `/admin/aliados` | Gestión de aliados (filtrar por estado/gremio, editar, eliminar) |
| `/admin/comerciales` | Gestión de comerciales (crear, editar, eliminar) |
| `/admin/comerciales/nuevo` | Formulario de creación |
| `/admin/comerciales/:id/editar` | Formulario de edición |
| `/admin/gremios` | Gestión de gremios y subgremios |
| `/admin/leads` | Vista global de todos los leads |
| `/admin/informes` | Reportes gráficos |

### Aliado `/aliado/*`
| Ruta | Descripción |
|------|-------------|
| `/aliado/dashboard` | Stats: referidos totales, ganancia del mes, gráfica de tendencias |
| `/aliado/referidos` | Lista paginada de referidos con filtros y columna de comercial |
| `/aliado/datos-bancarios` | Datos bancarios para recibir comisiones |
| `/aliado/mis-datos` | Editar perfil personal |
| `/aliado/ranking` | Ranking mensual de comisiones |

### Comercial `/comercial/*`
| Ruta | Descripción |
|------|-------------|
| `/comercial/leads/contactados` | Leads ya contactados |
| `/comercial/leads/no-contactados` | Leads pendientes de contacto |
| `/comercial/seguimiento` | Leads en seguimiento activo |
| `/comercial/mis-datos` | Editar perfil del comercial |

---

## Base de datos (Supabase / PostgreSQL)

### Tablas principales

```
administrador
  id, correo, auth_user_id → auth.users

aliado
  id, nombre, segundo_nombre, apellido, segundo_apellido
  correo, documento, telefono, fecha_nacimiento
  ciudad, barrio, dirrecion, genero
  codigo_aliado (UNIQUE) ← FK referenciada por referido
  estado_aliado (bool), fecha_creacion
  gremio_id → gremio, subgremio_id → subgremio
  auth_user_id → auth.users

comercial
  id, nombre, apellido, correo, telefono
  activo (bool), creado_por → administrador
  auth_user_id → auth.users

referido
  id, nombre, segundo_nombre, apellido, segund_apellido
  telefono, edad, fecha_registro
  interes          (enum: Interesado | No interesado | Indeciso)
  trazabilidad     (enum: En proceso | Agendado | Sandbox | Activo Expulsado, Retirado, Egresado)
  jornada_interes  (enum: Diurna Presencial | Nocturna Presencial | Nocturna Virtual)
  prioridad        (enum: Baja | Media | Alta | VIP)
  seguimiento (bool), contactado (bool)
  comentarios
  codigo_aliado → aliado.codigo_aliado

leads                         ← tabla puente referido ↔ comercial
  id, referido_id → referido, comercial_id → comercial, fecha_creacion

comision
  id, aliado_id → aliado, mes, anio, ganancia_mes

aliado_cuenta_bancaria
  id, aliado_id → aliado
  medio_pago  (enum: Transferencia | Nequi | Bre-B | Daviplata)
  tipos_cuenta (enum: Ahorros | Corriente)
  banco_cuenta, numero_cuenta

gremio
  id, nombre_gremio, comision_base, creado_por → administrador

subgremio
  id, nombre_subgremio, gremio_id → gremio

sesion_bot
  id, telefono (UNIQUE), estado, datos (JSONB), aliado (JSONB), updated_at
```

### Relaciones clave

```
aliado ──< referido       (via codigo_aliado)
referido ──< leads >── comercial
aliado ──< comision
aliado ──< aliado_cuenta_bancaria
gremio ──< subgremio
gremio ──< aliado
subgremio ──< aliado
```

### Cascada al eliminar

**Eliminar aliado** borra en orden:
1. `leads` (de sus referidos)
2. `referido`
3. `comision`
4. `aliado_cuenta_bancaria`
5. `aliado`
6. `auth.users` (Supabase Auth)

**Eliminar comercial** borra en orden:
1. `leads` (asignados a ese comercial)
2. `comercial`
3. `auth.users` (Supabase Auth)

> Los referidos de los aliados **no se borran** al eliminar el comercial — solo pierden la asignación.

---

## Asignación de comerciales (round-robin)

Cuando un aliado crea un referido, el sistema asigna automáticamente al siguiente comercial activo en rotación:

1. Se obtienen todos los comerciales con `activo = true`, ordenados por `id`
2. Se consulta el último `lead` creado para saber cuál fue el último comercial asignado
3. Se asigna el siguiente en la lista (índice + 1, con vuelta al inicio si llega al final)

Ver `obtenerSiguienteComercial()` en `src/services/referidos.service.ts`.

---

## Lógica de informes

`src/services/informes.service.ts` provee funciones de agregación para las gráficas del admin:

| Función | Qué calcula |
|---------|------------|
| `calcTrazabilidad` | Distribución por etapa (En proceso, Agendado, etc.) |
| `calcTendencia` | Referidos y aliados nuevos por mes |
| `calcTopAliados` | Top 10 aliados por número de referidos |
| `calcReferidosPorMes` | Total de referidos agrupados por mes |
| `calcJornada` | Distribución por jornada de interés |
| `calcComisionesPorMes` | Total de comisiones pagadas por mes |

---

## Integración n8n (opcional)

`src/lib/n8n.ts` expone `triggerWebhook(path, payload)` para disparar flujos de automatización. Se configura con `VITE_N8N_BASE_URL` y `VITE_N8N_API_KEY`.

La tabla `sesion_bot` en Supabase almacena sesiones de un bot (posiblemente WhatsApp) que permite registrar referidos sin abrir el portal web.

---

## Despliegue en Vercel

El proyecto se despliega automáticamente en Vercel al hacer push a `main`. La configuración está en `vercel.json`.

Las variables de entorno deben estar configuradas en el panel de Vercel (Settings → Environment Variables).


## Comisiones de los Gremios

### Hubux, Ecosistema, Camper

| Referidos activos en el mes | Ganancia por referido |
|:---------------------------|:----------------------|
| 1 a 4                       | $180.000              |
| 5 o más                     | $220.000              |

> **Ejemplo:** 3 activos → $540.000 / 5 activos → $1.100.000

---

### Redes

| Referidos activos en el mes | Ganancia por referido |
|:---------------------------|:----------------------|
| Cualquier cantidad          | $240.000              |

---

### Externos

| Referidos activos en el mes | Ganancia por referido |
|:---------------------------|:----------------------|
| Cualquier cantidad          | $260.000              |