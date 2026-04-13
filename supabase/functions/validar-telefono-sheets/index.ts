import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

// Convierte la clave PEM del service account en CryptoKey para firmar el JWT
async function importarClavePrivada(pem: string): Promise<CryptoKey> {
  const contenido = pem
    .replace(/-----BEGIN PRIVATE KEY-----/, '')
    .replace(/-----END PRIVATE KEY-----/, '')
    .replace(/\n/g, '')
  const binaryKey = Uint8Array.from(atob(contenido), (c) => c.charCodeAt(0))
  return crypto.subtle.importKey(
    'pkcs8',
    binaryKey,
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
    false,
    ['sign'],
  )
}

function base64url(data: string | Uint8Array): string {
  const str = typeof data === 'string' ? data : String.fromCharCode(...data)
  return btoa(str).replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_')
}

// Obtiene un access token de Google usando JWT del service account
async function obtenerAccessToken(credentials: Record<string, string>): Promise<string> {
  const ahora = Math.floor(Date.now() / 1000)
  const header = base64url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }))
  const payload = base64url(
    JSON.stringify({
      iss: credentials.client_email,
      scope: 'https://www.googleapis.com/auth/spreadsheets.readonly',
      aud: 'https://oauth2.googleapis.com/token',
      iat: ahora,
      exp: ahora + 3600,
    }),
  )

  const clave = await importarClavePrivada(credentials.private_key)
  const firma = await crypto.subtle.sign(
    'RSASSA-PKCS1-v1_5',
    clave,
    new TextEncoder().encode(`${header}.${payload}`),
  )
  const jwt = `${header}.${payload}.${base64url(new Uint8Array(firma))}`

  const resp = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: `grant_type=urn%3Aietf%3Aparams%3Aoauth%3Agrant-type%3Ajwt-bearer&assertion=${jwt}`,
  })

  const json = await resp.json()
  if (!json.access_token) throw new Error('No se pudo obtener access token de Google')
  return json.access_token
}

// Parsea una fecha en formato DD/MM/YYYY, YYYY-MM-DD u otros formatos comunes
function parsearFecha(valor: string): Date | null {
  if (!valor) return null

  // DD/MM/YYYY o D/M/YYYY (formato colombiano)
  const ddmmyyyy = valor.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/)
  if (ddmmyyyy) {
    const [, d, m, y] = ddmmyyyy
    return new Date(`${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}T00:00:00`)
  }

  // YYYY-MM-DD
  const iso = valor.match(/^\d{4}-\d{2}-\d{2}/)
  if (iso) return new Date(valor)

  // Intentar parseo genérico como último recurso
  const d = new Date(valor)
  return isNaN(d.getTime()) ? null : d
}

// Normaliza un número de teléfono: solo dígitos, sin código de país (+57)
function normalizarTel(tel: string): string {
  const soloDigitos = tel.replace(/\D/g, '')
  // Quitar prefijo de Colombia si viene con código de país
  if (soloDigitos.startsWith('57') && soloDigitos.length > 10) {
    return soloDigitos.slice(2)
  }
  return soloDigitos
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const { telefono } = await req.json()

    if (!telefono) {
      return new Response(JSON.stringify({ error: 'El teléfono es requerido' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    const sheetId = Deno.env.get('GOOGLE_SHEET_ID')
    const credentialsRaw = Deno.env.get('GOOGLE_SERVICE_ACCOUNT')

    if (!sheetId || !credentialsRaw) {
      throw new Error('Variables de entorno GOOGLE_SHEET_ID o GOOGLE_SERVICE_ACCOUNT no configuradas')
    }

    const credentials = JSON.parse(credentialsRaw)
    const accessToken = await obtenerAccessToken(credentials)

    // Leer columnas A y E del sheet (fila 1 es encabezado)
    const url = `https://sheets.googleapis.com/v4/spreadsheets/${sheetId}/values/A:E`
    const resp = await fetch(url, {
      headers: { Authorization: `Bearer ${accessToken}` },
    })

    const data = await resp.json()
    const filas: string[][] = data.values ?? []

    // Saltar la fila de encabezados
    const datosFilas = filas.slice(1)

    const telBuscado = normalizarTel(String(telefono))
    const hace90Dias = new Date(Date.now() - 90 * 24 * 60 * 60 * 1000)

    for (const fila of datosFilas) {
      const fechaStr = fila[0] ?? ''  // Columna A: ser (fecha)
      const telSheet = normalizarTel(fila[4] ?? '')  // Columna E: Número Tel

      if (!telSheet || telSheet !== telBuscado) continue

      const fechaRegistro = parsearFecha(fechaStr)

      // Si la fecha no se pudo parsear, bloqueamos por precaución
      if (!fechaRegistro) {
        return new Response(
          JSON.stringify({
            permitido: false,
            mensaje: 'Este número ya existe en la base de datos (fecha no determinada).',
          }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
        )
      }

      if (fechaRegistro >= hace90Dias) {
        return new Response(
          JSON.stringify({
            permitido: false,
            mensaje: 'Este número fue registrado hace menos de 90 días.',
          }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
        )
      }
    }

    // No se encontró o ya pasaron los 90 días
    return new Response(JSON.stringify({ permitido: true }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err instanceof Error ? err.message : 'Error inesperado' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
    )
  }
})
