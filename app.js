// app.js - Lógica Completa (Upload, Galería, Filtros, Borrar y WhatsApp)

import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import { getFirestore, collection, addDoc, getDocs, orderBy, query, deleteDoc, doc } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";
import { getAuth, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";

// --- TUS CLAVES DE FIREBASE ---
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

// --- CLOUDINARY ---
const CLOUDINARY_URL = "https://api.cloudinary.com/v1_1/dezopal4d/auto/upload";
const CLOUDINARY_PRESET = "proyecto_ug";

// Verificar sesión
onAuthStateChanged(auth, (user) => {
    if (!user) {
        window.location.href = "index.html";
    } else {
        cargarAportes('Todos');
    }
});

// --- LOGICA DE PUBLICAR (CON PRECIO Y WHATSAPP) ---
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
        // NUEVOS CAMPOS
        const precioInput = document.getElementById('precioApunte');
        const telefonoInput = document.getElementById('telefonoContacto');

        const file = fileInput.files[0];

        if (!file) { alert("Selecciona un archivo/foto"); return; }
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

            status.innerText = "Publicando...";
            const tipoArchivo = file.type.startsWith('image/') ? 'imagen' : 'documento';

            // Guardar en Firebase con Precio y Telefono
            await addDoc(collection(db, "aportes"), {
                titulo: tituloInput.value,
                categoria: categoriaInput.value,
                descripcion: descInput.value,
                // Si el precio está vacío, guardamos 0
                precio: precioInput.value ? parseFloat(precioInput.value) : 0,
                telefono: telefonoInput.value || '',
                archivo: archivoUrl,
                tipo: tipoArchivo,
                fecha: new Date(),
                usuario: auth.currentUser.email
            });

            alert("¡Publicado correctamente!");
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

// --- CARGAR APORTES (Detecta si es Venta o Regalo) ---
async function cargarAportes(filtroCategoria) {
    const container = document.getElementById('postsContainer');
    container.innerHTML = "<p>Cargando catálogo...</p>";

    try {
        const q = query(collection(db, "aportes"), orderBy("fecha", "desc"));
        const querySnapshot = await getDocs(q);

        container.innerHTML = "";

        querySnapshot.forEach((docSnapshot) => {
            const data = docSnapshot.data();
            const idDoc = docSnapshot.id;

            if (filtroCategoria !== 'Todos' && data.categoria !== filtroCategoria) { return; }

            // 1. Visualización (Imagen o PDF)
            let contenidoVisual = '';
            if (data.tipo === 'imagen') {
                contenidoVisual = `<img src="${data.archivo}" class="card-image-preview" alt="Producto">`;
            } else {
                contenidoVisual = `<div style="text-align:center; padding:20px;"><i class="fas fa-file-pdf" style="font-size:3rem; color:#dc3545;"></i></div>`;
            }

            // 2. Lógica de PRECIO y BOTÓN
            let etiquetaPrecio = '';
            let botonAccion = '';

            // Si tiene precio mayor a 0, es VENTA -> Botón WhatsApp
            if (data.precio && data.precio > 0) {
                etiquetaPrecio = `<span class="badge-price">$${data.precio}</span>`;

                // Limpiar número de teléfono (quitar espacios o guiones si hubiera)
                let num = data.telefono ? data.telefono.replace(/\D/g, '') : '';
                // Si empieza con 0 (ej 099...), lo quitamos para que quede 59399...
                if (num.startsWith('0')) num = num.substring(1);

                let linkWsp = `https://wa.me/593${num}?text=Hola, me interesa tu producto "${data.titulo}" que vi en StudyLink.`;

                botonAccion = `
                    <a href="${linkWsp}" target="_blank" style="background-color:#25D366; color:white;">
                        <i class="fab fa-whatsapp"></i> Comprar por WhatsApp
                    </a>`;
            } else {
                // Si es GRATIS -> Botón Descargar
                etiquetaPrecio = `<span class="badge-free">GRATIS</span>`;
                botonAccion = `
                    <a href="${data.archivo}" target="_blank" style="background-color:#f0f7ff; color:#007bff;">
                        ${data.tipo === 'imagen' ? '🔍 Ver Imagen' : '⬇️ Descargar'}
                    </a>`;
            }

            // 3. Botón Borrar (Solo dueño)
            const esMio = auth.currentUser && auth.currentUser.email === data.usuario;
            const botonBorrar = esMio
                ? `<button class="btn-delete" onclick="eliminarPost('${idDoc}')" title="Borrar"><i class="fas fa-trash-alt"></i></button>`
                : '';

            const fechaLegible = data.fecha ? new Date(data.fecha.seconds * 1000).toLocaleDateString() : '';

            // 4. HTML FINAL DE LA TARJETA
            const html = `
                <div class="card">
                    <div style="display:flex; justify-content:space-between; align-items:center;">
                        <div>
                            <span class="badge ${data.categoria}">${data.categoria || 'General'}</span>
                            ${etiquetaPrecio}
                        </div>
                        <div style="display:flex; align-items:center;">
                            <small style="color:#999">${fechaLegible}</small>
                            ${botonBorrar}
                        </div>
                    </div>
                    
                    <h3>${data.titulo}</h3>
                    <p>${data.descripcion}</p>
                    ${contenidoVisual}
                    
                    <div style="margin-top:auto; padding-top:15px;">
                        <small style="display:block; margin-bottom:10px; color:#666;">
                            ${data.precio > 0 ? 'Vendedor' : 'Subido por'}: ${data.usuario}
                        </small>
                        <div class="card-actions">
                            ${botonAccion}
                        </div>
                    </div>
                </div>
            `;
            container.innerHTML += html;
        });

        if (container.innerHTML === "") container.innerHTML = "<p>No hay publicaciones aún.</p>";

    } catch (error) {
        console.error(error);
    }
}

// Eliminar
window.eliminarPost = async function (id) {
    if (confirm("¿Borrar esta publicación?")) {
        try {
            await deleteDoc(doc(db, "aportes", id));
            cargarAportes('Todos');
        } catch (error) { alert("Error al borrar"); }
    }
}

// Filtrar
window.filtrar = function (categoria) {
    document.querySelectorAll('.filter-btn').forEach(btn => btn.classList.remove('active'));
    event.target.classList.add('active');
    cargarAportes(categoria);
}

// Salir
document.getElementById('btnLogout').addEventListener('click', () => {
    signOut(auth).then(() => window.location.href = "index.html");
});