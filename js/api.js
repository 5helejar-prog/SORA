const SUPABASE_URL = 'https://aazxowwwuisfcqjkmjrk.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_gUWE_hPUhnP1ssIP6xZz4g_NUycEkBf';

const sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

function mostrarAlerta(mensaje, tipo = 'info') {
  const alerta = document.getElementById('alerta');
  if (!alerta) return;
  alerta.className = `alert alert-${tipo}`;
  alerta.textContent = mensaje;
}

function netejarAlerta() {
  const alerta = document.getElementById('alerta');
  if (!alerta) return;
  alerta.className = 'alert d-none';
  alerta.textContent = '';
}

async function actualitzarEstatSessio() {
  const { data: { session } } = await sb.auth.getSession();
  const user = session?.user || null;

  const estat = document.getElementById('estado-sesion');
  const btnLogin = document.getElementById('btn-nav-login');
  const btnLogout = document.getElementById('btn-logout');
  const inputUsuario = document.getElementById('reserva-usuario');

  if (estat) {
    estat.textContent = user ? `Sessió: ${user.email}` : 'Invitado';
  }
  btnLogin?.classList.toggle('d-none', Boolean(user));
  btnLogout?.classList.toggle('d-none', !user);

  if (inputUsuario) {
    if (user) {
      const { data: perfil } = await sb
        .from('usuarios')
        .select('id')
        .eq('email', user.email)
        .maybeSingle();

      inputUsuario.value = perfil ? String(perfil.id) : '';
      if (!perfil) {
        mostrarAlerta('No s\'ha trobat cap usuari amb aquest correu a la taula usuarios.', 'warning');
      }
    } else {
      inputUsuario.value = '';
    }
  }

  if (user) {
    await carregarMisReservas();
  }
}

async function loginEmail(event) {
  event.preventDefault();
  netejarAlerta();

  const email = document.getElementById('login-email')?.value.trim();
  const password = document.getElementById('login-password')?.value || '';

  if (!email || password.length < 6) {
    mostrarAlerta('Introdueix un correu vàlid i una contrasenya de mínim 6 caràcters.', 'warning');
    return;
  }

  const { error } = await sb.auth.signInWithPassword({ email, password });
  if (error) {
    mostrarAlerta('No s\'ha pogut iniciar sessió. Revisa les dades.', 'danger');
    return;
  }

  mostrarAlerta('Sessió iniciada correctament.', 'success');
  await actualitzarEstatSessio();
  if (typeof mostrarSeccion === 'function') mostrarSeccion('conciertos');
}

async function registroEmail() {
  netejarAlerta();
  const email = document.getElementById('login-email')?.value.trim();
  const password = document.getElementById('login-password')?.value || '';

  if (!email || password.length < 6) {
    mostrarAlerta('Introdueix un correu i una contrasenya de mínim 6 caràcters.', 'warning');
    return;
  }

  const { error } = await sb.auth.signUp({ email, password });
  if (error) {
    mostrarAlerta('No s\'ha pogut crear el compte.', 'danger');
    return;
  }

  mostrarAlerta('Compte creat. Ja pots iniciar sessió.', 'success');
}

async function cerrarSesion() {
  await sb.auth.signOut();
  mostrarAlerta('Sessió tancada.', 'info');
  await actualitzarEstatSessio();
}

function configurarGoogleOAuth() {
  const btn = document.getElementById('btn-google');
  if (!btn) return;
  btn.addEventListener('click', async () => {
    const { error } = await sb.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: 'https://5helejar-prog.github.io/SORA/' }
    });
    if (error) mostrarAlerta('Google OAuth no està configurat en aquest projecte.', 'warning');
  });
}

