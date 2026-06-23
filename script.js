let preguntas = [];
let idContador = 1;

// ── LOCALSTORAGE ──────────────────────────────────────────────────────────

function guardarLocal() {
  localStorage.setItem('pizarron', JSON.stringify({ idContador, preguntas }));
}

function cargarLocal() {
  const datos = localStorage.getItem('pizarron');
  if (datos) {
    const parsed = JSON.parse(datos);
    preguntas = parsed.preguntas || [];
    idContador = parsed.idContador || (preguntas.length + 1);
    return true;
  }
  return false;
}

async function cargarJSON() {
  const hayLocal = cargarLocal();
  if (hayLocal && preguntas.length > 0) {
    renderizarTodo();
    return;
  }
  try {
    const respuesta = await fetch('preguntas.json');
    const datos = await respuesta.json();
    preguntas = datos.preguntas || [];
    idContador = datos.idContador || (preguntas.length + 1);
  } catch (error) {
    console.warn('No se pudo leer preguntas.json, iniciando vacío.');
    preguntas = [];
    idContador = 1;
  }
  renderizarTodo();
}

// ── EXPORTAR / IMPORTAR ────────────────────────────────────────────────────

function exportarJSON() {
  const datos = { idContador, preguntas };
  const contenido = JSON.stringify(datos, null, 2);
  const blob = new Blob([contenido], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'preguntas.json';
  a.click();
  URL.revokeObjectURL(url);
}

function importarJSON(event) {
  const archivo = event.target.files[0];
  if (!archivo) return;
  const lector = new FileReader();
  lector.onload = function(e) {
    try {
      const datos = JSON.parse(e.target.result);
      if (datos.preguntas && Array.isArray(datos.preguntas)) {
        preguntas = datos.preguntas;
        idContador = datos.idContador || (preguntas.length + 1);
        guardarLocal();
        renderizarTodo();
        alert('✅ Preguntas importadas correctamente.');
      } else {
        alert('❌ El archivo JSON no tiene el formato correcto.');
      }
    } catch (err) {
      alert('❌ Error al leer el archivo JSON.');
    }
  };
  lector.readAsText(archivo);
  event.target.value = '';
}

function limpiarDatos() {
  if (confirm('¿Seguro que quieres borrar todas las preguntas del pizarrón?')) {
    preguntas = [];
    idContador = 1;
    localStorage.removeItem('pizarron');
    renderizarTodo();
  }
}

// ── TABS ──────────────────────────────────────────────────────────────────

function cambiarVista(vista) {
  ['flash', 'quiz', 'nueva'].forEach(v => {
    document.getElementById(`vista-${v}`).classList.toggle('oculto', v !== vista);
    document.getElementById(`tab-${v}`).classList.toggle('activo', v === vista);
  });

  if (vista === 'flash') {
    flashIndice = 0;
    renderizarFlashcards();
  }
  if (vista === 'quiz') {
    resetearQuiz();
  }
}

// ── AGREGAR / ELIMINAR PREGUNTA ─────────────────────────────────────────────

function agregarPregunta() {
  const materia = document.getElementById('input-materia').value.trim();
  const pregunta = document.getElementById('input-pregunta').value.trim();
  const correcta = document.getElementById('input-correcta').value.trim();
  const mal1 = document.getElementById('input-mal1').value.trim();
  const mal2 = document.getElementById('input-mal2').value.trim();

  if (!materia || !pregunta || !correcta || !mal1 || !mal2) {
    alert('Llena todos los campos para agregar la pregunta.');
    return;
  }

  preguntas.push({
    id: idContador++,
    materia,
    pregunta,
    correcta,
    opciones: [correcta, mal1, mal2]
  });
  guardarLocal();

  document.getElementById('input-materia').value = '';
  document.getElementById('input-pregunta').value = '';
  document.getElementById('input-correcta').value = '';
  document.getElementById('input-mal1').value = '';
  document.getElementById('input-mal2').value = '';
  document.getElementById('input-materia').focus();

  renderizarTodo();
}

function eliminarPregunta(id) {
  preguntas = preguntas.filter(p => p.id !== id);
  guardarLocal();
  renderizarTodo();
}

function renderizarListaPreguntas() {
  const cont = document.getElementById('lista-preguntas');
  if (preguntas.length === 0) {
    cont.innerHTML = '';
    return;
  }
  cont.innerHTML = preguntas.map(p => `
    <div class="pregunta-item">
      <div class="pregunta-item-texto"><strong>${p.materia}:</strong> ${p.pregunta}</div>
      <button class="btn-borrar-item" onclick="eliminarPregunta(${p.id})">✕</button>
    </div>
  `).join('');
}

// ── FLASHCARDS ────────────────────────────────────────────────────────────

let flashIndice = 0;

function renderizarFlashcards(direccion) {
  const vacio = document.getElementById('flash-vacio');
  const controles = document.getElementById('flash-controles');
  const stage = document.getElementById('flash-stage');

  if (preguntas.length === 0) {
    vacio.style.display = 'block';
    controles.style.display = 'none';
    stage.style.display = 'none';
    return;
  }

  vacio.style.display = 'none';
  controles.style.display = 'flex';
  stage.style.display = 'flex';

  if (flashIndice >= preguntas.length) flashIndice = 0;
  if (flashIndice < 0) flashIndice = preguntas.length - 1;

  const p = preguntas[flashIndice];
  document.getElementById('flash-tag-frente').textContent = p.materia;
  document.getElementById('flash-tag-reverso').textContent = p.materia;
  document.getElementById('flash-pregunta').textContent = p.pregunta;
  document.getElementById('flash-respuesta').textContent = p.correcta;
  document.getElementById('flash-contador').textContent = `${flashIndice + 1} / ${preguntas.length}`;

  const card = document.getElementById('flashcard');
  card.classList.remove('volteada', 'animar-izq', 'animar-der');
  void card.offsetWidth;
  if (direccion === 'izq') card.classList.add('animar-izq');
  else if (direccion === 'der') card.classList.add('animar-der');
}

function voltearFlashcard() {
  const card = document.getElementById('flashcard');
  card.classList.remove('animar-izq', 'animar-der');
  card.classList.toggle('volteada');
}

function flashSiguiente() {
  flashIndice++;
  renderizarFlashcards('izq');
}

function flashAnterior() {
  flashIndice--;
  renderizarFlashcards('der');
}

// ── QUIZ ──────────────────────────────────────────────────────────────────

let quizPreguntas = [];
let quizIndice = 0;
let quizPuntos = 0;
let quizTimer = null;
let quizTiempoRestante = 15;
const QUIZ_TIEMPO_TOTAL = 15;

function resetearQuiz() {
  document.getElementById('quiz-vacio').style.display = preguntas.length < 2 ? 'block' : 'none';
  document.getElementById('quiz-inicio').style.display = preguntas.length >= 2 ? 'block' : 'none';
  document.getElementById('quiz-en-curso').style.display = 'none';
  document.getElementById('quiz-resultado').style.display = 'none';
  document.getElementById('quiz-total-preguntas').textContent = preguntas.length;
  if (quizTimer) clearInterval(quizTimer);
}

function mezclarArray(arr) {
  const copia = [...arr];
  for (let i = copia.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copia[i], copia[j]] = [copia[j], copia[i]];
  }
  return copia;
}

