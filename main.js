// main.js - Login y Registro con SEGURIDAD (Verificación de Correo)

import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import {
    getAuth,
    createUserWithEmailAndPassword,
    signInWithEmailAndPassword,
    onAuthStateChanged,
    sendEmailVerification
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";

// --- CONFIGURACIÓN FIREBASE ---
const firebaseConfig = {
    apiKey: "AIzaSyCT5BcsMC7qnAkgohz4DvBL60Aj577iCaQ",
    authDomain: "studylink-ceb30.firebaseapp.com",
    projectId: "studylink-ceb30",
    storageBucket: "studylink-ceb30.firebasestorage.app",
    messagingSenderId: "853387412458",
    appId: "1:853387412458:web:f94e44a6554c445854e893",
    measurementId: "G-J12W1NTQN7"
};

// Inicializar
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);

// Referencias al DOM
const loginForm = document.getElementById('loginForm');
const btnLogin = document.getElementById('btnLogin');
const btnRegister = document.getElementById('btnRegister');
const msg = document.getElementById('mensajeError');

// Verificar si ya hay sesión activa
onAuthStateChanged(auth, (user) => {
    if (user && user.emailVerified) {
        window.location.href = "app.html";
    }
});

// --- LÓGICA DE INICIO DE SESIÓN (ACTUALIZADA) ---
btnLogin.addEventListener('click', async (e) => {
    e.preventDefault();
    const email = document.getElementById('email').value;
    const password = document.getElementById('password').value;

    msg.style.color = "#dc3545";
    msg.innerText = "";

    if (!email || !password) {
        msg.innerText = "Por favor ingresa correo y contraseña.";
        return;
    }

    try {
        const userCredential = await signInWithEmailAndPassword(auth, email, password);
        const user = userCredential.user;

        // VERIFICACIÓN DE SEGURIDAD MEJORADA
        if (user.emailVerified) {
            window.location.href = "app.html";
        } else {
            // ¡AQUÍ ESTÁ EL TRUCO! 
            // Si no está verificado, le reenviamos el correo ahora mismo.
            await sendEmailVerification(user);

            msg.style.color = "#ffa000"; // Naranja advertencia
            msg.innerText = "⚠️ Cuenta sin verificar. Acabamos de reenviarte el enlace a tu correo. ¡Revísalo (y el Spam)!";
            await auth.signOut();
        }

    } catch (error) {
        console.error(error);
        if (error.code === 'auth/invalid-credential') {
            msg.innerText = "Correo o contraseña incorrectos.";
        } else {
            msg.innerText = "Error: " + error.message;
        }
    }
});

// --- LÓGICA DE REGISTRO (CON VALIDACIÓN) ---
btnRegister.addEventListener('click', async () => {
    const email = document.getElementById('email').value;
    const password = document.getElementById('password').value;

    msg.style.color = "#dc3545";
    msg.innerText = "";

    // 1. Validar campos vacíos
    if (!email || !password) {
        msg.innerText = "Escribe un correo y contraseña para registrarte.";
        return;
    }

    // 2. BLINDAJE: Solo correos institucionales
    if (!email.endsWith('@ug.edu.ec')) {
        msg.innerText = "🚫 Acceso restringido: Solo se permiten correos @ug.edu.ec";
        return;
    }

    try {
        btnLogin.innerText = "Creando cuenta...";
        btnLogin.disabled = true;

        // 3. Crear usuario
        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        const user = userCredential.user;

        // 4. ENVIAR CORREO DE VERIFICACIÓN
        await sendEmailVerification(user);

        alert(`✅ ¡Cuenta creada con éxito!\n\nHemos enviado un enlace de confirmación a ${email}.\nRevisa tu bandeja de entrada (o Spam) para activar tu cuenta.`);

        // Limpiar formulario
        loginForm.reset();
        msg.style.color = "green";
        msg.innerText = "Cuenta creada. Verifica tu correo para entrar.";

    } catch (error) {
        console.error(error);
        if (error.code === 'auth/email-already-in-use') {
            msg.innerText = "Este correo ya está registrado.";
        } else if (error.code === 'auth/weak-password') {
            msg.innerText = "La contraseña debe tener al menos 6 caracteres.";
        } else {
            msg.innerText = "Error: " + error.message;
        }
    } finally {
        btnLogin.innerText = "Entrar ahora";
        btnLogin.disabled = false;
    }
});