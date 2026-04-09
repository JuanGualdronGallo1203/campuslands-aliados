import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

function generarCodigoAliado(nombre: string, documento: string | number | undefined, id: number): string {
  const X = nombre.trim().substring(0, 2).toUpperCase()
  const docStr = documento ? String(documento) : '000'
  const Y = docStr.slice(-3)
  return `AL-${X}${Y}-${id}`
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
    )

    const body = await req.json()
    const { nombre, apellido, telefono, password, correo, segundo_nombre, segundo_apellido, documento } = body

    if (!nombre || !telefono || !password) {
      return new Response(JSON.stringify({ error: 'nombre, telefono y password son requeridos' }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 400,
      })
    }

    const authEmail = `${telefono.trim().replace(/\s+/g, '')}@aliados.campuslands.co`

    const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
      email: authEmail,
      password,
      email_confirm: true,
    })

    if (authError) {
      return new Response(JSON.stringify({ error: authError.message }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 400,
      })
    }

    const authUserId = authData.user.id

    // Insertar aliado sin codigo_aliado aún (necesitamos el id primero)
    const { data: aliado, error: insertError } = await supabaseAdmin
      .from('aliado')
      .insert({
        auth_user_id: authUserId,
        nombre: nombre.trim(),
        segundo_nombre: segundo_nombre?.trim() || null,
        apellido: apellido?.trim() || null,
        segundo_apellido: segundo_apellido?.trim() || null,
        correo: correo?.trim() || null,
        telefono: telefono.trim(),
        documento: documento ? Number(documento) : null,
      })
      .select('id')
      .single()

    if (insertError) {
      await supabaseAdmin.auth.admin.deleteUser(authUserId)
      return new Response(JSON.stringify({ error: insertError.message }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 400,
      })
    }

    // Generar codigo_aliado usando el conteo total de aliados (número secuencial sin huecos)
    const { count: totalAliados } = await supabaseAdmin
      .from('aliado')
      .select('id', { count: 'exact', head: true })

    const codigoAliado = generarCodigoAliado(nombre, documento, totalAliados ?? aliado.id)

    const { error: updateError } = await supabaseAdmin
      .from('aliado')
      .update({ codigo_aliado: codigoAliado })
      .eq('id', aliado.id)

    if (updateError) {
      return new Response(JSON.stringify({ error: updateError.message }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 400,
      })
    }

    return new Response(JSON.stringify({ data: { id: aliado.id, codigo_aliado: codigoAliado } }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 200,
    })
  } catch (err) {
    return new Response(JSON.stringify({ error: err instanceof Error ? err.message : 'Error inesperado' }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 500,
    })
  }
})
