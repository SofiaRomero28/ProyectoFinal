import { apiFetch, extraerLista } from './api.js';

const token = localStorage.getItem('token');
const usuario = localStorage.getItem('usuario');

if (!token) {
    window.location.href = 'login.html';
}

const spanUsuario = document.getElementById('nombre-usuario');
if (spanUsuario && usuario) {
    spanUsuario.textContent = usuario;
}

document.getElementById('btn-cerrar-sesion').addEventListener('click', () => {
    localStorage.removeItem('token');
    localStorage.removeItem('usuario');
    window.location.href = '../index.html';
});

const diasNombres = { '0': 'Domingo', '1': 'Lunes', '2': 'Martes', '3': 'Miércoles', '4': 'Jueves', '5': 'Viernes', '6': 'Sábado' };
const form = document.getElementById('form-horario');
const selectProf = document.getElementById('profesional-select');
const filtroProf = document.getElementById('filtro-profesional');
const checkAlmuerzo = document.getElementById('tiene-almuerzo');
const bloqueAlmuerzo = document.getElementById('bloque-almuerzo');
const tbody = document.getElementById('tabla-horarios');
const alerta = document.getElementById('alerta-mensaje');

let mapaProfesionales = {};
let listaLocalHorarios = JSON.parse(localStorage.getItem('horarios_grupo06') || '[]');

function mostrarAlerta(mensaje, tipo) {
    alerta.textContent = mensaje;
    alerta.className = 'alerta ' + (tipo === 'exito' ? 'alerta-exito' : 'alerta-error');
    alerta.classList.remove('d-none');
    setTimeout(() => alerta.classList.add('d-none'), 4500);
}

checkAlmuerzo.addEventListener('change', () => {
    bloqueAlmuerzo.classList.toggle('d-none', !checkAlmuerzo.checked);
});

async function cargarProfesionales() {
    try {
        const resp = await apiFetch('/api/profesionales');
        const lista = extraerLista(resp);
        selectProf.innerHTML = '<option value="">Selecciona un profesional...</option>';
        filtroProf.innerHTML = '<option value="">Todos los profesionales</option>';
        mapaProfesionales = {};

        lista.forEach(p => {
            const id = p.id || p.Id || p.profesionalId;
            const nom = ((p.nombres || p.Nombres || '') + ' ' + (p.apellidos || p.Apellidos || '')).trim();
            mapaProfesionales[id] = nom;

            const opt1 = document.createElement('option');
            opt1.value = id;
            opt1.textContent = nom;
            selectProf.appendChild(opt1);

            const opt2 = document.createElement('option');
            opt2.value = id;
            opt2.textContent = nom;
            filtroProf.appendChild(opt2);
        });
    } catch (error) {
        mostrarAlerta(error.message, 'error');
    }
}

function renderizarTabla(lista) {
    const filtro = filtroProf.value;
    const filtrados = filtro ? lista.filter(h => String(h.profesionalId) === String(filtro)) : lista;
    tbody.innerHTML = '';

    if (filtrados.length === 0) {
        tbody.innerHTML = '<tr><td colspan="5" class="text-center">No hay horarios configurados.</td></tr>';
        return;
    }

    filtrados.forEach((h, idx) => {
        const tr = document.createElement('tr');
        const almuerzoTxt = h.tieneAlmuerzo ? (h.almuerzoInicio + ' - ' + h.almuerzoFin) : 'Sin almuerzo';
        tr.innerHTML =
            '<td>' + (mapaProfesionales[h.profesionalId] || h.profesionalNombre || 'Profesional') + '</td>' +
            '<td>' + (diasNombres[String(h.dia)] || h.dia) + '</td>' +
            '<td>' + h.horaInicio + ' - ' + h.horaFin + '</td>' +
            '<td>' + almuerzoTxt + '</td>' +
            '<td><button class="btn-eliminar btn-del-hor" data-idx="' + idx + '">Eliminar</button></td>';
        tbody.appendChild(tr);
    });

    document.querySelectorAll('.btn-del-hor').forEach(btn => {
        btn.addEventListener('click', () => {
            if (!confirm('¿Eliminar este bloque de horario?')) return;
            listaLocalHorarios.splice(Number(btn.dataset.idx), 1);
            localStorage.setItem('horarios_grupo06', JSON.stringify(listaLocalHorarios));
            mostrarAlerta('Horario eliminado correctamente.', 'exito');
            renderizarTabla(listaLocalHorarios);
        });
    });
}

filtroProf.addEventListener('change', () => renderizarTabla(listaLocalHorarios));

form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const profId = selectProf.value;
    const inicio = document.getElementById('hora-inicio').value;
    const fin = document.getElementById('hora-fin').value;
    const diasMarcados = Array.from(document.querySelectorAll('.check-dia:checked')).map(c => c.value);

    if (!profId || !inicio || !fin || diasMarcados.length === 0) {
        mostrarAlerta('Selecciona profesional, al menos un día y las horas.', 'error');
        return;
    }
    if (inicio >= fin) {
        mostrarAlerta('La hora de inicio debe ser menor a la hora de fin.', 'error');
        return;
    }

    const tieneAlm = checkAlmuerzo.checked;
    const almInicio = document.getElementById('almuerzo-inicio').value;
    const almFin = document.getElementById('almuerzo-fin').value;

    if (tieneAlm && (!almInicio || !almFin || almInicio >= almFin || almInicio < inicio || almFin > fin)) {
        mostrarAlerta('El bloque de almuerzo debe estar dentro de la jornada laboral.', 'error');
        return;
    }

    diasMarcados.forEach(dia => {
        listaLocalHorarios.push({
            profesionalId: profId,
            profesionalNombre: mapaProfesionales[profId],
            dia: dia,
            horaInicio: inicio,
            horaFin: fin,
            tieneAlmuerzo: tieneAlm,
            almuerzoInicio: almInicio,
            almuerzoFin: almFin
        });
    });

    localStorage.setItem('horarios_grupo06', JSON.stringify(listaLocalHorarios));
    mostrarAlerta('Horarios laborales registrados correctamente.', 'exito');
    renderizarTabla(listaLocalHorarios);
});

async function iniciar() {
    await cargarProfesionales();
    renderizarTabla(listaLocalHorarios);
}

iniciar();
