import { apiFetch, extraerLista } from './api.js';

const token = localStorage.getItem('token');
const usuario = localStorage.getItem('usuario');

if (!token) {
    window.location.href = '../index.html';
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

const form = document.getElementById('form-profesional');
const inputId = document.getElementById('profesional-id');
const inputDocumento = document.getElementById('documento');
const inputNombres = document.getElementById('nombres');
const inputApellidos = document.getElementById('apellidos');
const inputFecha = document.getElementById('fecha-nacimiento');
const selectEspecialidad = document.getElementById('especialidad');
const inputPorcentaje = document.getElementById('porcentaje');
const selectFiltroEstado = document.getElementById('filtro-estado');
const tituloForm = document.getElementById('titulo-formulario');
const btnGuardar = document.getElementById('btn-guardar');
const btnCancelar = document.getElementById('btn-cancelar-edicion');
const tbody = document.getElementById('tabla-profesionales');
const alerta = document.getElementById('alerta-mensaje');

let mapaEspecialidades = {};
let listaProfesionalesCache = [];

function mostrarAlerta(mensaje, tipo) {
    alerta.textContent = mensaje;
    alerta.className = 'alerta ' + (tipo === 'exito' ? 'alerta-exito' : 'alerta-error');
    alerta.classList.remove('d-none');
    setTimeout(() => {
        alerta.classList.add('d-none');
    }, 4500);
}

function limpiarFormulario() {
    form.reset();
    form.classList.remove('was-validated');
    inputId.value = '';
    tituloForm.textContent = 'Nuevo Profesional';
    btnGuardar.textContent = 'Guardar Profesional';
    btnCancelar.classList.add('d-none');
    inputDocumento.disabled = false;
    inputApellidos.disabled = false;
    inputFecha.disabled = false;
    selectEspecialidad.disabled = false;
}

async function cargarEspecialidadesSelect() {
    try {
        const respuesta = await apiFetch('/api/especialidades');
        const lista = extraerLista(respuesta);
        selectEspecialidad.innerHTML = '<option value="">Selecciona una especialidad...</option>';
        mapaEspecialidades = {};

        lista.forEach(item => {
            const id = item.id || item.Id || item.especialidadId || item.EspecialidadId;
            const nombre = item.nombre || item.Nombre;
            mapaEspecialidades[id] = nombre;

            const opt = document.createElement('option');
            opt.value = id;
            opt.textContent = nombre;
            selectEspecialidad.appendChild(opt);
        });
    } catch (error) {
        selectEspecialidad.innerHTML = '<option value="">Error al cargar</option>';
        mostrarAlerta(error.message, 'error');
    }
}

function renderizarTabla() {
    const filtro = selectFiltroEstado.value;
    tbody.innerHTML = '';

    const filtrados = listaProfesionalesCache.filter(item => {
        const activo = item.estado !== undefined ? item.estado : item.Estado;
        if (filtro === 'activos') return Boolean(activo) === true;
        if (filtro === 'inactivos') return Boolean(activo) === false;
        return true;
    });

    if (filtrados.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" class="text-center">No hay profesionales para mostrar.</td></tr>';
        return;
    }

    filtrados.forEach(item => {
        const id = item.id || item.Id || item.profesionalId || item.ProfesionalId;
        const doc = item.documento || item.Documento || '';
        const nom = item.nombres || item.Nombres || '';
        const ape = item.apellidos || item.Apellidos || '';
        const porc = item.porcentaje ?? item.Porcentaje ?? 0;
        const estado = Boolean(item.estado !== undefined ? item.estado : item.Estado);
        const espId = item.especialidadId || item.EspecialidadId || item.especialidad || item.Especialidad;
        const espNombre = item.especialidadNombre || item.EspecialidadNombre || mapaEspecialidades[espId] || 'Sin asignar';

        const badgeEstado = estado
            ? '<span style="background:#dcfce7;color:#166534;padding:4px 8px;border-radius:4px;font-size:12px;font-weight:600;">Activo</span>'
            : '<span style="background:#fee2e2;color:#991b1b;padding:4px 8px;border-radius:4px;font-size:12px;font-weight:600;">Inactivo</span>';

        const textoBotonEstado = estado ? 'Desactivar' : 'Activar';
        const claseBotonEstado = estado ? 'btn-eliminar' : 'btn-editar';

        const tr = document.createElement('tr');
        tr.innerHTML =
            '<td>' + doc + '</td>' +
            '<td>' + nom + ' ' + ape + '</td>' +
            '<td>' + espNombre + '</td>' +
            '<td>' + porc + '%</td>' +
            '<td>' + badgeEstado + '</td>' +
            '<td>' +
                '<button class="btn-editar btn-edit-prof" data-id="' + id + '" data-nom="' + nom + '" data-porc="' + porc + '" data-estado="' + estado + '">Editar</button> ' +
                '<button class="' + claseBotonEstado + ' btn-toggle-estado" data-id="' + id + '" data-nom="' + nom + '" data-porc="' + porc + '" data-estado="' + estado + '">' + textoBotonEstado + '</button>' +
            '</td>';
        tbody.appendChild(tr);
    });

    document.querySelectorAll('.btn-edit-prof').forEach(btn => {
        btn.addEventListener('click', () => {
            inputId.value = btn.dataset.id;
            inputNombres.value = btn.dataset.nom;
            inputPorcentaje.value = btn.dataset.porc;
            inputId.dataset.estadoActual = btn.dataset.estado;

            inputDocumento.disabled = true;
            inputApellidos.disabled = true;
            inputFecha.disabled = true;
            selectEspecialidad.disabled = true;

            tituloForm.textContent = 'Editar Profesional (Nombres y Porcentaje)';
            btnGuardar.textContent = 'Actualizar Profesional';
            btnCancelar.classList.remove('d-none');
            inputNombres.focus();
        });
    });

    document.querySelectorAll('.btn-toggle-estado').forEach(btn => {
        btn.addEventListener('click', async () => {
            const estadoActual = btn.dataset.estado === 'true';
            const nuevoEstado = !estadoActual;
            const accionTexto = nuevoEstado ? 'activar' : 'desactivar';

            if (!confirm('¿Deseas ' + accionTexto + ' al profesional "' + btn.dataset.nom + '"?')) return;

            try {
                await apiFetch('/api/profesionales/' + btn.dataset.id, {
                    method: 'PUT',
                    body: JSON.stringify({
                        Nombres: btn.dataset.nom,
                        Porcentaje: parseInt(btn.dataset.porc, 10),
                        Estado: nuevoEstado
                    })
                });
                mostrarAlerta('Estado del profesional actualizado correctamente.', 'exito');
                cargarProfesionales();
            } catch (error) {
                mostrarAlerta(error.message, 'error');
            }
        });
    });
}

async function cargarProfesionales() {
    try {
        const respuesta = await apiFetch('/api/profesionales');
        listaProfesionalesCache = extraerLista(respuesta);
        renderizarTabla();
    } catch (error) {
        tbody.innerHTML = '<tr><td colspan="6" class="text-center">Error al cargar profesionales.</td></tr>';
        mostrarAlerta(error.message, 'error');
    }
}

selectFiltroEstado.addEventListener('change', renderizarTabla);

form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const id = inputId.value;

    if (id) {
        if (!inputNombres.value.trim() || inputPorcentaje.value === '') {
            form.classList.add('was-validated');
            return;
        }

        try {
            await apiFetch('/api/profesionales/' + id, {
                method: 'PUT',
                body: JSON.stringify({
                    Nombres: inputNombres.value.trim(),
                    Porcentaje: parseInt(inputPorcentaje.value, 10),
                    Estado: inputId.dataset.estadoActual === 'true'
                })
            });
            mostrarAlerta('Profesional actualizado correctamente.', 'exito');
            limpiarFormulario();
            cargarProfesionales();
        } catch (error) {
            mostrarAlerta(error.message, 'error');
        }
        return;
    }

    if (!inputDocumento.value.trim() || !inputNombres.value.trim() || !inputApellidos.value.trim() || !selectEspecialidad.value || inputPorcentaje.value === '') {
        form.classList.add('was-validated');
        return;
    }

    const payload = {
        Documento: inputDocumento.value.trim(),
        Nombres: inputNombres.value.trim(),
        Apellidos: inputApellidos.value.trim(),
        Porcentaje: parseInt(inputPorcentaje.value, 10),
        Estado: true,
        Especialidad: parseInt(selectEspecialidad.value, 10)
    };

    if (inputFecha.value) {
        payload.FechaNacimiento = inputFecha.value;
    }

    try {
        await apiFetch('/api/profesionales', {
            method: 'POST',
            body: JSON.stringify(payload)
        });
        mostrarAlerta('Profesional registrado correctamente.', 'exito');
        limpiarFormulario();
        cargarProfesionales();
    } catch (error) {
        mostrarAlerta(error.message, 'error');
    }
});

btnCancelar.addEventListener('click', limpiarFormulario);

async function iniciar() {
    await cargarEspecialidadesSelect();
    await cargarProfesionales();
}

iniciar();
