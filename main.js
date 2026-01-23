import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import {
    getAuth,
    createUserWithEmailAndPassword,
    signInWithEmailAndPassword,
    onAuthStateChanged,
    sendEmailVerification,
    sendPasswordResetEmail
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";
// --- NUEVO: IMPORTAR FIRESTORE PARA GUARDAR ROL ---
import {
    getFirestore,
    doc,
    setDoc
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

// CONFIGURACIÓN FIREBASE
const firebaseConfig = {
    apiKey: "AIzaSyCT5BcsMC7qnAkgohz4DvBL60Aj577iCaQ",
    authDomain: "studylink-ceb30.firebaseapp.com",
    projectId: "studylink-ceb30",
    storageBucket: "studylink-ceb30.firebasestorage.app",
    messagingSenderId: "853387412458",
    appId: "1:853387412458:web:f94e44a6554c445854e893",
    measurementId: "G-J12W1NTQN7"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app); // <--- NUEVO: INICIALIZAR DB

// --- 1. SISTEMA DE NAVEGACIÓN (SWITCH) ---
const boxLogin = document.getElementById('loginBox');
const boxRegister = document.getElementById('registerBox');
const boxForgot = document.getElementById('forgotBox');

const btnIrARegistro = document.getElementById('btnIrARegistro');
const btnVolverLogin = document.getElementById('btnVolverLogin');
const linkOlvidaste = document.getElementById('linkOlvidaste');
const btnVolverDeForgot = document.getElementById('btnVolverDeForgot');

function mostrar(caja) {
    boxLogin.style.display = 'none';
    boxRegister.style.display = 'none';
    boxForgot.style.display = 'none';
    caja.style.display = 'block';
}

btnIrARegistro.addEventListener('click', () => mostrar(boxRegister));
btnVolverLogin.addEventListener('click', () => mostrar(boxLogin));
linkOlvidaste.addEventListener('click', (e) => { e.preventDefault(); mostrar(boxForgot); });
btnVolverDeForgot.addEventListener('click', () => mostrar(boxLogin));

// --- 2. VERIFICAR SESIÓN ---
onAuthStateChanged(auth, (user) => {
    if (user && user.emailVerified) {
        window.location.href = "app.html";
    }
});

// --- 3. LOGIN ---
const formLogin = document.getElementById('formLogin');
const msgLogin = document.getElementById('msgLogin');

formLogin.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = document.getElementById('emailLogin').value;
    const pass = document.getElementById('passLogin').value;
    const btn = document.getElementById('btnLogin');

    msgLogin.style.color = "#dc3545";
    msgLogin.innerText = "";
    btn.disabled = true;
    btn.innerText = "Entrando...";

    try {
        const userCredential = await signInWithEmailAndPassword(auth, email, pass);
        const user = userCredential.user;

        if (user.emailVerified) {
            window.location.href = "app.html";
        } else {
            await sendEmailVerification(user);
            msgLogin.style.color = "#ffa000";
            msgLogin.innerText = "⚠️ Cuenta no verificada. Te reenviamos el correo de activación.";
            await auth.signOut();
        }
    } catch (error) {
        if (error.code === 'auth/invalid-credential') msgLogin.innerText = "Correo o contraseña incorrectos.";
        else msgLogin.innerText = "Error: " + error.message;
    } finally {
        btn.disabled = false;
        btn.innerText = "Entrar ahora";
    }
});

// --- 4. REGISTRO (CON ROL GRATIS) ---
const formRegister = document.getElementById('formRegister');
const msgRegister = document.getElementById('msgRegister');

formRegister.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = document.getElementById('emailRegister').value;
    const pass = document.getElementById('passRegister').value;
    const btnReg = document.getElementById('btnRegister');

    msgRegister.style.color = "#dc3545";
    msgRegister.innerText = "";

    if (!email.endsWith('@ug.edu.ec')) {
        msgRegister.innerText = "🚫 Solo se permiten correos @ug.edu.ec";
        return;
    }

    try {
        btnReg.disabled = true;
        btnReg.innerText = "Creando...";

        // 1. Crear usuario Auth
        const userCredential = await createUserWithEmailAndPassword(auth, email, pass);
        const user = userCredential.user;
        await sendEmailVerification(user);

        // 2. NUEVO: GUARDAR ROL 'FREE' EN BASE DE DATOS
        await setDoc(doc(db, "usuarios", email), {
            rol: 'free',
            fechaRegistro: new Date()
        });

        alert(`✅ Cuenta creada.\nHemos enviado un enlace a ${email}.`);
        formRegister.reset();
        mostrar(boxLogin);
        msgLogin.style.color = "green";
        msgLogin.innerText = "Cuenta creada. Revisa tu correo.";

    } catch (error) {
        console.error(error);
        if (error.code === 'auth/email-already-in-use') msgRegister.innerText = "Este correo ya está registrado.";
        else if (error.code === 'auth/weak-password') msgRegister.innerText = "La contraseña es muy corta.";
        else msgRegister.innerText = "Error: " + error.message;
    } finally {
        btnReg.disabled = false;
        btnReg.innerText = "Registrarse";
    }
});

// --- 5. RECUPERAR CONTRASEÑA ---
const formForgot = document.getElementById('formForgot');
const msgForgot = document.getElementById('msgForgot');

formForgot.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = document.getElementById('emailForgot').value;
    const btnForgot = document.getElementById('btnEnviarRecovery');

    msgForgot.style.color = "#dc3545";
    msgForgot.innerText = "";
    btnForgot.disabled = true;
    btnForgot.innerText = "Enviando...";

    try {
        await sendPasswordResetEmail(auth, email);
        msgForgot.style.color = "green";
        msgForgot.innerText = "✅ ¡Listo! Revisa tu correo para cambiar la clave.";
        formForgot.reset();
    } catch (error) {
        if (error.code === 'auth/user-not-found') msgForgot.innerText = "Este correo no está registrado.";
        else if (error.code === 'auth/invalid-email') msgForgot.innerText = "Correo inválido.";
        else msgForgot.innerText = "Error: " + error.message;
    } finally {
        btnForgot.disabled = false;
        btnForgot.innerText = "Enviar enlace";
    }
});