import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import { getFirestore, collection, addDoc, getDocs, orderBy, query, deleteDoc, doc, updateDoc, increment, setDoc, getDoc, where } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";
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

// --- DATOS GLOBALES ---
const CAT_TIENDA = ['Tecnologia', 'Papeleria', 'Otros'];
const CAT_FORO = ['Perdidos', 'Programacion', 'Calculo', 'Redes', 'General', 'Libros'];

let modoActual = 'tienda';
let todosLosPosts = [];
let datosUsuario = null; // Guardará si es admin, premium o free

// --- 1. DETECTAR USUARIO ---
onAuthStateChanged(auth, async (user) => {
    if (!user) {
        window.location.href = "index.html";
    } else {
        await cargarDatosUsuario(user.email);
        inicializarModo('tienda');
    }
});

// --- VERSIÓN EN TIEMPO REAL (MAGIC UPDATE) ---
function cargarDatosUsuario(email) {
    const docRef = doc(db, "usuarios", email);

    // onSnapshot se queda "escuchando" cambios.
    // Si cambias algo en la base de datos, esto se ejecuta solito al instante.
    onSnapshot(docRef, async (docSnap) => {
        if (docSnap.exists()) {
            datosUsuario = docSnap.data();
        } else {
            // Si no existe, lo creamos (solo la primera vez)
            datosUsuario = { rol: 'free', fechaRegistro: new Date() };
            await setDoc(docRef, datosUsuario);
        }

        // --- AQUÍ ACTUALIZAMOS LA INTERFAZ AL INSTANTE ---
        const navProfile = document.getElementById('userProfileDisplay');
        const navAvatar = document.getElementById('userAvatar');
        const navName = document.getElementById('userName');
        const navRank = document.getElementById('userRankBadge');

        if (navProfile) { // Solo si el HTML ya cargó
            navProfile.style.display = 'flex';
            const nombreCorto = email.split('@')[0];
            navName.innerText = nombreCorto;
            navAvatar.innerText = nombreCorto.charAt(0).toUpperCase();

            // Colores de avatar según rol
            if (datosUsuario.rol === 'admin') navAvatar.style.backgroundColor = '#ff9800';
            else if (datosUsuario.rol === 'premium') navAvatar.style.backgroundColor = '#6200ea';
            else navAvatar.style.backgroundColor = '#6f42c1'; // Color default

            // Badge y Texto
            if (datosUsuario.rol === 'admin') {
                navRank.innerText = "👑 ADMIN";
                navRank.className = "rank-badge rank-admin";
                mostrarPanelAdmin(); // Si se vuelve admin de repente, mostrar panel
            } else if (datosUsuario.rol === 'premium') {
                navRank.innerText = "🌟 PREMIUM";
                navRank.className = "rank-badge rank-premium";
            } else {
                navRank.innerText = "GRATIS";
                navRank.className = "rank-badge rank-free";
            }
        }
    });
}

