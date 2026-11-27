import { apiFetch } from './api.js';

const formLogin = document.getElementById('form-login');
const alertaLogin = document.getElementById('alerta-login');

if (localStorage.getItem('token') && window.location.pathname.endsWith('login.html')) {
    window.location.href = 'panel.html';
}

if (formLogin) {
    formLogin.addEventListener('submit', async (e) => {
        e.preventDefault();
        alertaLogin.classList.add('d-none');

        const usuarioInput = document.getElementById('usuario');
        const passwordInput = document.getElementById('password');

        if (!usuarioInput.value.trim() || !passwordInput.value.trim()) {
            formLogin.classList.add('was-validated');
            return;
        }

        try {
            const respuesta = await apiFetch('/api/sesion', {
                method: 'POST',
                body: JSON.stringify({
                    Usuario: usuarioInput.value.trim(),
                    Clave: passwordInput.value.trim()
                })
            });

            const token = typeof respuesta === 'string'
                ? respuesta
                : (respuesta?.accessToken || respuesta?.token || respuesta?.Token || Object.values(respuesta || {}).find(v => typeof v === 'string' && v.length > 20));

            if (token) {
                localStorage.setItem('token', token);
                localStorage.setItem('usuario', usuarioInput.value.trim());
                window.location.href = 'panel.html';
            } else {
                throw new Error('Respuesta recibida sin token.');
            }
        } catch (error) {
            alertaLogin.textContent = error.message;
            alertaLogin.classList.remove('d-none');
        }
    });
}