async function carregarConciertos() {
  const tbody = document.getElementById('tabla-conciertos');
  const select = document.getElementById('reserva-concierto');

  const { data, error } = await sb
    .from('conciertos')
    .select('id, título, ciudad, fecha, plazas_disponibles')
    .order('fecha', { ascending: true });

  if (error) {
    mostrarAlerta('Error en carregar els concerts.', 'danger');
    return;
  }

  if (tbody) {
    tbody.textContent = '';
    (data || []).forEach((c) => {
      const tr = document.createElement('tr');

      const tdTitulo = document.createElement('td');
      tdTitulo.textContent = c.título;

      const tdCiudad = document.createElement('td');
      tdCiudad.textContent = c.ciudad;

      const tdFecha = document.createElement('td');
      tdFecha.textContent = c.fecha;

      const tdPlazas = document.createElement('td');
      tdPlazas.textContent = String(c.plazas_disponibles);

      const tdAccion = document.createElement('td');
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn btn-sm btn-outline-light';
      btn.textContent = 'Reservar';
      btn.disabled = c.plazas_disponibles <= 0;
      btn.onclick = () => {
        if (select) select.value = String(c.id);
        if (typeof mostrarSeccion === 'function') mostrarSeccion('reservas');
      };
      tdAccion.appendChild(btn);

      tr.append(tdTitulo, tdCiudad, tdFecha, tdPlazas, tdAccion);
      tbody.appendChild(tr);
    });
  }

  if (select) {
    const valorActual = select.value;
    select.textContent = '';
    const optDefault = document.createElement('option');
    optDefault.value = '';
    optDefault.textContent = 'Selecciona un concierto...';
    select.appendChild(optDefault);

    (data || []).forEach((c) => {
      const opt = document.createElement('option');
      opt.value = String(c.id);
      opt.textContent = `${c.título} (${c.plazas_disponibles} plazas)`;
      select.appendChild(opt);
    });
    if (valorActual) select.value = valorActual;
  }
}

async function enviarReserva(event) {
  event.preventDefault();
  netejarAlerta();

  const usuarioId = Number(document.getElementById('reserva-usuario')?.value);
  const conciertoId = Number(document.getElementById('reserva-concierto')?.value);
  const cantidad = Number(document.getElementById('reserva-entradas')?.value);
  const msg = document.getElementById('reserva-mensaje');

  if (!Number.isInteger(usuarioId) || usuarioId < 1 || !Number.isInteger(conciertoId) || !Number.isInteger(cantidad) || cantidad < 1) {
    mostrarAlerta('Revisa els camps del formulari.', 'warning');
    return;
  }

  const { data: concierto, error: errConcert } = await sb
    .from('conciertos')
    .select('id, plazas_disponibles')
    .eq('id', conciertoId)
    .single();

  if (errConcert || !concierto) {
    mostrarAlerta('No s\'ha pogut verificar les places del concert.', 'danger');
    return;
  }

  if (cantidad > concierto.plazas_disponibles) {
    mostrarAlerta(`Només queden ${concierto.plazas_disponibles} places disponibles.`, 'warning');
    return;
  }

  const { error: errInsert } = await sb
    .from('reservas')
    .insert({ usuario_id: usuarioId, concierto_id: conciertoId, cantidad_entradas: cantidad });

  if (errInsert) {
    mostrarAlerta('No s\'ha pogut guardar la reserva.', 'danger');
    return;
  }

  const novesPlaces = concierto.plazas_disponibles - cantidad;
  await sb.from('conciertos').update({ plazas_disponibles: novesPlaces }).eq('id', conciertoId);

  if (msg) msg.textContent = 'Reserva confirmada.';
  mostrarAlerta('Reserva creada i places actualitzades.', 'success');
  document.getElementById('form-reserva')?.reset();
  await carregarConciertos();
  await carregarMisReservas();
}

