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

const form = document.getElementById('form-reserva');
const inputId = document.getElementById('reserva-id');
const checkClienteNuevo = document.getElementById('es-cliente-nuevo');
const bloqueTipoCliente = document.getElementById('bloque-tipo-cliente');
const secExistente = document.getElementById('seccion-cliente-existente');
const secNuevo = document.getElementById('seccion-cliente-nuevo');
const selectCliente = document.getElementById('cliente-select');
const selectServicio = document.getElementById('servicio-select');
const selectProfesional = document.getElementById('profesional-select');
const inputFecha = document.getElementById('fecha-reserva');
const inputHora = document.getElementById('hora-reserva');
const tituloForm = document.getElementById('titulo-formulario');
const btnGuardar = document.getElementById('btn-guardar');
const btnCancelar = document.getElementById('btn-cancelar-edicion');
const tbody = document.getElementById('tabla-reservas');
const alerta = document.getElementById('alerta-mensaje');

let mapaClientes = {};
let mapaServicios = {};
let mapaProfesionales = {};

function mostrarAlerta(mensaje, tipo) {
    alerta.textContent = mensaje;
    alerta.className = 'alerta ' + (tipo === 'exito' ? 'alerta-exito' : 'alerta-error');
    alerta.classList.remove('d-none');
    setTimeout(() => {
        alerta.classList.add('d-none');
    }, 5000);
}

checkClienteNuevo.addEventListener('change', () => {
    if (checkClienteNuevo.checked) {
        secExistente.classList.add('d-none');
        secNuevo.classList.remove('d-none');
    } else {
        secExistente.classList.remove('d-none');
        secNuevo.classList.add('d-none');
    }
});

function limpiarFormulario() {
    form.reset();
    form.classList.remove('was-validated');
    inputId.value = '';
    bloqueTipoCliente.classList.remove('d-none');
    secExistente.classList.remove('d-none');
    secNuevo.classList.add('d-none');
    selectCliente.disabled = false;
    tituloForm.textContent = 'Nueva Reserva';
    btnGuardar.textContent = 'Confirmar Reserva';
    btnCancelar.classList.add('d-none');
}

async function cargarCatalogos() {
    try {
        const [respClientes, respServicios, respProfesionales] = await Promise.all([
            apiFetch('/api/clientes'),
            apiFetch('/api/servicios'),
            apiFetch('/api/profesionales')
        ]);

        const clientes = extraerLista(respClientes);
        selectCliente.innerHTML = '<option value="">Selecciona un cliente...</option>';
        mapaClientes = {};
        clientes.forEach(c => {
            const id = c.id || c.Id || c.clienteId || c.ClienteId;
            const nombreCompleto = (c.nombres || c.Nombres || '') + ' ' + (c.apellidos || c.Apellidos || '');
            const doc = c.documento || c.Documento || '';
            const etiqueta = nombreCompleto.trim() + (doc ? ' (' + doc + ')' : '');
            mapaClientes[id] = nombreCompleto.trim();

            const opt = document.createElement('option');
            opt.value = id;
            opt.textContent = etiqueta;
            selectCliente.appendChild(opt);
        });

        const servicios = extraerLista(respServicios);
        selectServicio.innerHTML = '<option value="">Selecciona un servicio...</option>';
        mapaServicios = {};
        servicios.forEach(s => {
            const id = s.id || s.Id || s.servicioId || s.ServicioId;
            const nom = s.nombre || s.Nombre || '';
            const dur = s.duracion || s.Duracion || '';
            mapaServicios[id] = nom;

            const opt = document.createElement('option');
            opt.value = id;
            opt.textContent = nom + (dur ? ' (' + dur + ' min)' : '');
            selectServicio.appendChild(opt);
        });

        const profesionales = extraerLista(respProfesionales);
        selectProfesional.innerHTML = '<option value="">Selecciona un profesional...</option>';
        mapaProfesionales = {};
        profesionales.forEach(p => {
            const id = p.id || p.Id || p.profesionalId || p.ProfesionalId;
            const nom = (p.nombres || p.Nombres || '') + ' ' + (p.apellidos || p.Apellidos || '');
            mapaProfesionales[id] = nom.trim();

            const estado = p.estado !== undefined ? p.estado : p.Estado;
            if (estado === false) return;

            const opt = document.createElement('option');
            opt.value = id;
            opt.textContent = nom.trim();
            selectProfesional.appendChild(opt);
        });
    } catch (error) {
        mostrarAlerta(error.message, 'error');
    }
}

