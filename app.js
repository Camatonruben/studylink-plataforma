import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import { getFirestore, collection, addDoc, getDocs, orderBy, query, deleteDoc, doc } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";
import { getAuth, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";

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
const db = getFirestore(app);
const auth = getAuth(app);
const CLOUDINARY_URL = "https://api.cloudinary.com/v1_1/dezopal4d/auto/upload";
const CLOUDINARY_PRESET = "proyecto_ug";

onAuthStateChanged(auth, (user) => {
    if (!user) window.location.href = "index.html";
    else cargarAportes('Todos');
});

const uploadForm = document.getElementById('uploadForm');
if (uploadForm) {
    uploadForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const btn = uploadForm.querySelector('button');
        const status = document.getElementById('uploadStatus');
        const fileInput = document.getElementById('fileInput');
        const precioInput = document.getElementById('precioApunte');

        if (!fileInput.files[0]) { alert("Falta el archivo/foto"); return; }

        btn.disabled = true;
        status.innerText = "Subiendo...";

        const formData = new FormData();
        formData.append('file', fileInput.files[0]);
        formData.append('upload_preset', CLOUDINARY_PRESET);

        try {
            const res = await fetch(CLOUDINARY_URL, { method: 'POST', body: formData });
            const data = await res.json();

            await addDoc(collection(db, "aportes"), {
                titulo: document.getElementById('tituloApunte').value,
                categoria: document.getElementById('categoriaApunte').value,
                descripcion: document.getElementById('descripcionApunte').value,
                precio: precioInput.value ? parseFloat(precioInput.value) : 0,
                telefono: document.getElementById('telefonoContacto').value || '',
                archivo: data.secure_url,
                tipo: fileInput.files[0].type.startsWith('image/') ? 'imagen' : 'documento',
                fecha: new Date(),
                usuario: auth.currentUser.email
            });

            alert("¡Publicado!");
            uploadForm.reset();
            cargarAportes('Todos');
        } catch (error) {
            console.error(error);
            alert("Error al subir");
        } finally {
            btn.disabled = false;
            status.innerText = "";
        }
    });
}

async function cargarAportes(filtro) {
    const container = document.getElementById('postsContainer');
    container.innerHTML = "<p>Cargando...</p>";

    const q = query(collection(db, "aportes"), orderBy("fecha", "desc"));
    const snapshot = await getDocs(q);
    container.innerHTML = "";

    snapshot.forEach((docSnap) => {
        const data = docSnap.data();
        if (filtro !== 'Todos' && data.categoria !== filtro) return;

        let visual = data.tipo === 'imagen'
            ? `<img src="${data.archivo}" class="card-image-preview">`
            : `<div style="text-align:center; padding:20px;"><i class="fas fa-file-pdf" style="font-size:3rem; color:#dc3545;"></i></div>`;

        let accion = '';
        let etiqueta = '';

        if (data.precio > 0) {
            etiqueta = `<span class="badge-price">$${data.precio}</span>`;
            let num = (data.telefono || '').replace(/\D/g, '').replace(/^0+/, '');
            accion = `<a href="https://wa.me/593${num}?text=Hola, vi tu anuncio en StudyLink" target="_blank" style="background:#25D366; color:white;"><i class="fab fa-whatsapp"></i> Comprar</a>`;
        } else {
            etiqueta = `<span class="badge-free">GRATIS</span>`;
            accion = `<a href="${data.archivo}" target="_blank" style="background:#f0f7ff; color:#007bff;">Descargar / Ver</a>`;
        }

        const esMio = auth.currentUser && auth.currentUser.email === data.usuario;
        const btnBorrar = esMio ? `<button class="btn-delete" onclick="eliminarPost('${docSnap.id}')"><i class="fas fa-trash-alt"></i></button>` : '';

        container.innerHTML += `
            <div class="card">
                <div style="display:flex; justify-content:space-between;">
                    <div><span class="badge ${data.categoria}">${data.categoria}</span> ${etiqueta}</div>
                    <div>${btnBorrar}</div>
                </div>
                <h3>${data.titulo}</h3>
                <p>${data.descripcion}</p>
                ${visual}
                <div class="card-actions" style="margin-top:10px;">${accion}</div>
                <small style="display:block; margin-top:10px; color:#999;">Usuario: ${data.usuario}</small>
            </div>
        `;
    });
    if (container.innerHTML === "") container.innerHTML = "<p>No hay nada por aquí.</p>";
}

window.eliminarPost = async (id) => {
    if (confirm("¿Borrar esto?")) {
        await deleteDoc(doc(db, "aportes", id));
        cargarAportes('Todos');
    }
}

window.filtrar = (cat) => {
    document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
    event.target.classList.add('active');
    cargarAportes(cat);
}

document.getElementById('btnLogout').addEventListener('click', () => {
    signOut(auth).then(() => window.location.href = "index.html");
});