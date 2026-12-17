function mostrarSeccion(id) {
  const secciones = ['inicio', 'conciertos', 'reservas', 'login'];
  secciones.forEach(s => document.getElementById(s).classList.add('d-none'));
  document.getElementById(id).classList.remove('d-none');
}

function mostrarAlerta(mensaje, tipo = 'success') {
  const alerta = document.getElementById('alerta');
  alerta.textContent = mensaje;
  alerta.className = `alert alert-${tipo}`;
  setTimeout(() => alerta.classList.add('d-none'), 4000);
}

document.getElementById('form-reserva').addEventListener('submit', function(e) {
  e.preventDefault();
  mostrarAlerta('¡Formulario validado! Listo para conectar con Supabase.', 'success');
});
