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

const form = document.getElementById('form-especialidad');
const inputId = document.getElementById('especialidad-id');
const inputNombre = document.getElementById('nombre-especialidad');
const tituloForm = document.getElementById('titulo-formulario');
const btnGuardar = document.getElementById('btn-guardar');
const btnCancelar = document.getElementById('btn-cancelar-edicion');
const tbody = document.getElementById('tabla-especialidades');
const alerta = document.getElementById('alerta-mensaje');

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
    tituloForm.textContent = 'Nueva Especialidad';
    btnGuardar.textContent = 'Guardar';
    btnCancelar.classList.add('d-none');
}

async function cargarEspecialidades() {
    try {
        const respuesta = await apiFetch('/api/especialidades');
        const lista = extraerLista(respuesta);
        tbody.innerHTML = '';

        if (lista.length === 0) {
            tbody.innerHTML = '<tr><td colspan="2" class="text-center">No hay especialidades registradas.</td></tr>';
            return;
        }

        lista.forEach(item => {
            const id = item.id || item.Id || item.especialidadId || item.EspecialidadId;
            const nombre = item.nombre || item.Nombre;

            const tr = document.createElement('tr');
            tr.innerHTML =
                '<td>' + nombre + '</td>' +
                '<td>' +
                    '<button class="btn-editar" data-id="' + id + '" data-nombre="' + nombre + '">Editar</button> ' +
                    '<button class="btn-eliminar" data-id="' + id + '" data-nombre="' + nombre + '">Eliminar</button>' +
                '</td>';
            tbody.appendChild(tr);
        });

        document.querySelectorAll('.btn-editar').forEach(btn => {
            btn.addEventListener('click', () => {
                inputId.value = btn.dataset.id;
                inputNombre.value = btn.dataset.nombre;
                tituloForm.textContent = 'Editar Especialidad';
                btnGuardar.textContent = 'Actualizar';
                btnCancelar.classList.remove('d-none');
                inputNombre.focus();
            });
        });

        document.querySelectorAll('.btn-eliminar').forEach(btn => {
            btn.addEventListener('click', async () => {
                const confirmar = confirm('¿Estás seguro de eliminar la especialidad "' + btn.dataset.nombre + '"?');
                if (!confirmar) return;

                try {
                    await apiFetch('/api/especialidades/' + btn.dataset.id, { method: 'DELETE' });
                    mostrarAlerta('Especialidad eliminada correctamente.', 'exito');
                    cargarEspecialidades();
                } catch (error) {
                    mostrarAlerta(error.message, 'error');
                }
            });
        });
    } catch (error) {
        tbody.innerHTML = '<tr><td colspan="2" class="text-center">Error al cargar datos.</td></tr>';
        mostrarAlerta(error.message, 'error');
    }
}

form.addEventListener('submit', async (e) => {
    e.preventDefault();

    if (!inputNombre.value.trim()) {
        form.classList.add('was-validated');
        return;
    }

    const id = inputId.value;
    const payload = { Nombre: inputNombre.value.trim() };

    try {
        if (id) {
            await apiFetch('/api/especialidades/' + id, {
                method: 'PUT',
                body: JSON.stringify(payload)
            });
            mostrarAlerta('Especialidad actualizada correctamente.', 'exito');
        } else {
            await apiFetch('/api/especialidades', {
                method: 'POST',
                body: JSON.stringify(payload)
            });
            mostrarAlerta('Especialidad registrada correctamente.', 'exito');
        }

        limpiarFormulario();
        cargarEspecialidades();
    } catch (error) {
        mostrarAlerta(error.message, 'error');
    }
});

btnCancelar.addEventListener('click', limpiarFormulario);

cargarEspecialidades();