function iniciarQuiz() {
  quizPreguntas = mezclarArray(preguntas);
  quizIndice = 0;
  quizPuntos = 0;

  document.getElementById('quiz-inicio').style.display = 'none';
  document.getElementById('quiz-resultado').style.display = 'none';
  document.getElementById('quiz-en-curso').style.display = 'block';

  mostrarPreguntaQuiz();
}

function mostrarPreguntaQuiz() {
  if (quizIndice >= quizPreguntas.length) {
    mostrarResultadoQuiz();
    return;
  }

  const p = quizPreguntas[quizIndice];
  document.getElementById('quiz-progreso').textContent = `Pregunta ${quizIndice + 1} / ${quizPreguntas.length}`;
  document.getElementById('quiz-puntos').textContent = `Puntos: ${quizPuntos}`;
  document.getElementById('quiz-tag').textContent = p.materia;
  document.getElementById('quiz-pregunta-texto').textContent = p.pregunta;

  const opcionesMezcladas = mezclarArray(p.opciones);
  const cont = document.getElementById('quiz-opciones');
  cont.innerHTML = opcionesMezcladas.map(op =>
    `<button class="opcion-quiz" onclick="responderQuiz(this, '${op.replace(/'/g, "\\'")}')">${op}</button>`
  ).join('');

  iniciarTimerQuiz();
}

function iniciarTimerQuiz() {
  quizTiempoRestante = QUIZ_TIEMPO_TOTAL;
  actualizarTextoTimer();
  if (quizTimer) clearInterval(quizTimer);

  quizTimer = setInterval(() => {
    quizTiempoRestante--;
    actualizarTextoTimer();
    if (quizTiempoRestante <= 0) {
      clearInterval(quizTimer);
      responderQuiz(null, null); // se acabó el tiempo, cuenta como fallo
    }
  }, 1000);
}

function actualizarTextoTimer() {
  const el = document.getElementById('quiz-timer');
  el.textContent = `⏱ ${quizTiempoRestante}s`;
  el.classList.toggle('urgente', quizTiempoRestante <= 5);
}

function responderQuiz(boton, opcionElegida) {
  clearInterval(quizTimer);
  const p = quizPreguntas[quizIndice];
  const botones = document.querySelectorAll('.opcion-quiz');

  botones.forEach(b => {
    b.disabled = true;
    if (b.textContent === p.correcta) b.classList.add('correcta');
  });

  if (opcionElegida === p.correcta) {
    quizPuntos++;
    document.getElementById('quiz-puntos').textContent = `Puntos: ${quizPuntos}`;
  } else if (boton) {
    boton.classList.add('incorrecta');
  }

  setTimeout(() => {
    quizIndice++;
    mostrarPreguntaQuiz();
  }, 1100);
}

function mostrarResultadoQuiz() {
  document.getElementById('quiz-en-curso').style.display = 'none';
  document.getElementById('quiz-resultado').style.display = 'block';

  const total = quizPreguntas.length;
  document.getElementById('quiz-resultado-num').textContent = `${quizPuntos}/${total}`;

  const pct = (quizPuntos / total) * 100;
  let mensaje;
  if (pct === 100) mensaje = '¡Perfecto! Dominas el tema 🎉';
  else if (pct >= 70) mensaje = '¡Muy bien! Ya casi lo dominas 💪';
  else if (pct >= 40) mensaje = 'Vas bien, pero repasa un poco más 📖';
  else mensaje = 'Te recomiendo repasar estas tarjetas de nuevo 🔁';

  document.getElementById('quiz-resultado-msg').textContent = mensaje;
}

// ── RENDERIZAR TODO ─────────────────────────────────────────────────────────

function renderizarTodo() {
  renderizarListaPreguntas();
  renderizarFlashcards();
  resetearQuiz();
}

// ── INICIO ────────────────────────────────────────────────────────────────

cargarJSON();