function mostrarPanelAdmin() {
    const adminBtn = document.createElement('button');
    adminBtn.innerText = "👑 Panel Admin";
    adminBtn.className = "btn-admin-float";
    adminBtn.onclick = () => document.getElementById('modalAdmin').style.display = 'flex';
    document.body.appendChild(adminBtn);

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


// --- 3. LÓGICA DEL MODAL (VENTANA EMERGENTE) ---
window.abrirModal = function () {
    document.getElementById('modalOverlay').classList.add('active');
}
window.cerrarModal = function () {
    document.getElementById('modalOverlay').classList.remove('active');
}

// Eventos del modal
const btnAbrir = document.getElementById('btnAbrirModal');
if (btnAbrir) btnAbrir.addEventListener('click', window.abrirModal);

const modalOverlay = document.getElementById('modalOverlay');
if (modalOverlay) {
    modalOverlay.addEventListener('click', (e) => {
        if (e.target === modalOverlay) window.cerrarModal();
    });
}


// --- 4. CAMBIO DE MODO (TIENDA / FORO) ---
window.cambiarModo = function (modo) {
    modoActual = modo;
    document.getElementById('tabTienda').className = modo === 'tienda' ? 'tab-btn active' : 'tab-btn';
    document.getElementById('tabForo').className = modo === 'foro' ? 'tab-btn active' : 'tab-btn';

    const camposVenta = document.getElementById('camposVenta');
    const banner = document.getElementById('heroStore');
    const tituloForm = document.getElementById('tituloFormulario');
    const tituloMuro = document.getElementById('tituloMuro');
    const selectCat = document.getElementById('categoriaApunte');
    const filtrosDiv = document.getElementById('contenedorFiltros');
    const postsContainer = document.getElementById('postsContainer');

    if (modo === 'tienda') {
        camposVenta.style.display = 'grid';
        if (banner) banner.style.display = 'block';
        tituloForm.innerText = "🚀 Publicar Producto";
        tituloMuro.innerText = "📦 Mercado Estudiantil";

        postsContainer.classList.add('store-layout'); // Activa Grid Amazon

        selectCat.innerHTML = `<option value="" disabled selected>Categoría</option>` + CAT_TIENDA.map(c => `<option value="${c}">${c}</option>`).join('');
        filtrosDiv.innerHTML = `<button class="filter-btn active" onclick="filtrar('Todos')">Todo</button>` + CAT_TIENDA.map(c => `<button class="filter-btn" onclick="filtrar('${c}')">${c}</button>`).join('');
    } else {
        camposVenta.style.display = 'none';
        if (banner) banner.style.display = 'none';
        tituloForm.innerText = "❓ Publicar Duda";
        tituloMuro.innerText = "💬 Foro Académico";

        postsContainer.classList.remove('store-layout'); // Vuelve a lista normal

        selectCat.innerHTML = `<option value="" disabled selected>Tema</option>` + CAT_FORO.map(c => `<option value="${c}">${c === 'Perdidos' ? '🚨 OBJETOS PERDIDOS' : c}</option>`).join('');
        filtrosDiv.innerHTML = `<button class="filter-btn active" onclick="filtrar('Todos')">Todo</button>` + CAT_FORO.map(c => `<button class="filter-btn" onclick="filtrar('${c}')">${c === 'Perdidos' ? '🚨 Perdidos' : c}</button>`).join('');
    }
    cargarAportes('Todos');
}

function inicializarModo(modo) { window.cambiarModo(modo); }

// --- 5. BUSCADOR ---
window.buscarPosts = function () {
    const texto = document.getElementById('searchInput').value.toLowerCase();
    const filtroCategoria = document.querySelector('.filter-btn.active').innerText;
    const catReal = filtroCategoria === 'Todo' ? 'Todos' : filtroCategoria;
    renderizarPosts(todosLosPosts, catReal, texto);
}


// --- 6. SUBIR PRODUCTO (CON LÍMITE FREEMIUM) ---
const uploadForm = document.getElementById('uploadForm');
if (uploadForm) {
    uploadForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const btn = uploadForm.querySelector('button[type="submit"]');

        // VERIFICAR LÍMITE DE USUARIO GRATIS
        const q = query(collection(db, "aportes"), where("usuario", "==", auth.currentUser.email));
        const snapshot = await getDocs(q);

        if (datosUsuario.rol === 'free' && snapshot.size >= 3) {
            alert("⚠️ Límite Alcanzado (Usuario Gratis)\n\nSolo puedes tener 3 publicaciones activas.\nElimina una antigua o pide ser Premium.");
            return;
        }

        const fileInput = document.getElementById('fileInput');
        if (!fileInput.files[0]) { alert("Falta archivo"); return; }

        btn.disabled = true;
        btn.innerText = "Subiendo...";

        const formData = new FormData();
        formData.append('file', fileInput.files[0]);
        formData.append('upload_preset', CLOUDINARY_PRESET);

        try {
            const res = await fetch(CLOUDINARY_URL, { method: 'POST', body: formData });
            const data = await res.json();

            const precioVal = document.getElementById('precioApunte').value;
            const telVal = document.getElementById('telefonoContacto').value;

            await addDoc(collection(db, "aportes"), {
                titulo: document.getElementById('tituloApunte').value,
                categoria: document.getElementById('categoriaApunte').value,
                descripcion: document.getElementById('descripcionApunte').value,
                precio: precioVal ? parseFloat(precioVal) : 0,
                telefono: telVal || '',
                archivo: data.secure_url,
                tipo: fileInput.files[0].type.startsWith('image/') ? 'imagen' : 'documento',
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


// --- 7. DAR LIKE / ESTRELLA ---
window.darLike = async function (idDoc, tipo) {
    const yaVoto = localStorage.getItem(`voto_${idDoc}`);
    if (yaVoto) return alert(tipo === 'star' ? "Ya calificaste ⭐" : "Ya diste like ❤️");

    try {
        await updateDoc(doc(db, "aportes", idDoc), { likes: increment(1) });
        localStorage.setItem(`voto_${idDoc}`, "true");

        // Recarga inteligente
        const filtroActivo = document.querySelector('.filter-btn.active')?.innerText || 'Todo';
        const catReal = filtroActivo === 'Todo' ? 'Todos' : filtroActivo;
        cargarAportes(catReal);
    } catch (e) { console.error(e); }
}


// --- 8. CARGAR DATOS ---
async function cargarAportes(filtro) {
    const container = document.getElementById('postsContainer');
    container.innerHTML = "<p style='grid-column:1/-1; text-align:center;'>Cargando catálogo...</p>";

    const q = query(collection(db, "aportes"), orderBy("fecha", "desc"));
    const snapshot = await getDocs(q);

    todosLosPosts = [];
    const reputacion = {};

    // Calculamos reputación primero
    snapshot.forEach(d => {
        const data = d.data();
        if (data.usuario && data.categoria !== 'Perdidos') {
            reputacion[data.usuario] = (reputacion[data.usuario] || 0) + (data.likes || 0);
        }
        todosLosPosts.push({ id: d.id, data: data, reputacion: reputacion[data.usuario] || 0 });
    });

    renderizarPosts(todosLosPosts, filtro, "");
}

// --- 9. RENDERIZAR TARJETAS (DISEÑO FINAL) ---
function renderizarPosts(lista, filtro, busqueda) {
    const container = document.getElementById('postsContainer');
    const categoriasValidas = modoActual === 'tienda' ? CAT_TIENDA : CAT_FORO;

    container.innerHTML = "";
    let hayPosts = false;

    lista.forEach(item => {
        const data = item.data;

        // Filtros
        if (!categoriasValidas.includes(data.categoria)) return;
        if (filtro !== 'Todos' && data.categoria !== filtro) return;
        if (busqueda && !data.titulo.toLowerCase().includes(busqueda) && !data.descripcion.toLowerCase().includes(busqueda)) return;

        hayPosts = true;

        const totalVotos = data.likes || 0;
        const puntos = item.reputacion;

        // --- BADGES DE USUARIO ---
        let statusBadge = '';
        if (modoActual === 'tienda' && puntos >= 5) statusBadge = `<span class="verified-badge">✅ Verificado</span>`;
        else if (modoActual === 'foro' && puntos >= 10) statusBadge = `<span class="user-medal">🏆</span>`;
        else if (modoActual === 'foro' && puntos >= 3) statusBadge = `<span class="user-medal">🥈</span>`;

        // --- BOTONES DE INTERACCIÓN ---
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

        // --- VISUAL (IMAGEN O PDF) ---
        let visual = data.tipo === 'imagen'
            ? `<img src="${data.archivo}" class="card-image-preview">`
            : `<div style="text-align:center; padding:20px; background:#f8f9fa;"><i class="fas fa-file-pdf" style="font-size:3rem; color:#dc3545;"></i></div>`;

        // --- ACCIONES (WHATSAPP / DESCARGAR) ---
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

        // --- HTML FINAL DE LA TARJETA ---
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