function aplicarPreseleccionDisponibilidad() {
    const raw = localStorage.getItem('reserva_preseleccion');
    if (!raw) return;

    try {
        const datos = JSON.parse(raw);
        if (datos.fecha) inputFecha.value = datos.fecha;
        if (datos.hora) {
            const limpia = datos.hora.trim().substring(0, 5);
            if (limpia.includes(':')) inputHora.value = limpia;
        }
        if (datos.servicioId) selectServicio.value = datos.servicioId;
        if (datos.profesionalId) selectProfesional.value = datos.profesionalId;
        mostrarAlerta('Horario preseleccionado desde Disponibilidad. Elige el cliente y confirma.', 'exito');
    } catch (e) {
    } finally {
        localStorage.removeItem('reserva_preseleccion');
    }
}

async function cargarReservas(url = '/api/reservas') {
    try {
        const respuesta = await apiFetch(url);
        const lista = extraerLista(respuesta);
        tbody.innerHTML = '';

        if (lista.length === 0) {
            tbody.innerHTML = '<tr><td colspan="6" class="text-center">No hay reservas registradas.</td></tr>';
            return;
        }

        lista.forEach(item => {
            const id = item.id || item.Id || item.reservaId || item.ReservaId;
            const fechaRaw = item.fecha || item.Fecha || item.fechaHora || item.FechaHora || '';
            const fechaTexto = fechaRaw ? fechaRaw.replace('T', ' ').substring(0, 16) : '';
            const fechaSolo = fechaRaw ? fechaRaw.substring(0, 10) : '';
            const horaSolo = fechaRaw && fechaRaw.length >= 16 ? fechaRaw.substring(11, 16) : '';

            const cliId = item.clienteId || item.ClienteId || item.cliente || item.Cliente;
            const cliNom = item.clienteNombre || item.ClienteNombre || mapaClientes[cliId] || 'Cliente registrado';

            const servId = item.servicioId || item.ServicioId || item.servicio || item.Servicio;
            const servNom = item.servicioNombre || item.ServicioNombre || mapaServicios[servId] || 'Servicio';

            const profId = item.profesionalId || item.ProfesionalId || item.profesional || item.Profesional;
            const profNom = item.profesionalNombre || item.ProfesionalNombre || mapaProfesionales[profId] || 'Profesional';

            const estado = item.estado || item.Estado || 'Confirmada';

            const tr = document.createElement('tr');
            tr.innerHTML =
                '<td>' + fechaTexto + '</td>' +
                '<td>' + cliNom + '</td>' +
                '<td>' + servNom + '</td>' +
                '<td>' + profNom + '</td>' +
                '<td><span style="background:#dbeafe;color:#1e40af;padding:4px 8px;border-radius:4px;font-size:12px;font-weight:600;">' + estado + '</span></td>' +
                '<td>' +
                    '<button class="btn-editar btn-edit-res" data-id="' + id + '" data-fecha="' + fechaSolo + '" data-hora="' + horaSolo + '" data-serv="' + servId + '" data-prof="' + profId + '" data-cli="' + cliId + '">Editar</button> ' +
                    '<button class="btn-eliminar btn-cancel-res" data-id="' + id + '" data-cli="' + cliNom + '">Cancelar</button>' +
                '</td>';
            tbody.appendChild(tr);
        });

        document.querySelectorAll('.btn-edit-res').forEach(btn => {
            btn.addEventListener('click', () => {
                inputId.value = btn.dataset.id;
                inputFecha.value = btn.dataset.fecha;
                inputHora.value = btn.dataset.hora;
                if (btn.dataset.serv && btn.dataset.serv !== 'undefined') selectServicio.value = btn.dataset.serv;
                if (btn.dataset.prof && btn.dataset.prof !== 'undefined') selectProfesional.value = btn.dataset.prof;
                if (btn.dataset.cli && btn.dataset.cli !== 'undefined') selectCliente.value = btn.dataset.cli;

                bloqueTipoCliente.classList.add('d-none');
                secNuevo.classList.add('d-none');
                secExistente.classList.remove('d-none');
                selectCliente.disabled = true;

                tituloForm.textContent = 'Modificar Reserva';
                btnGuardar.textContent = 'Actualizar Reserva';
                btnCancelar.classList.remove('d-none');
                inputFecha.focus();
            });
        });

        document.querySelectorAll('.btn-cancel-res').forEach(btn => {
            btn.addEventListener('click', async () => {
                const motivo = prompt('Ingresa el motivo de cancelación para la cita de "' + btn.dataset.cli + '":');
                if (motivo === null) return;
                if (!motivo.trim()) {
                    alert('Debes escribir un motivo para cancelar la reserva.');
                    return;
                }

                try {
                    await apiFetch('/api/reservas/' + btn.dataset.id, {
                        method: 'DELETE',
                        body: JSON.stringify({ Motivo: motivo.trim() })
                    });
                    mostrarAlerta('Reserva cancelada correctamente.', 'exito');
                    cargarReservas();
                } catch (error) {
                    mostrarAlerta(error.message, 'error');
                }
            });
        });
    } catch (error) {
        tbody.innerHTML = '<tr><td colspan="6" class="text-center">Error al cargar reservas.</td></tr>';
        mostrarAlerta(error.message, 'error');
    }
}