async function carregarMisReservas() {
  const contenidor = document.getElementById('lista-mis-reservas');
  if (!contenidor) return;

  const { data, error } = await sb
    .from('reservas')
    .select('id, usuario_id, cantidad_entradas, concierto_id, conciertos(título, ciudad, fecha, plazas_disponibles)')
    .order('id', { ascending: false });

  contenidor.textContent = '';

  if (error) {
    const p = document.createElement('p');
    p.className = 'text-danger';
    p.textContent = 'No s\'han pogut carregar les reserves.';
    contenidor.appendChild(p);
    return;
  }

  if (!data || data.length === 0) {
    const p = document.createElement('p');
    p.className = 'text-secondary';
    p.textContent = 'No hi ha reserves registrades.';
    contenidor.appendChild(p);
    return;
  }

  data.forEach((r) => {
    const col = document.createElement('div');
    col.className = 'col-md-6';

    const card = document.createElement('div');
    card.className = 'card bg-black border-secondary p-3';

    const h5 = document.createElement('h5');
    h5.textContent = r.conciertos?.título || `Concert #${r.concierto_id}`;

    const pInfo = document.createElement('p');
    pInfo.className = 'mb-2 text-secondary';
    pInfo.textContent = `${r.conciertos?.ciudad || ''} · ${r.conciertos?.fecha || ''} · Usuari #${r.usuario_id} · ${r.cantidad_entradas} entrades`;

    const btnEditar = document.createElement('button');
    btnEditar.type = 'button';
    btnEditar.className = 'btn btn-sm btn-outline-light me-2';
    btnEditar.textContent = 'Editar';
    btnEditar.onclick = () => editarReserva(r);

    const btnEliminar = document.createElement('button');
    btnEliminar.type = 'button';
    btnEliminar.className = 'btn btn-sm btn-outline-danger';
    btnEliminar.textContent = 'Cancelar';
    btnEliminar.onclick = () => eliminarReserva(r);

    card.append(h5, pInfo, btnEditar, btnEliminar);
    col.appendChild(card);
    contenidor.appendChild(col);
  });
}

async function editarReserva(reserva) {
  const nova = Number(prompt('Nova quantitat d\'entrades:', reserva.cantidad_entradas));
  if (!Number.isInteger(nova) || nova < 1) return;

  const diferencia = nova - reserva.cantidad_entradas;
  const placesActuals = reserva.conciertos?.plazas_disponibles ?? 0;

  if (diferencia > placesActuals) {
    mostrarAlerta(`No hi ha prou places disponibles (${placesActuals} lliures).`, 'warning');
    return;
  }

  const { error } = await sb
    .from('reservas')
    .update({ cantidad_entradas: nova })
    .eq('id', reserva.id);

  if (error) {
    mostrarAlerta('No s\'ha pogut actualitzar la reserva.', 'danger');
    return;
  }

  await sb
    .from('conciertos')
    .update({ plazas_disponibles: placesActuals - diferencia })
    .eq('id', reserva.concierto_id);

  mostrarAlerta('Reserva actualitzada.', 'success');
  await carregarConciertos();
  await carregarMisReservas();
}

async function eliminarReserva(reserva) {
  if (!confirm('Segur que vols cancel·lar aquesta reserva?')) return;

  const { error } = await sb.from('reservas').delete().eq('id', reserva.id);
  if (error) {
    mostrarAlerta('No s\'ha pogut cancel·lar la reserva.', 'danger');
    return;
  }

  const { data: concert } = await sb
    .from('conciertos')
    .select('plazas_disponibles')
    .eq('id', reserva.concierto_id)
    .single();

  if (concert) {
    await sb
      .from('conciertos')
      .update({ plazas_disponibles: concert.plazas_disponibles + reserva.cantidad_entradas })
      .eq('id', reserva.concierto_id);
  }

  mostrarAlerta('Reserva cancel·lada i places retornades.', 'success');
  await carregarConciertos();
  await carregarMisReservas();
}

document.addEventListener('DOMContentLoaded', async () => {
  configurarGoogleOAuth();
  await carregarConciertos();
  await actualitzarEstatSessio();
});
