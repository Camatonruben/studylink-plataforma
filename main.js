// main.js - Maneja el Login y Registro

// 1. Importar las funciones de Firebase desde la nube (CDN)
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import { getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";

// 2. Tu Configuración de Firebase (Copia esto de la consola de Firebase)
const firebaseConfig = {
    apiKey: "AIzaSyCT5BcsMC7qnAkgohz4DvBL60Aj577iCaQ",
    authDomain: "studylink-ceb30.firebaseapp.com",
    projectId: "studylink-ceb30",
    storageBucket: "studylink-ceb30.firebasestorage.app",
    messagingSenderId: "853387412458",
    appId: "1:853387412458:web:f94e44a6554c445854e893",
    measurementId: "G-J12W1NTQN7"
};

// 3. Inicializar Firebase
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);

// 4. Referencias al HTML
const loginForm = document.getElementById('loginForm');
const emailInput = document.getElementById('email');
const passInput = document.getElementById('password');
const btnLogin = document.getElementById('btnLogin');
const btnRegister = document.getElementById('btnRegister');
const msgError = document.getElementById('mensajeError');

// 5. Función de Registro
btnRegister.addEventListener('click', async () => {
    try {
        await createUserWithEmailAndPassword(auth, emailInput.value, passInput.value);
        alert("Usuario creado con éxito. Ahora inicia sesión.");
    } catch (error) {
        msgError.style.display = 'block';
        msgError.innerText = "Error al registrar: " + error.message;
    }
});

// 6. Función de Login
loginForm.addEventListener('submit', async (e) => {
    e.preventDefault(); // Evita que la página se recargue
    try {
        await signInWithEmailAndPassword(auth, emailInput.value, passInput.value);
        // Si todo sale bien, nos vamos a la app
        window.location.href = "app.html";
    } catch (error) {
        msgError.style.display = 'block';
        msgError.innerText = "Credenciales incorrectas.";
    }
});