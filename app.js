// app.js - Con función de BORRAR

// 1. Importar librerías (AGREGAMOS 'deleteDoc' y 'doc')
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import { getFirestore, collection, addDoc, getDocs, orderBy, query, deleteDoc, doc } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";
import { getAuth, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";

// 2. CONFIGURACIÓN (TUS CLAVES)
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

// 3. Cloudinary
const CLOUDINARY_URL = "https://api.cloudinary.com/v1_1/dezopal4d/auto/upload";
const CLOUDINARY_PRESET = "proyecto_ug";

// 4. Seguridad
onAuthStateChanged(auth, (user) => {
    if (!user) {
        window.location.href = "index.html";
    } else {
        cargarAportes('Todos'); 
    }
});

// 5. SUBIR APORTE (Igual que antes)
const uploadForm = document.getElementById('uploadForm');
if (uploadForm) {
    uploadForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const btn = uploadForm.querySelector('button');
        const status = document.getElementById('uploadStatus');
        const fileInput = document.getElementById('fileInput');
        const tituloInput = document.getElementById('tituloApunte');
        const descInput = document.getElementById('descripcionApunte');
        const categoriaInput = document.getElementById('categoriaApunte');
        
        const file = fileInput.files[0];

        if (!file) { alert("Selecciona un archivo"); return; }
        if (!categoriaInput.value) { alert("Selecciona una categoría"); return; }

        btn.disabled = true;
        status.innerText = "Subiendo archivo...";

        const formData = new FormData();
        formData.append('file', file);
        formData.append('upload_preset', CLOUDINARY_PRESET);

        try {
            const respuesta = await fetch(CLOUDINARY_URL, { method: 'POST', body: formData });
            const data = await respuesta.json();
            const archivoUrl = data.secure_url;

            status.innerText = "Guardando datos...";
            const tipoArchivo = file.type.startsWith('image/') ? 'imagen' : 'documento';

            await addDoc(collection(db, "aportes"), {
                titulo: tituloInput.value,
                categoria: categoriaInput.value,
                descripcion: descInput.value,
                archivo: archivoUrl,
                tipo: tipoArchivo,
                fecha: new Date(),
                usuario: auth.currentUser.email
            });

            alert("¡Publicado!");
            uploadForm.reset();
            cargarAportes('Todos'); 

        } catch (error) {
            console.error(error);
            alert("Error: " + error.message);
        } finally {
            btn.disabled = false;
            status.innerText = "";
        }
    });
}

// 6. CARGAR APORTES (¡CON BOTÓN DE BORRAR!)
async function cargarAportes(filtroCategoria) {
    const container = document.getElementById('postsContainer');
    container.innerHTML = "<p>Cargando...</p>";

    try {
        const q = query(collection(db, "aportes"), orderBy("fecha", "desc"));
        const querySnapshot = await getDocs(q);

        container.innerHTML = ""; 

        querySnapshot.forEach((docSnapshot) => {
            const data = docSnapshot.data();
            const idDoc = docSnapshot.id; // ID del documento para poder borrarlo

            if (filtroCategoria !== 'Todos' && data.categoria !== filtroCategoria) { return; }

            // VISUALIZACIÓN (Imagen o PDF)
            let contenidoVisual = '';
            let textoBoton = '';
            if (data.tipo === 'imagen') {
                contenidoVisual = `<img src="${data.archivo}" class="card-image-preview" alt="Vista previa">`;
                textoBoton = '🔍 Ver Imagen';
            } else {
                contenidoVisual = `<div style="text-align:center; padding:20px;"><i class="fas fa-file-pdf" style="font-size:3rem; color:#dc3545;"></i></div>`;
                textoBoton = '⬇️ Descargar';
            }

            const fechaLegible = data.fecha && data.fecha.seconds ? new Date(data.fecha.seconds * 1000).toLocaleDateString() : 'Reciente';
            
            // VERIFICAR DUEÑO: ¿Es mi post?
            const esMio = auth.currentUser && auth.currentUser.email === data.usuario;
            // Si es mío, muestro el botón de borrar. Si no, string vacío.
            const botonBorrar = esMio 
                ? `<button class="btn-delete" onclick="eliminarPost('${idDoc}')" title="Borrar Aporte"><i class="fas fa-trash-alt"></i></button>` 
                : '';

            const html = `
                <div class="card">
                    <div style="display:flex; justify-content:space-between; align-items:center;">
                        <div>
                            <span class="badge ${data.categoria}">${data.categoria || 'General'}</span>
                        </div>
                        <div style="display:flex; align-items:center;">
                            <small style="color:#999">${fechaLegible}</small>
                            ${botonBorrar} </div>
                    </div>
                    
                    <h3>${data.titulo}</h3>
                    <p>${data.descripcion}</p>
                    ${contenidoVisual}
                    
                    <div style="margin-top:auto; padding-top:15px;">
                        <small style="display:block; margin-bottom:5px; color:#666;">Por: ${data.usuario}</small>
                        <a href="${data.archivo}" target="_blank" style="display:block; text-align:center; background:#f0f7ff; color:#007bff; padding:8px; border-radius:5px; text-decoration:none; font-weight:600;">
                            ${textoBoton}
                        </a>
                    </div>
                </div>
            `;
            container.innerHTML += html;
        });

        if (container.innerHTML === "") container.innerHTML = "<p>No hay nada por aquí.</p>";

    } catch (error) {
        console.error(error);
    }
}

// 7. FUNCIÓN PARA ELIMINAR (NUEVA)
window.eliminarPost = async function(id) {
    const confirmacion = confirm("¿Estás seguro de que quieres borrar este aporte?");
    if (confirmacion) {
        try {
            await deleteDoc(doc(db, "aportes", id)); // Borra de Firebase
            alert("Aporte eliminado correctamente.");
            cargarAportes('Todos'); // Recarga la lista
        } catch (error) {
            console.error("Error eliminando:", error);
            alert("No se pudo eliminar.");
        }
    }
}

// 8. Filtros
window.filtrar = function(categoria) {
    document.querySelectorAll('.filter-btn').forEach(btn => btn.classList.remove('active'));
    event.target.classList.add('active');
    cargarAportes(categoria);
}

// 9. Logout
const btnLogout = document.getElementById('btnLogout');
if (btnLogout) {
    btnLogout.addEventListener('click', () => {
        signOut(auth).then(() => window.location.href = "index.html");
    });
}