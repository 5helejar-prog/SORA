// Configuración de conexión a Supabase
const SUPABASE_URL = 'https://aazxowwwuisfcqjkmjrk.supabase.co';
const SUPABASE_KEY = 'sb_publishable_gUWE_hPUhnP1ssIP6xZz4g_NUycEkBf';

const supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

// Cargar conciertos desde Supabase y pintarlos en la tabla
async function cargarConciertos() {
  const { data, error } = await supabaseClient
    .from('conciertos')
    .select('*')
    .order('fecha', { ascending: true });

  if (error) {
    mostrarAlerta('Error al cargar conciertos: ' + error.message, 'danger');
    return;
  }

  const tbody = document.getElementById('tabla-conciertos');
const select = document.getElementById('reserva-concierto');

  tbody.innerHTML = '';
  select.innerHTML = '<option value="">Selecciona un concierto...</option>';

  data.forEach(c => {
    tbody.innerHTML += `
      <tr>
        <td>${c['título']}</td>
        <td>${c.ciudad}</td>
        <td>${c.fecha}</td>
        <td>${c.plazas_disponibles}</td>
        <td>
          <button class="btn btn-sm btn-outline-light" onclick="prepararReserva(${c.id})">Reservar</button>
        </td>
      </tr>
    `;
    select.innerHTML += `<option value="${c.id}">${c['título']} (${c.ciudad})</option>`;
  });
}

function prepararReserva(id) {
  document.getElementById('concierto_id').value = id;
  mostrarSeccion('reservas');
}

// Ejecutar al abrir la página
document.addEventListener('DOMContentLoaded', cargarConciertos);
async function enviarReserva(event) {
  event.preventDefault();

  const usuarioId = parseInt(document.getElementById('reserva-usuario').value, 10);
  const conciertoId = parseInt(document.getElementById('reserva-concierto').value, 10);
  const cantidadEntradas = parseInt(document.getElementById('reserva-entradas').value, 10);
  const mensaje = document.getElementById('reserva-mensaje');

  const { error } = await supabaseClient
    .from('reservas')
    .insert([{
      usuario_id: usuarioId,
      concierto_id: conciertoId,
      cantidad_entradas: cantidadEntradas
    }]);

  if (error) {
    console.error('Error al reservar:', error);
    mensaje.innerHTML = `<div class="alert alert-danger mt-3">Error al guardar la reserva: ${error.message}</div>`;
    return;
  }

  mensaje.innerHTML = `<div class="alert alert-success mt-3">¡Reserva confirmada (${cantidadEntradas} entradas)! Nos vemos en el concierto.</div>`;
  event.target.reset();
}

