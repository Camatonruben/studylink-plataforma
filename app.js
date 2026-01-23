import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import { getFirestore, collection, addDoc, getDocs, orderBy, query, deleteDoc, doc, updateDoc, increment } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";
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

const CAT_TIENDA = ['Tecnologia', 'Papeleria', 'Otros'];
const CAT_FORO = ['Perdidos', 'Programacion', 'Calculo', 'Redes', 'General', 'Libros'];

let modoActual = 'tienda';
let todosLosPosts = [];

onAuthStateChanged(auth, (user) => {
    if (!user) window.location.href = "index.html";
    else inicializarModo('tienda');
});

// --- 1. LÓGICA DEL MODAL (VENTANA EMERGENTE) ---
// Definimos las funciones globales para usarlas en el HTML
window.abrirModal = function () {
    const modal = document.getElementById('modalOverlay');
    if (modal) modal.classList.add('active'); // Usamos clases para mejor control
}

window.cerrarModal = function () {
    const modal = document.getElementById('modalOverlay');
    if (modal) modal.classList.remove('active');
}

// Evento para el botón de Vender (Asegúrate que el botón en HTML tenga id="btnAbrirModal")
const btnAbrir = document.getElementById('btnAbrirModal');
if (btnAbrir) {
    btnAbrir.addEventListener('click', window.abrirModal);
}

// Cerrar al hacer clic fuera
const modalOverlay = document.getElementById('modalOverlay');
if (modalOverlay) {
    modalOverlay.addEventListener('click', (e) => {
        if (e.target === modalOverlay) window.cerrarModal();
    });
}


// --- 2. CAMBIO DE MODO ---
window.cambiarModo = function (modo) {
    modoActual = modo;
    document.getElementById('tabTienda').className = modo === 'tienda' ? 'tab-btn active' : 'tab-btn';
    document.getElementById('tabForo').className = modo === 'foro' ? 'tab-btn active' : 'tab-btn';

    const camposVenta = document.getElementById('camposVenta');
    const banner = document.getElementById('bannerSeguridad');
    const heroStore = document.getElementById('heroStore');
    const tituloForm = document.getElementById('tituloFormulario');
    const tituloMuro = document.getElementById('tituloMuro');
    const selectCat = document.getElementById('categoriaApunte');
    const filtrosDiv = document.getElementById('contenedorFiltros');
    const postsContainer = document.getElementById('postsContainer');

    if (modo === 'tienda') {
        camposVenta.style.display = 'grid';
        if (banner) banner.style.display = 'flex';
        if (heroStore) heroStore.style.display = 'block';
        tituloForm.innerText = "🚀 Publicar Producto";
        tituloMuro.innerText = "📦 Mercado Estudiantil";

        postsContainer.classList.add('store-layout');

        selectCat.innerHTML = `<option value="" disabled selected>Categoría</option>` + CAT_TIENDA.map(c => `<option value="${c}">${c}</option>`).join('');
        filtrosDiv.innerHTML = `<button class="filter-btn active" onclick="filtrar('Todos')">Todo</button>` + CAT_TIENDA.map(c => `<button class="filter-btn" onclick="filtrar('${c}')">${c}</button>`).join('');
    } else {
        camposVenta.style.display = 'none';
        if (banner) banner.style.display = 'none';
        if (heroStore) heroStore.style.display = 'none';
        tituloForm.innerText = "❓ Publicar Duda o Aporte";
        tituloMuro.innerText = "💬 Foro Académico";

        postsContainer.classList.remove('store-layout');

        selectCat.innerHTML = `<option value="" disabled selected>Tema</option>` + CAT_FORO.map(c => `<option value="${c}">${c === 'Perdidos' ? '🚨 OBJETOS PERDIDOS' : c}</option>`).join('');
        filtrosDiv.innerHTML = `<button class="filter-btn active" onclick="filtrar('Todos')">Todo</button>` + CAT_FORO.map(c => `<button class="filter-btn" onclick="filtrar('${c}')">${c === 'Perdidos' ? '🚨 Perdidos' : c}</button>`).join('');
    }
    cargarAportes('Todos');
}

function inicializarModo(modo) { window.cambiarModo(modo); }

// --- 3. BUSCADOR ---
window.buscarPosts = function () {
    const texto = document.getElementById('searchInput').value.toLowerCase();
    const filtroCategoria = document.querySelector('.filter-btn.active').innerText;
    const catReal = filtroCategoria === 'Todo' ? 'Todos' : filtroCategoria;
    renderizarPosts(todosLosPosts, catReal, texto);
}


