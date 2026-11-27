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

const form = document.getElementById('form-cliente');
const inputId = document.getElementById('cliente-id');
const inputDocumento = document.getElementById('documento');
const inputNombres = document.getElementById('nombres');
const inputApellidos = document.getElementById('apellidos');
const inputFecha = document.getElementById('fecha-nacimiento');
const inputCelular = document.getElementById('celular');
const inputCorreo = document.getElementById('correo');
const tituloForm = document.getElementById('titulo-formulario');
const btnGuardar = document.getElementById('btn-guardar');
const btnCancelar = document.getElementById('btn-cancelar-edicion');
const tbody = document.getElementById('tabla-clientes');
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
    tituloForm.textContent = 'Nuevo Cliente';
    btnGuardar.textContent = 'Guardar Cliente';
    btnCancelar.classList.add('d-none');
}

function renderizarTabla(lista) {
    tbody.innerHTML = '';

    if (!lista || lista.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" class="text-center">No se encontraron clientes.</td></tr>';
        return;
    }

    lista.forEach(item => {
        const id = item.id || item.Id || item.clienteId || item.ClienteId;
        const doc = item.documento || item.Documento || '';
        const nom = item.nombres || item.Nombres || '';
        const ape = item.apellidos || item.Apellidos || '';
        const cel = item.celular || item.Celular || '';
        const cor = item.correo || item.Correo || '';
        const fecRaw = item.fechaNacimiento || item.FechaNacimiento || '';
        const fec = fecRaw ? fecRaw.split('T')[0] : '';

        const tr = document.createElement('tr');
        tr.innerHTML =
            '<td>' + doc + '</td>' +
            '<td>' + nom + '</td>' +
            '<td>' + ape + '</td>' +
            '<td>' + cel + '</td>' +
            '<td>' + cor + '</td>' +
            '<td>' +
                '<button class="btn-editar" data-id="' + id + '" data-doc="' + doc + '" data-nom="' + nom + '" data-ape="' + ape + '" data-fec="' + fec + '" data-cel="' + cel + '" data-cor="' + cor + '">Editar</button> ' +
                '<button class="btn-eliminar" data-id="' + id + '" data-nom="' + nom + ' ' + ape + '">Eliminar</button>' +
            '</td>';
        tbody.appendChild(tr);
    });

    document.querySelectorAll('.btn-editar').forEach(btn => {
        btn.addEventListener('click', () => {
            inputId.value = btn.dataset.id;
            inputDocumento.value = btn.dataset.doc;
            inputNombres.value = btn.dataset.nom;
            inputApellidos.value = btn.dataset.ape;
            inputFecha.value = btn.dataset.fec;
            inputCelular.value = btn.dataset.cel;
            inputCorreo.value = btn.dataset.cor;

            tituloForm.textContent = 'Editar Cliente';
            btnGuardar.textContent = 'Actualizar Cliente';
            btnCancelar.classList.remove('d-none');
            inputDocumento.focus();
        });
    });

    document.querySelectorAll('.btn-eliminar').forEach(btn => {
        btn.addEventListener('click', async () => {
            const confirmar = confirm('¿Estás seguro de eliminar al cliente "' + btn.dataset.nom + '"?');
            if (!confirmar) return;

            try {
                await apiFetch('/api/clientes/' + btn.dataset.id, { method: 'DELETE' });
                mostrarAlerta('Cliente eliminado correctamente.', 'exito');
                cargarClientes();
            } catch (error) {
                mostrarAlerta(error.message, 'error');
            }
        });
    });
}

async function cargarClientes() {
    try {
        const respuesta = await apiFetch('/api/clientes');
        const lista = extraerLista(respuesta);
        renderizarTabla(lista);
    } catch (error) {
        tbody.innerHTML = '<tr><td colspan="6" class="text-center">Error al cargar clientes.</td></tr>';
        mostrarAlerta(error.message, 'error');
    }
}

document.getElementById('btn-buscar').addEventListener('click', async () => {
    const doc = document.getElementById('buscar-documento').value.trim();
    if (!doc) {
        cargarClientes();
        return;
    }

    try {
        const respuesta = await apiFetch('/api/clientes/' + encodeURIComponent(doc));
        if (Array.isArray(respuesta)) {
            renderizarTabla(respuesta);
        } else if (respuesta && typeof respuesta === 'object') {
            const extraido = extraerLista(respuesta);
            renderizarTabla(extraido.length > 0 ? extraido : [respuesta]);
        } else {
            renderizarTabla([]);
        }
    } catch (error) {
        renderizarTabla([]);
        mostrarAlerta(error.message, 'error');
    }
});

document.getElementById('btn-ver-todos').addEventListener('click', () => {
    document.getElementById('buscar-documento').value = '';
    cargarClientes();
});

form.addEventListener('submit', async (e) => {
    e.preventDefault();

    if (!inputDocumento.value.trim() || !inputNombres.value.trim() || !inputApellidos.value.trim()) {
        form.classList.add('was-validated');
        return;
    }

    const id = inputId.value;
    const payload = {
        Documento: inputDocumento.value.trim(),
        Nombres: inputNombres.value.trim(),
        Apellidos: inputApellidos.value.trim()
    };

    if (inputFecha.value) payload.FechaNacimiento = inputFecha.value;
    if (inputCelular.value.trim()) payload.Celular = inputCelular.value.trim();
    if (inputCorreo.value.trim()) payload.Correo = inputCorreo.value.trim();

    try {
        if (id) {
            await apiFetch('/api/clientes/' + id, {
                method: 'PUT',
                body: JSON.stringify(payload)
            });
            mostrarAlerta('Cliente actualizado correctamente.', 'exito');
        } else {
            await apiFetch('/api/clientes', {
                method: 'POST',
                body: JSON.stringify(payload)
            });
            mostrarAlerta('Cliente registrado correctamente.', 'exito');
        }

        limpiarFormulario();
        cargarClientes();
    } catch (error) {
        mostrarAlerta(error.message, 'error');
    }
});

btnCancelar.addEventListener('click', limpiarFormulario);

cargarClientes();
