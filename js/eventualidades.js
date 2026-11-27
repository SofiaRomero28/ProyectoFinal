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

const form = document.getElementById('form-eventualidad');
const selectProf = document.getElementById('profesional-select');
const filtroProf = document.getElementById('filtro-profesional');
const tbody = document.getElementById('tabla-eventualidades');
const alerta = document.getElementById('alerta-mensaje');

let mapaProfesionales = {};
let listaEventualidades = JSON.parse(localStorage.getItem('eventualidades_grupo06') || '[]');

function mostrarAlerta(mensaje, tipo) {
    alerta.textContent = mensaje;
    alerta.className = 'alerta ' + (tipo === 'exito' ? 'alerta-exito' : 'alerta-error');
    alerta.classList.remove('d-none');
    setTimeout(() => alerta.classList.add('d-none'), 4500);
}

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
    const filtrados = filtro ? lista.filter(ev => String(ev.profesionalId) === String(filtro)) : lista;
    tbody.innerHTML = '';

    if (filtrados.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" class="text-center">No hay eventualidades registradas.</td></tr>';
        return;
    }

    filtrados.forEach((ev, idx) => {
        const tr = document.createElement('tr');
        tr.innerHTML =
            '<td>' + (mapaProfesionales[ev.profesionalId] || ev.profesionalNombre) + '</td>' +
            '<td>' + ev.inicio.replace('T', ' ') + '</td>' +
            '<td>' + ev.fin.replace('T', ' ') + '</td>' +
            '<td>' + ev.motivo + '</td>' +
            '<td>' + (ev.observacion || '-') + '</td>' +
            '<td><button class="btn-eliminar btn-del-ev" data-idx="' + idx + '">Eliminar</button></td>';
        tbody.appendChild(tr);
    });

    document.querySelectorAll('.btn-del-ev').forEach(btn => {
        btn.addEventListener('click', () => {
            if (!confirm('¿Eliminar esta eventualidad?')) return;
            listaEventualidades.splice(Number(btn.dataset.idx), 1);
            localStorage.setItem('eventualidades_grupo06', JSON.stringify(listaEventualidades));
            mostrarAlerta('Eventualidad eliminada correctamente.', 'exito');
            renderizarTabla(listaEventualidades);
        });
    });
}

filtroProf.addEventListener('change', () => renderizarTabla(listaEventualidades));

form.addEventListener('submit', (e) => {
    e.preventDefault();
    const profId = selectProf.value;
    const motivo = document.getElementById('motivo-select').value;
    const inicio = document.getElementById('fecha-inicio').value;
    const fin = document.getElementById('fecha-fin').value;
    const observacion = document.getElementById('observacion').value.trim();

    if (!profId || !inicio || !fin) {
        mostrarAlerta('Completa profesional, fecha de inicio y fecha de fin.', 'error');
        return;
    }
    if (inicio >= fin) {
        mostrarAlerta('La fecha/hora de inicio debe ser anterior a la de finalización.', 'error');
        return;
    }

    listaEventualidades.push({
        profesionalId: profId,
        profesionalNombre: mapaProfesionales[profId],
        motivo: motivo,
        inicio: inicio,
        fin: fin,
        observacion: observacion
    });

    localStorage.setItem('eventualidades_grupo06', JSON.stringify(listaEventualidades));
    form.reset();
    mostrarAlerta('Eventualidad registrada correctamente.', 'exito');
    renderizarTabla(listaEventualidades);
});

async function iniciar() {
    await cargarProfesionales();
    renderizarTabla(listaEventualidades);
}

iniciar();