// --- 4. SUBIR ---
const uploadForm = document.getElementById('uploadForm');
if (uploadForm) {
    uploadForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const btn = uploadForm.querySelector('button[type="submit"]'); // Selector más específico
        const fileInput = document.getElementById('fileInput');

        const precioVal = modoActual === 'tienda' ? document.getElementById('precioApunte').value : 0;
        const telVal = modoActual === 'tienda' ? document.getElementById('telefonoContacto').value : '';

        if (!fileInput.files[0]) { alert("Falta archivo"); return; }

        btn.disabled = true;
        btn.innerText = "Subiendo...";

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
                precio: precioVal ? parseFloat(precioVal) : 0,
                telefono: telVal,
                archivo: data.secure_url,
                tipo: fileInput.files[0].type.startsWith('image/') ? 'imagen' : 'documento',
                fecha: new Date(),
                usuario: auth.currentUser.email,
                modo: modoActual,
                likes: 0
            });

            alert("¡Publicado!");
            uploadForm.reset();
            window.cerrarModal(); // CERRAR MODAL AL TERMINAR
            cargarAportes('Todos');
        } catch (error) {
            console.error(error);
            alert("Error al subir");
        } finally {
            btn.disabled = false;
            btn.innerText = "Publicar Ahora";
        }
    });
}

// --- 5. DAR LIKE ---
window.darLike = async function (idDoc, tipo) {
    const yaVoto = localStorage.getItem(`voto_${idDoc}`);
    if (yaVoto) {
        alert(tipo === 'star' ? "Ya calificaste ⭐" : "Ya diste like ❤️");
        return;
    }
    try {
        const docRef = doc(db, "aportes", idDoc);
        await updateDoc(docRef, { likes: increment(1) });
        localStorage.setItem(`voto_${idDoc}`, "true");

        // Recargar manteniendo vista
        const texto = document.getElementById('searchInput').value.toLowerCase();
        const btnActivo = document.querySelector('.filter-btn.active');
        const filtroCat = btnActivo ? btnActivo.innerText : 'Todo';
        const catReal = filtroCat === 'Todo' ? 'Todos' : filtroCat;

        cargarAportes(catReal);

    } catch (error) { console.error(error); }
}


// --- 6. CARGAR DATOS ---
async function cargarAportes(filtro) {
    const container = document.getElementById('postsContainer');
    container.innerHTML = "<p style='grid-column: 1/-1; text-align:center;'>Cargando catálogo...</p>";

    const q = query(collection(db, "aportes"), orderBy("fecha", "desc"));
    const snapshot = await getDocs(q);

    todosLosPosts = [];
    const reputacionUsuario = {};

    snapshot.forEach(docSnap => {
        const d = docSnap.data();
        if (d.usuario && d.categoria !== 'Perdidos') {
            reputacionUsuario[d.usuario] = (reputacionUsuario[d.usuario] || 0) + (d.likes || 0);
        }
        todosLosPosts.push({ id: docSnap.id, data: d, reputacion: reputacionUsuario[d.usuario] || 0 });
    });

    renderizarPosts(todosLosPosts, filtro, "");
}

