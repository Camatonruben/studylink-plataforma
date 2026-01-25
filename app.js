import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import {
    getFirestore,
    collection,
    addDoc,
    getDocs,
    orderBy,
    query,
    deleteDoc,
    doc,
    updateDoc,
    increment,
    setDoc,
    getDoc,
    where,
    onSnapshot
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";
import { getAuth, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";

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

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const auth = getAuth(app);
const CLOUDINARY_URL = "https://api.cloudinary.com/v1_1/dezopal4d/auto/upload";
const CLOUDINARY_PRESET = "proyecto_ug";

// Imagen por defecto si el usuario no sube nada
const IMAGEN_DEFECTO = "https://via.placeholder.com/300x200?text=Sin+Imagen";

// --- DATOS GLOBALES ---
const CAT_TIENDA = [
    'Tecnologia',
    'Papeleria',
    'Tutorias',
    'Comida',
    'Servicios',
    'Otros'
];
const CAT_FORO = ['Perdidos', 'Programacion', 'Calculo', 'Redes', 'General', 'Libros'];

let modoActual = 'tienda';
let todosLosPosts = [];
let datosUsuario = null;

// --- 1. DETECTAR USUARIO E INICIAR ---
onAuthStateChanged(auth, (user) => {
    if (!user) {
        window.location.href = "index.html";
    } else {
        cargarDatosUsuario(user.email);
        inicializarModo('tienda');
    }
});

// --- 2. GESTIÓN DE RANGOS Y PERFIL (TIEMPO REAL) ---
function cargarDatosUsuario(email) {
    const docRef = doc(db, "usuarios", email);

    onSnapshot(docRef, async (docSnap) => {
        try {
            if (docSnap.exists()) {
                datosUsuario = docSnap.data();
            } else {
                datosUsuario = { rol: 'free', fechaRegistro: new Date() };
                await setDoc(docRef, datosUsuario);
            }

            const navProfile = document.getElementById('userProfileDisplay');
            const navAvatar = document.getElementById('userAvatar');
            const navName = document.getElementById('userName');
            const navRank = document.getElementById('userRankBadge');

            if (navProfile && navAvatar && navName && navRank) {
                navProfile.style.display = 'flex';

                const nombreCorto = email.split('@')[0];
                navName.innerText = nombreCorto;
                navAvatar.innerText = nombreCorto.charAt(0).toUpperCase();

                // Colores de avatar
                if (datosUsuario.rol === 'admin') navAvatar.style.backgroundColor = '#ff9800';
                else if (datosUsuario.rol === 'premium') navAvatar.style.backgroundColor = '#6200ea';
                else navAvatar.style.backgroundColor = '#6f42c1';

                // Etiqueta de Rango
                if (datosUsuario.rol === 'admin') {
                    navRank.innerText = "👑 ADMIN";
                    navRank.className = "rank-badge rank-admin";
                    mostrarPanelAdmin();
                } else if (datosUsuario.rol === 'premium') {
                    navRank.innerText = "🌟 PREMIUM";
                    navRank.className = "rank-badge rank-premium";
                    ocultarPanelAdmin();
                } else {
                    navRank.innerText = "GRATIS";
                    navRank.className = "rank-badge rank-free";
                    ocultarPanelAdmin();
                }
            }
        } catch (error) {
            console.error("Error al cargar perfil:", error);
        }
    });
}

function mostrarPanelAdmin() {
    if (document.querySelector('.btn-admin-float')) return;

    const adminBtn = document.createElement('button');
    adminBtn.innerText = "👑 Panel Admin";
    adminBtn.className = "btn-admin-float";
    adminBtn.onclick = () => {
        const modal = document.getElementById('modalAdmin');
        if (modal) modal.style.display = 'flex';
    };
    document.body.appendChild(adminBtn);

    if (!document.getElementById('modalAdmin')) {
        const modalHtml = `
        <div id="modalAdmin" class="modal-overlay">
            <div class="modal-content" style="text-align:center;">
                <span class="close-modal" onclick="document.getElementById('modalAdmin').style.display='none'">&times;</span>
                <h2>👑 Gestión de Rangos</h2>
                <p>Asigna privilegios a usuarios.</p>
                <input type="email" id="adminUserEmail" placeholder="Correo del usuario..." style="width:100%; padding:10px; margin-top:15px;">
                <select id="adminUserRole" style="width:100%; padding:10px; margin-top:10px;">
                    <option value="free">Usuario Gratis (3 posts)</option>
                    <option value="premium">🌟 Premium (Ilimitado)</option>
                    <option value="admin">👑 Administrador</option>
                </select>
                <button onclick="guardarRol()" class="btn-primary" style="margin-top:20px;">Guardar Cambios</button>
            </div>
        </div>`;
        document.body.insertAdjacentHTML('beforeend', modalHtml);
    }
}

function ocultarPanelAdmin() {
    const btn = document.querySelector('.btn-admin-float');
    if (btn) btn.remove();
}

window.guardarRol = async function () {
    const email = document.getElementById('adminUserEmail').value;
    const nuevoRol = document.getElementById('adminUserRole').value;
    if (!email) return alert("Escribe un correo");

    try {
        await setDoc(doc(db, "usuarios", email), { rol: nuevoRol }, { merge: true });
        alert(`✅ Rol actualizado a: ${nuevoRol.toUpperCase()}`);
        document.getElementById('modalAdmin').style.display = 'none';
    } catch (e) { console.error(e); alert("Error al actualizar rol."); }
}


// --- 3. LÓGICA DEL MODAL ---
window.abrirModal = function () {
    const modal = document.getElementById('modalOverlay');
    if (modal) modal.classList.add('active');
}
window.cerrarModal = function () {
    const modal = document.getElementById('modalOverlay');
    if (modal) modal.classList.remove('active');
}

const btnAbrir = document.getElementById('btnAbrirModal');
if (btnAbrir) btnAbrir.addEventListener('click', window.abrirModal);

const modalOverlay = document.getElementById('modalOverlay');
if (modalOverlay) {
    modalOverlay.addEventListener('click', (e) => {
        if (e.target === modalOverlay) window.cerrarModal();
    });
}


// --- 4. CAMBIO DE MODO ---
window.cambiarModo = function (modo) {
    modoActual = modo;
    const tabTienda = document.getElementById('tabTienda');
    const tabForo = document.getElementById('tabForo');
    if (tabTienda) tabTienda.className = modo === 'tienda' ? 'tab-btn active' : 'tab-btn';
    if (tabForo) tabForo.className = modo === 'foro' ? 'tab-btn active' : 'tab-btn';

    const camposVenta = document.getElementById('camposVenta');
    const banner = document.getElementById('heroStore');
    const tituloForm = document.getElementById('tituloFormulario');
    const tituloMuro = document.getElementById('tituloMuro');
    const selectCat = document.getElementById('categoriaApunte');
    const filtrosDiv = document.getElementById('contenedorFiltros');
    const postsContainer = document.getElementById('postsContainer');

    if (!postsContainer) return;

    if (modo === 'tienda') {
        if (camposVenta) camposVenta.style.display = 'grid';
        if (banner) banner.style.display = 'block';
        if (tituloForm) tituloForm.innerText = "🚀 Publicar Producto";
        if (tituloMuro) tituloMuro.innerText = "📦 Mercado Estudiantil";

        postsContainer.classList.add('store-layout');

        if (selectCat) selectCat.innerHTML = `<option value="" disabled selected>Categoría</option>` + CAT_TIENDA.map(c => `<option value="${c}">${c}</option>`).join('');
        if (filtrosDiv) filtrosDiv.innerHTML = `<button class="filter-btn active" onclick="filtrar('Todos')">Todo</button>` + CAT_TIENDA.map(c => `<button class="filter-btn" onclick="filtrar('${c}')">${c}</button>`).join('');
    } else {
        if (camposVenta) camposVenta.style.display = 'none';
        if (banner) banner.style.display = 'none';
        if (tituloForm) tituloForm.innerText = "❓ Publicar Duda";
        if (tituloMuro) tituloMuro.innerText = "💬 Foro Académico";

        postsContainer.classList.remove('store-layout');

        if (selectCat) selectCat.innerHTML = `<option value="" disabled selected>Tema</option>` + CAT_FORO.map(c => `<option value="${c}">${c === 'Perdidos' ? '🚨 OBJETOS PERDIDOS' : c}</option>`).join('');
        if (filtrosDiv) filtrosDiv.innerHTML = `<button class="filter-btn active" onclick="filtrar('Todos')">Todo</button>` + CAT_FORO.map(c => `<button class="filter-btn" onclick="filtrar('${c}')">${c === 'Perdidos' ? '🚨 Perdidos' : c}</button>`).join('');
    }
    cargarAportes('Todos');
}

function inicializarModo(modo) { window.cambiarModo(modo); }

// --- 5. BUSCADOR ---
window.buscarPosts = function () {
    const input = document.getElementById('searchInput');
    if (!input) return;
    const texto = input.value.toLowerCase();

    const filtroBtn = document.querySelector('.filter-btn.active');
    const filtroCategoria = filtroBtn ? filtroBtn.innerText : 'Todo';
    const catReal = filtroCategoria === 'Todo' ? 'Todos' : filtroCategoria;

    renderizarPosts(todosLosPosts, catReal, texto);
}


// --- 6. SUBIR PRODUCTO (IMAGEN OPCIONAL) ---
const uploadForm = document.getElementById('uploadForm');
if (uploadForm) {
    uploadForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const btn = uploadForm.querySelector('button[type="submit"]');

        const rolActual = datosUsuario ? datosUsuario.rol : 'free';
        const q = query(collection(db, "aportes"), where("usuario", "==", auth.currentUser.email));
        const snapshot = await getDocs(q);

        if (rolActual === 'free' && snapshot.size >= 3) {
            alert("⚠️ Límite Alcanzado (Usuario Gratis)\n\nSolo puedes tener 3 publicaciones activas.\nElimina una antigua o pide ser Premium.");
            return;
        }

        // --- CAMBIO AQUÍ: IMAGEN OPCIONAL ---
        const fileInput = document.getElementById('fileInput');
        let finalUrl = IMAGEN_DEFECTO; // Asignamos imagen gris por defecto
        let tipoArchivo = 'imagen';

        btn.disabled = true;
        btn.innerText = "Publicando...";

        try {
            // SOLO si el usuario seleccionó archivo, lo subimos a Cloudinary
            if (fileInput.files[0]) {
                btn.innerText = "Subiendo imagen...";
                const formData = new FormData();
                formData.append('file', fileInput.files[0]);
                formData.append('upload_preset', CLOUDINARY_PRESET);

                const res = await fetch(CLOUDINARY_URL, { method: 'POST', body: formData });
                const data = await res.json();

                finalUrl = data.secure_url; // Usamos la URL real
                tipoArchivo = fileInput.files[0].type.startsWith('image/') ? 'imagen' : 'documento';
            }

            const precioInput = document.getElementById('precioApunte');
            const telInput = document.getElementById('telefonoContacto');
            const tituloInput = document.getElementById('tituloApunte');
            const catInput = document.getElementById('categoriaApunte');
            const descInput = document.getElementById('descripcionApunte');

            const precioVal = precioInput ? precioInput.value : 0;
            const telVal = telInput ? telInput.value : '';

            await addDoc(collection(db, "aportes"), {
                titulo: tituloInput.value,
                categoria: catInput.value,
                descripcion: descInput.value,
                precio: precioVal ? parseFloat(precioVal) : 0,
                telefono: telVal || '',
                archivo: finalUrl, // Aquí va la URL real o la de defecto
                tipo: tipoArchivo,
                fecha: new Date(),
                usuario: auth.currentUser.email,
                modo: modoActual,
                likes: 0
            });

            alert("¡Publicado con éxito!");
            uploadForm.reset();
            window.cerrarModal();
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


// --- 7. DAR LIKE ---
window.darLike = async function (idDoc, tipo) {
    const yaVoto = localStorage.getItem(`voto_${idDoc}`);
    if (yaVoto) return alert(tipo === 'star' ? "Ya calificaste ⭐" : "Ya diste like ❤️");

    try {
        await updateDoc(doc(db, "aportes", idDoc), { likes: increment(1) });
        localStorage.setItem(`voto_${idDoc}`, "true");

        const filtroBtn = document.querySelector('.filter-btn.active');
        const filtroActivo = filtroBtn ? filtroBtn.innerText : 'Todo';
        const catReal = filtroActivo === 'Todo' ? 'Todos' : filtroActivo;
        cargarAportes(catReal);
    } catch (e) { console.error(e); }
}


// --- 8. CARGAR DATOS ---
async function cargarAportes(filtro) {
    const container = document.getElementById('postsContainer');
    if (!container) return;
    container.innerHTML = "<p style='grid-column:1/-1; text-align:center;'>Cargando catálogo...</p>";

    const q = query(collection(db, "aportes"), orderBy("fecha", "desc"));
    const snapshot = await getDocs(q);

    todosLosPosts = [];
    const reputacion = {};

    snapshot.forEach(d => {
        const data = d.data();
        if (data.usuario && data.categoria !== 'Perdidos') {
            reputacion[data.usuario] = (reputacion[data.usuario] || 0) + (data.likes || 0);
        }
        todosLosPosts.push({ id: d.id, data: data, reputacion: reputacion[data.usuario] || 0 });
    });

    renderizarPosts(todosLosPosts, filtro, "");
}

// --- 9. RENDERIZAR ---
function renderizarPosts(lista, filtro, busqueda) {
    const container = document.getElementById('postsContainer');
    if (!container) return;

    const categoriasValidas = modoActual === 'tienda' ? CAT_TIENDA : CAT_FORO;

    container.innerHTML = "";
    let hayPosts = false;

    lista.forEach(item => {
        const data = item.data;

        if (!categoriasValidas.includes(data.categoria)) return;
        if (filtro !== 'Todos' && data.categoria !== filtro) return;
        if (busqueda && !data.titulo.toLowerCase().includes(busqueda) && !data.descripcion.toLowerCase().includes(busqueda)) return;

        hayPosts = true;

        const totalVotos = data.likes || 0;
        const puntos = item.reputacion;

        let statusBadge = '';
        if (modoActual === 'tienda' && puntos >= 5) statusBadge = `<span class="verified-badge">✅ Verificado</span>`;
        else if (modoActual === 'foro' && puntos >= 10) statusBadge = `<span class="user-medal">🏆</span>`;
        else if (modoActual === 'foro' && puntos >= 3) statusBadge = `<span class="user-medal">🥈</span>`;

        let btnInteraccion = '';
        const esMio = auth.currentUser?.email === data.usuario;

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

        // --- CONTROL VISUAL (Si es imagen por defecto, podemos ajustar si quieres) ---
        let visual = '';
        if (data.tipo === 'imagen') {
            visual = `<img src="${data.archivo}" class="card-image-preview">`;
        } else {
            visual = `<div style="text-align:center; padding:20px; background:#f8f9fa;"><i class="fas fa-file-pdf" style="font-size:3rem; color:#dc3545;"></i></div>`;
        }

        let accion = '';
        let etiqueta = '';
        let num = (data.telefono || '').replace(/\D/g, '').replace(/^0+/, '');

        if (modoActual === 'tienda') {
            etiqueta = data.precio > 0 ? `<span class="badge-price">$${data.precio}</span>` : `<span class="badge-free">GRATIS</span>`;
            accion = data.precio > 0
                ? `<a href="https://wa.me/593${num}?text=Hola, vi en StudyLink: ${data.titulo}" target="_blank" style="background:#f0c14b; color:#111; border:1px solid #a88734;">Comprar en WhatsApp</a>`
                : `<a href="${data.archivo}" target="_blank" style="background:#007bff; color:white;">Descargar</a>`;
        } else {
            etiqueta = `<span class="badge ${data.categoria}">${data.categoria}</span>`;
            if (data.categoria === 'Perdidos') {
                accion = `<a href="https://wa.me/${num}?text=Encontré tu ${data.titulo}" target="_blank" style="background:#d32f2f; color:white;">¡Es mío! Reclamar</a>`;
            } else {
                accion = `<a href="${data.archivo}" target="_blank" style="background:#f0f7ff; color:#007bff; border:1px solid #007bff;">Ver Aporte</a>`;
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
                <p style="font-size:0.9rem; color:#555; overflow:hidden; text-overflow:ellipsis;">${data.descripcion}</p>
                ${visual}
                <div class="card-actions" style="margin-top:auto; padding-top:10px;">${accion}</div>
                <small style="display:flex; align-items:center; margin-top:5px; color:#999;">
                    ${nombreUsuario} ${statusBadge}
                </small>
            </div>
        `;
    });

    if (!hayPosts) container.innerHTML = "<p style='text-align:center; color:#999; grid-column: 1/-1;'>No hay resultados aquí.</p>";
}

window.eliminarPost = async (id) => { if (confirm("¿Borrar publicación?")) { await deleteDoc(doc(db, "aportes", id)); cargarAportes('Todos'); } }
window.filtrar = (cat) => { document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active')); event.target.classList.add('active'); cargarAportes(cat); }
document.getElementById('btnLogout').addEventListener('click', () => { signOut(auth).then(() => window.location.href = "index.html"); });