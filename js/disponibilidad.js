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

const form = document.getElementById('form-disponibilidad');
const inputFecha = document.getElementById('fecha');
const selectServicio = document.getElementById('servicio');
const selectProfesional = document.getElementById('profesional');
const contenedor = document.getElementById('contenedor-resultados');
const alerta = document.getElementById('alerta-mensaje');

function mostrarAlerta(mensaje, tipo) {
    alerta.textContent = mensaje;
    alerta.className = 'alerta ' + (tipo === 'exito' ? 'alerta-exito' : 'alerta-error');
    alerta.classList.remove('d-none');
    setTimeout(() => {
        alerta.classList.add('d-none');
    }, 4500);
}

async function cargarFiltros() {
    try {
        const [respServicios, respProfesionales] = await Promise.all([
            apiFetch('/api/servicios'),
            apiFetch('/api/profesionales')
        ]);

        const servicios = extraerLista(respServicios);
        servicios.forEach(s => {
            const id = s.id || s.Id || s.servicioId || s.ServicioId;
            const nom = s.nombre || s.Nombre;
            const dur = s.duracion || s.Duracion || '';
            const opt = document.createElement('option');
            opt.value = id;
            opt.textContent = nom + (dur ? ' (' + dur + ' min)' : '');
            selectServicio.appendChild(opt);
        });

        const profesionales = extraerLista(respProfesionales);
        profesionales.forEach(p => {
            const estado = p.estado !== undefined ? p.estado : p.Estado;
            if (estado === false) return;
            const id = p.id || p.Id || p.profesionalId || p.ProfesionalId;
            const nom = (p.nombres || p.Nombres || '') + ' ' + (p.apellidos || p.Apellidos || '');
            const opt = document.createElement('option');
            opt.value = id;
            opt.textContent = nom.trim();
            selectProfesional.appendChild(opt);
        });
    } catch (error) {
        mostrarAlerta(error.message, 'error');
    }
}

async function consultarDisponibilidad() {
    if (!inputFecha.value) {
        form.classList.add('was-validated');
        return;
    }

    const fecha = inputFecha.value;
    const servicioId = selectServicio.value;
    const profesionalId = selectProfesional.value;

    let endpoint = '';
    if (!servicioId) {
        endpoint = '/api/agenda/' + fecha;
    } else if (servicioId && !profesionalId) {
        endpoint = '/api/agenda?fecha=' + fecha + '&servicioId=' + servicioId;
    } else {
        endpoint = '/api/agenda?fecha=' + fecha + '&servicioId=' + servicioId + '&profesionalId=' + profesionalId;
    }

    contenedor.innerHTML = '<p class="subtitulo">Consultando espacios libres...</p>';

    try {
        const respuesta = await apiFetch(endpoint);
        const lista = extraerLista(respuesta);
        contenedor.innerHTML = '';

        if (!lista || lista.length === 0) {
            contenedor.innerHTML = '<p class="subtitulo">No se encontraron horarios disponibles para los criterios seleccionados.</p>';
            return;
        }

        lista.forEach(item => {
            const hora = item.hora || item.Hora || item.horaInicio || item.HoraInicio || item.fecha || item.Fecha || (typeof item === 'string' ? item : 'Horario libre');
            const profNombre = item.profesionalNombre || item.ProfesionalNombre || item.profesional || item.Profesional || 'Profesional disponible';
            const profId = item.profesionalId || item.ProfesionalId || profesionalId || '';
            const servId = item.servicioId || item.ServicioId || servicioId || '';

            const tarjeta = document.createElement('div');
            tarjeta.style.border = '1px solid #93c5fd';
            tarjeta.style.backgroundColor = '#eff6ff';
            tarjeta.style.padding = '16px';
            tarjeta.style.borderRadius = '8px';
            tarjeta.style.textAlign = 'center';

            tarjeta.innerHTML =
                '<div style="font-size: 18px; font-weight: bold; color: #1e3a8a; margin-bottom: 6px;">' + hora + '</div>' +
                '<div style="font-size: 13px; color: #334155; margin-bottom: 12px;">' + profNombre + '</div>' +
                '<button type="button" class="btn-guardar btn-reservar-slot" style="width: 100%; font-size: 13px;" data-fecha="' + fecha + '" data-hora="' + hora + '" data-prof="' + profId + '" data-serv="' + servId + '">Reservar este espacio</button>';

            contenedor.appendChild(tarjeta);
        });

        document.querySelectorAll('.btn-reservar-slot').forEach(btn => {
            btn.addEventListener('click', () => {
                localStorage.setItem('reserva_preseleccion', JSON.stringify({
                    fecha: btn.dataset.fecha,
                    hora: btn.dataset.hora,
                    profesionalId: btn.dataset.prof,
                    servicioId: btn.dataset.serv
                }));
                window.location.href = 'reservas.html';
            });
        });
    } catch (error) {
        contenedor.innerHTML = '<p class="subtitulo">No se pudo obtener la disponibilidad.</p>';
        mostrarAlerta(error.message, 'error');
    }
}

form.addEventListener('submit', (e) => {
    e.preventDefault();
    consultarDisponibilidad();
});

inputFecha.addEventListener('change', () => {
    if (inputFecha.value) consultarDisponibilidad();
});

selectServicio.addEventListener('change', () => {
    if (inputFecha.value) consultarDisponibilidad();
});

selectProfesional.addEventListener('change', () => {
    if (inputFecha.value) consultarDisponibilidad();
});

cargarFiltros();