// --- 7. RENDERIZAR CON PUBLICIDAD ---
function renderizarPosts(listaPosts, filtroCategoria, textoBusqueda) {
    const container = document.getElementById('postsContainer');
    const categoriasValidas = modoActual === 'tienda' ? CAT_TIENDA : CAT_FORO;

    container.innerHTML = "";
    let hayPosts = false;
    let contadorVisible = 0;

    listaPosts.forEach((item) => {
        const data = item.data;

        if (!categoriasValidas.includes(data.categoria)) return;
        if (filtroCategoria !== 'Todos' && data.categoria !== filtroCategoria) return;
        if (textoBusqueda && !data.titulo.toLowerCase().includes(textoBusqueda) && !data.descripcion.toLowerCase().includes(textoBusqueda)) return;

        hayPosts = true;

        // PUBLICIDAD CADA 3
        if (contadorVisible > 0 && contadorVisible % 3 === 0) {
            container.innerHTML += `
                <div class="card ad-card" style="border:1px solid #ffecb3; background: linear-gradient(to bottom right, #fff, #fff8e1);">
                    <div style="background:#ff9800; color:white; padding:2px 8px; border-radius:4px; font-size:0.75rem; font-weight:bold; width:fit-content; margin-bottom:5px;">📢 Publicidad</div>
                    <img src="https://images.unsplash.com/photo-1554118811-1e0d58224f24?ixlib=rb-1.2.1&auto=format&fit=crop&w=500&q=60" class="card-image-preview" style="height:120px; object-fit:cover;">
                    <h3 style="font-size:1rem;">¡Copiadora "El Veloz"!</h3>
                    <p style="font-size:0.8rem; color:#555;">Copias a 2ctvs frente a la Facultad.</p>
                    <div class="card-actions" style="margin-top:10px;">
                        <a href="#" style="background:#ff9800; color:white; display:block; text-align:center; padding:8px; border-radius:5px; text-decoration:none; font-size:0.9rem;">Ver Promoción</a>
                    </div>
                </div>
            `;
        }
        contadorVisible++;

        const totalVotos = data.likes || 0;
        const puntos = item.reputacion;
        let statusBadge = '';
        if (modoActual === 'tienda' && puntos >= 5) statusBadge = `<span class="verified-badge">✅ Verificado</span>`;
        else if (modoActual === 'foro' && puntos >= 10) statusBadge = `<span class="user-medal">🏆</span>`;
        else if (modoActual === 'foro' && puntos >= 3) statusBadge = `<span class="user-medal">🥈</span>`;

        let btnInteraccion = '';
        const esMio = auth.currentUser && auth.currentUser.email === data.usuario;

        if (data.categoria !== 'Perdidos' && !esMio) {
            if (modoActual === 'tienda') {
                btnInteraccion = `<button onclick="darLike('${item.id}', 'star')" class="btn-star">⭐ ${totalVotos}</button>`;
            } else {
                btnInteraccion = `<button onclick="darLike('${item.id}', 'like')" class="btn-like">❤️ ${totalVotos}</button>`;
            }
        } else if (data.categoria !== 'Perdidos') {
            let icono = modoActual === 'tienda' ? '⭐' : '❤️';
            btnInteraccion = `<span style="font-size:0.8rem; color:#888;">${icono} ${totalVotos}</span>`;
        }

        let visual = data.tipo === 'imagen'
            ? `<img src="${data.archivo}" class="card-image-preview">`
            : `<div style="text-align:center; padding:20px; background:#f8f9fa;"><i class="fas fa-file-pdf" style="font-size:3rem; color:#dc3545;"></i></div>`;

        let accion = '';
        let etiqueta = '';
        let num = (data.telefono || '').replace(/\D/g, '').replace(/^0+/, '');

        if (modoActual === 'tienda') {
            etiqueta = data.precio > 0 ? `<span class="badge-price">$${data.precio}</span>` : `<span class="badge-free">GRATIS</span>`;
            accion = data.precio > 0
                ? `<a href="https://wa.me/593${num}?text=Hola, vi en StudyLink: ${data.titulo}" target="_blank" style="background:#f0c14b; color:#111; border:1px solid #a88734; display:block; text-align:center; padding:8px; border-radius:5px; text-decoration:none;">Comprar en WhatsApp</a>`
                : `<a href="${data.archivo}" target="_blank" style="background:#007bff; color:white; display:block; text-align:center; padding:8px; border-radius:5px; text-decoration:none;">Descargar</a>`;
        } else {
            etiqueta = `<span class="badge ${data.categoria}">${data.categoria}</span>`;
            if (data.categoria === 'Perdidos') {
                accion = `<a href="https://wa.me/${num}?text=Encontré tu ${data.titulo}" target="_blank" style="background:#d32f2f; color:white; display:block; text-align:center; padding:8px; border-radius:5px; text-decoration:none;">¡Es mío!</a>`;
            } else {
                accion = `<a href="${data.archivo}" target="_blank" style="background:#f0f7ff; color:#007bff; border:1px solid #007bff; display:block; text-align:center; padding:8px; border-radius:5px; text-decoration:none;">Ver Aporte</a>`;
            }
        }

        const btnBorrar = esMio ? `<button class="btn-delete" onclick="eliminarPost('${item.id}')"><i class="fas fa-trash-alt"></i></button>` : '';
        const nombreUsuario = data.usuario.split('@')[0];

        container.innerHTML += `
            <div class="card">
                <div style="display:flex; justify-content:space-between; align-items:center;">
                    <div>${etiqueta}</div>
                    <div style="display:flex; gap:5px; align-items:center;">${btnInteraccion} ${btnBorrar}</div>
                </div>
                <h3>${data.titulo}</h3>
                <p style="font-size:0.9rem; color:#555; height:40px; overflow:hidden;">${data.descripcion}</p>
                ${visual}
                <div class="card-actions" style="margin-top:auto; padding-top:10px;">${accion}</div>
                <small style="display:flex; align-items:center; margin-top:5px; color:#999;">
                    ${nombreUsuario} ${statusBadge}
                </small>
            </div>
        `;
    });

    if (!hayPosts) container.innerHTML = "<p style='text-align:center; color:#999; grid-column: 1/-1;'>No hay resultados.</p>";
}

// Globales
window.eliminarPost = async (id) => { if (confirm("¿Borrar?")) { await deleteDoc(doc(db, "aportes", id)); cargarAportes('Todos'); } }
window.filtrar = (cat) => { document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active')); event.target.classList.add('active'); cargarAportes(cat); }
document.getElementById('btnLogout').addEventListener('click', () => { signOut(auth).then(() => window.location.href = "index.html"); });