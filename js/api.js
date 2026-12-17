// Configuración de conexión a Supabase
const SUPABASE_URL = 'https://aazxowwwuisfcqjkmjrk.supabase.co/rest/v1/';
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
  const select = document.getElementById('concierto_id');

  tbody.innerHTML = '';
  select.innerHTML = '<option value="">Selecciona un concierto...</option>';

  data.forEach(c => {
    tbody.innerHTML += `
      <tr>
        <td>${c.titulo}</td>
        <td>${c.ciudad}</td>
        <td>${c.fecha}</td>
        <td>${c.plazas_disponibles}</td>
        <td>
          <button class="btn btn-sm btn-outline-light" onclick="prepararReserva(${c.id})">Reservar</button>
        </td>
      </tr>
    `;
    select.innerHTML += `<option value="${c.id}">${c.titulo} (${c.ciudad})</option>`;
  });
}

function prepararReserva(id) {
  document.getElementById('concierto_id').value = id;
  mostrarSeccion('reservas');
}

// Ejecutar al abrir la página
document.addEventListener('DOMContentLoaded', cargarConciertos);
