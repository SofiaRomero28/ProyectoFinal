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

const form = document.getElementById('form-servicio');
const inputId = document.getElementById('servicio-id');
const inputNombre = document.getElementById('nombre');
const selectEspecialidad = document.getElementById('especialidad');
const inputPrecio = document.getElementById('precio');
const inputDuracion = document.getElementById('duracion');
const inputDescripcion = document.getElementById('descripcion');
const tituloForm = document.getElementById('titulo-formulario');
const btnGuardar = document.getElementById('btn-guardar');
const btnCancelar = document.getElementById('btn-cancelar-edicion');
const tbody = document.getElementById('tabla-servicios');
const alerta = document.getElementById('alerta-mensaje');

let mapaEspecialidades = {};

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
    selectEspecialidad.disabled = false;
    tituloForm.textContent = 'Nuevo Servicio';
    btnGuardar.textContent = 'Guardar Servicio';
    btnCancelar.classList.add('d-none');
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

async function cargarServicios() {
    try {
        const respuesta = await apiFetch('/api/servicios');
        const lista = extraerLista(respuesta);
        tbody.innerHTML = '';

        if (lista.length === 0) {
            tbody.innerHTML = '<tr><td colspan="7" class="text-center">No hay servicios registrados.</td></tr>';
            return;
        }

        lista.forEach(item => {
            const id = item.id || item.Id || item.servicioId || item.ServicioId;
            const nom = item.nombre || item.Nombre || '';
            const desc = item.descripcion || item.Descripcion || '';
            const precio = item.precio ?? item.Precio ?? 0;
            const duracion = item.duracion ?? item.Duracion ?? 0;
            const activo = Boolean(item.activo !== undefined ? item.activo : (item.Activo !== undefined ? item.Activo : true));
            const espId = item.especialidadId || item.EspecialidadId || item.especialidad || item.Especialidad;
            const espNombre = item.especialidadNombre || item.EspecialidadNombre || mapaEspecialidades[espId] || 'Sin asignar';

            const badgeEstado = activo
                ? '<span style="background:#dcfce7;color:#166534;padding:4px 8px;border-radius:4px;font-size:12px;font-weight:600;">Activo</span>'
                : '<span style="background:#fee2e2;color:#991b1b;padding:4px 8px;border-radius:4px;font-size:12px;font-weight:600;">Inactivo</span>';

            const textoBotonEstado = activo ? 'Desactivar' : 'Activar';
            const claseBotonEstado = activo ? 'btn-eliminar' : 'btn-editar';

            const tr = document.createElement('tr');
            tr.innerHTML =
                '<td>' + nom + '</td>' +
                '<td>' + desc + '</td>' +
                '<td>' + espNombre + '</td>' +
                '<td>$ ' + Number(precio).toLocaleString('es-CO') + '</td>' +
                '<td>' + duracion + ' min</td>' +
                '<td>' + badgeEstado + '</td>' +
                '<td>' +
                    '<button class="btn-editar btn-edit-serv" data-id="' + id + '" data-nom="' + nom + '" data-desc="' + desc + '" data-precio="' + precio + '" data-dur="' + duracion + '" data-esp="' + espId + '" data-activo="' + activo + '">Editar</button> ' +
                    '<button class="' + claseBotonEstado + ' btn-toggle-serv" data-id="' + id + '" data-nom="' + nom + '" data-desc="' + desc + '" data-precio="' + precio + '" data-dur="' + duracion + '" data-activo="' + activo + '">' + textoBotonEstado + '</button>' +
                '</td>';
            tbody.appendChild(tr);
        });

        document.querySelectorAll('.btn-edit-serv').forEach(btn => {
            btn.addEventListener('click', () => {
                inputId.value = btn.dataset.id;
                inputNombre.value = btn.dataset.nom;
                inputDescripcion.value = btn.dataset.desc;
                inputPrecio.value = btn.dataset.precio;
                inputDuracion.value = btn.dataset.dur;
                if (btn.dataset.esp && btn.dataset.esp !== 'undefined') {
                    selectEspecialidad.value = btn.dataset.esp;
                }
                inputId.dataset.activoActual = btn.dataset.activo;

                tituloForm.textContent = 'Editar Servicio';
                btnGuardar.textContent = 'Actualizar Servicio';
                btnCancelar.classList.remove('d-none');
                inputNombre.focus();
            });
        });

        document.querySelectorAll('.btn-toggle-serv').forEach(btn => {
            btn.addEventListener('click', async () => {
                const estadoActual = btn.dataset.activo === 'true';
                const nuevoEstado = !estadoActual;
                const accionTexto = nuevoEstado ? 'activar' : 'desactivar';

                if (!confirm('¿Deseas ' + accionTexto + ' el servicio "' + btn.dataset.nom + '"?')) return;

                try {
                    await apiFetch('/api/servicios/' + btn.dataset.id, {
                        method: 'PUT',
                        body: JSON.stringify({
                            Nombre: btn.dataset.nom,
                            Descripcion: btn.dataset.desc,
                            Precio: parseInt(btn.dataset.precio, 10),
                            Duracion: parseInt(btn.dataset.dur, 10),
                            Activo: nuevoEstado
                        })
                    });
                    mostrarAlerta('Estado del servicio actualizado correctamente.', 'exito');
                    cargarServicios();
                } catch (error) {
                    mostrarAlerta(error.message, 'error');
                }
            });
        });
    } catch (error) {
        tbody.innerHTML = '<tr><td colspan="7" class="text-center">Error al cargar servicios.</td></tr>';
        mostrarAlerta(error.message, 'error');
    }
}

form.addEventListener('submit', async (e) => {
    e.preventDefault();

    const precioInt = parseInt(inputPrecio.value, 10);
    const duracionInt = parseInt(inputDuracion.value, 10);

    if (!inputNombre.value.trim() || !inputDescripcion.value.trim() || !selectEspecialidad.value || isNaN(precioInt) || precioInt <= 0 || isNaN(duracionInt) || duracionInt <= 0) {
        form.classList.add('was-validated');
        return;
    }

    const id = inputId.value;

    try {
        if (id) {
            await apiFetch('/api/servicios/' + id, {
                method: 'PUT',
                body: JSON.stringify({
                    Nombre: inputNombre.value.trim(),
                    Descripcion: inputDescripcion.value.trim(),
                    Precio: precioInt,
                    Duracion: duracionInt,
                    Especialidad: parseInt(selectEspecialidad.value, 10),
                    Activo: inputId.dataset.activoActual === 'true'
                })
            });
            mostrarAlerta('Servicio actualizado correctamente.', 'exito');
        } else {
            await apiFetch('/api/servicios', {
                method: 'POST',
                body: JSON.stringify({
                    Nombre: inputNombre.value.trim(),
                    Descripcion: inputDescripcion.value.trim(),
                    Precio: precioInt,
                    Duracion: duracionInt,
                    Especialidad: parseInt(selectEspecialidad.value, 10)
                })
            });
            mostrarAlerta('Servicio registrado correctamente.', 'exito');
        }

        limpiarFormulario();
        cargarServicios();
    } catch (error) {
        mostrarAlerta(error.message, 'error');
    }
});

btnCancelar.addEventListener('click', limpiarFormulario);

async function iniciar() {
    await cargarEspecialidadesSelect();
    await cargarServicios();
}

iniciar();