document.getElementById('btn-filtrar').addEventListener('click', () => {
    const inicio = document.getElementById('filtro-inicio').value;
    const fin = document.getElementById('filtro-fin').value;
    if (!inicio || !fin) {
        mostrarAlerta('Selecciona fecha inicial y fecha final para filtrar.', 'error');
        return;
    }
    cargarReservas('/api/reservas?FechaInicio=' + inicio + '&FechaFin=' + fin);
});

document.getElementById('btn-todas').addEventListener('click', () => {
    document.getElementById('filtro-inicio').value = '';
    document.getElementById('filtro-fin').value = '';
    cargarReservas();
});

form.addEventListener('submit', async (e) => {
    e.preventDefault();

    if (!selectServicio.value || !selectProfesional.value || !inputFecha.value || !inputHora.value) {
        form.classList.add('was-validated');
        return;
    }

    const fechaIso = inputFecha.value + 'T' + inputHora.value + ':00';
    const id = inputId.value;

    try {
        if (id) {
            await apiFetch('/api/reservas/' + id, {
                method: 'PUT',
                body: JSON.stringify({
                    Fecha: fechaIso,
                    Servicio: parseInt(selectServicio.value, 10),
                    Profesional: parseInt(selectProfesional.value, 10)
                })
            });
            mostrarAlerta('Reserva actualizada correctamente.', 'exito');
        } else {
            const payload = {
                Fecha: fechaIso,
                Servicio: parseInt(selectServicio.value, 10),
                Profesional: parseInt(selectProfesional.value, 10)
            };

            if (checkClienteNuevo.checked) {
                const doc = document.getElementById('nuevo-documento').value.trim();
                const nom = document.getElementById('nuevo-nombres').value.trim();
                const ape = document.getElementById('nuevo-apellidos').value.trim();
                if (!doc || !nom || !ape) {
                    mostrarAlerta('Completa documento, nombres y apellidos del nuevo cliente.', 'error');
                    return;
                }
                payload.Documento = doc;
                payload.Nombres = nom;
                payload.Apellidos = ape;
                const cel = document.getElementById('nuevo-celular').value.trim();
                const cor = document.getElementById('nuevo-correo').value.trim();
                if (cel) payload.Celular = cel;
                if (cor) payload.Correo = cor;
            } else {
                if (!selectCliente.value) {
                    mostrarAlerta('Selecciona un cliente de la lista.', 'error');
                    return;
                }
                payload.Cliente = parseInt(selectCliente.value, 10);
            }

            await apiFetch('/api/reservas', {
                method: 'POST',
                body: JSON.stringify(payload)
            });
            mostrarAlerta('Reserva creada correctamente.', 'exito');
        }

        limpiarFormulario();
        await cargarCatalogos();
        await cargarReservas();
    } catch (error) {
        mostrarAlerta(error.message, 'error');
    }
});

btnCancelar.addEventListener('click', limpiarFormulario);

async function iniciar() {
    await cargarCatalogos();
    aplicarPreseleccionDisponibilidad();
    await cargarReservas();
}

iniciar();
