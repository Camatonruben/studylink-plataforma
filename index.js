import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import { getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword, sendPasswordResetEmail, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";
import { getFirestore, doc, setDoc } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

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
const db = getFirestore(app);

// --- 1. VERIFICAR LOGUEO ---
onAuthStateChanged(auth, (user) => {
    if (user) { window.location.href = "app.html"; }
});

// --- 2. LOGIN ---
const btnLogin = document.getElementById('btnLogin');
if (btnLogin) {
    btnLogin.addEventListener('click', async () => {
        const email = document.getElementById('emailLogin').value;
        const pass = document.getElementById('passwordLogin').value;
        if (!email || !pass) return alert("Llena los campos.");
        try { await signInWithEmailAndPassword(auth, email, pass); }
        catch (error) {
            console.error(error);
            alert("Error: Datos incorrectos o usuario no encontrado.");
        }
    });
}

// --- 3. REGISTRO ---
const btnRegister = document.getElementById('btnRegister');
if (btnRegister) {
    btnRegister.addEventListener('click', async () => {
        const email = document.getElementById('emailRegister').value;
        const pass = document.getElementById('passwordRegister').value;
        if (!email.includes('@')) return alert("Correo inválido");
        if (pass.length < 6) return alert("Mínimo 6 caracteres.");

        try {
            const cred = await createUserWithEmailAndPassword(auth, email, pass);
            await setDoc(doc(db, "usuarios", cred.user.email), { rol: 'free', fechaRegistro: new Date() });
            alert("✅ ¡Cuenta creada!");
        } catch (error) { alert("Error: " + error.message); }
    });
}

// --- 4. RECUPERAR ---
const btnRecovery = document.getElementById('btnEnviarRecovery');
if (btnRecovery) {
    btnRecovery.addEventListener('click', async () => {
        const email = document.getElementById('emailRecovery').value;
        if (!email) return alert("Escribe tu correo.");
        try {
            await sendPasswordResetEmail(auth, email);
            alert("📧 Correo enviado.");
            document.getElementById('recoveryForm').style.display = 'none';
            document.getElementById('loginForm').style.display = 'block';
        } catch (error) { alert(error.message); }
    });
}

// --- 5. NAVEGACIÓN ---
document.getElementById('showRegister').onclick = (e) => { e.preventDefault(); document.getElementById('loginForm').style.display = 'none'; document.getElementById('registerForm').style.display = 'block'; };
document.getElementById('showLogin').onclick = (e) => { e.preventDefault(); document.getElementById('registerForm').style.display = 'none'; document.getElementById('loginForm').style.display = 'block'; };
document.getElementById('forgotPasswordLink').onclick = (e) => { e.preventDefault(); document.getElementById('loginForm').style.display = 'none'; document.getElementById('recoveryForm').style.display = 'block'; };
document.getElementById('cancelRecovery').onclick = (e) => { e.preventDefault(); document.getElementById('recoveryForm').style.display = 'none'; document.getElementById('loginForm').style.display = 'block'; };

// --- 6. FUNCIÓN DEL OJITO (MOSTRAR/OCULTAR) ---
function configurarOjito(idInput, idIcono) {
    const inputPass = document.getElementById(idInput);
    const icono = document.getElementById(idIcono);

    if (inputPass && icono) {
        icono.addEventListener('click', () => {
            const tipo = inputPass.getAttribute('type');

            if (tipo === 'password') {
                // 1. MOSTRAR CONTRASEÑA
                inputPass.setAttribute('type', 'text');

                // Queremos ver el ojo ABIERTO (sin raya)
                icono.classList.remove('fa-eye-slash'); // Quitamos la raya
                icono.classList.add('fa-eye');          // Ponemos el ojo abierto

            } else {
                // 2. OCULTAR CONTRASEÑA
                inputPass.setAttribute('type', 'password');

                // Queremos ver el ojo TACHADO (con raya)
                icono.classList.remove('fa-eye');       // Quitamos el ojo abierto
                icono.classList.add('fa-eye-slash');    // Ponemos la raya
            }
        });
    }
}

configurarOjito('passwordLogin', 'togglePassword');
configurarOjito('passwordRegister', 'eyeRegister');

// --- 7. PERMITIR ENTER PARA ENVIAR (UX MEJORADA) ---

// Para el Login
const passLoginInput = document.getElementById('passwordLogin');
if (passLoginInput) {
    passLoginInput.addEventListener('keypress', function (e) {
        if (e.key === 'Enter') {
            document.getElementById('btnLogin').click();
        }
    });
}

// Para el Registro
const passRegisterInput = document.getElementById('passwordRegister');
if (passRegisterInput) {
    passRegisterInput.addEventListener('keypress', function (e) {
        if (e.key === 'Enter') {
            document.getElementById('btnRegister').click();
        }
    });
} 