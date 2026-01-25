import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import { getFirestore, collection, addDoc, getDocs, orderBy, query, deleteDoc, doc, updateDoc, increment, setDoc, getDoc, where, onSnapshot } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";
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

const CAT_TIENDA = ['Tecnologia', 'Papeleria', 'Tutorias', 'Comida', 'Servicios', 'Otros'];
const CAT_FORO = ['Perdidos', 'Programacion', 'Calculo', 'Redes', 'General', 'Libros'];

let modoActual = 'tienda';
let todosLosPosts = [];
let datosUsuario = null;
let postActualId = null;

onAuthStateChanged(auth, (user) => {
    if (!user) window.location.href = "index.html";
    else { cargarDatosUsuario(user.email); inicializarModo('tienda'); }
});

function cargarDatosUsuario(email) {
    const docRef = doc(db, "usuarios", email);
    onSnapshot(docRef, async (docSnap) => {
        if (docSnap.exists()) datosUsuario = docSnap.data();
        else { datosUsuario = { rol: 'free', fechaRegistro: new Date() }; await setDoc(docRef, datosUsuario); }

        const navProfile = document.getElementById('userProfileDisplay');
        if (navProfile) {
            navProfile.style.display = 'flex';
            document.getElementById('userName').innerText = email.split('@')[0];
            document.getElementById('userAvatar').innerText = email.charAt(0).toUpperCase();

            const av = document.getElementById('userAvatar');
            if (datosUsuario.rol === 'admin') av.style.backgroundColor = '#ff9800';
            else if (datosUsuario.rol === 'premium') av.style.backgroundColor = '#6200ea';
            else av.style.backgroundColor = '#6f42c1';

            const badge = document.getElementById('userRankBadge');
            if (datosUsuario.rol === 'admin') { badge.innerText = "👑 ADMIN"; badge.className = "rank-badge rank-admin"; mostrarPanelAdmin(); }
            else if (datosUsuario.rol === 'premium') { badge.innerText = "🌟 PREMIUM"; badge.className = "rank-badge rank-premium"; ocultarPanelAdmin(); }
            else { badge.innerText = "GRATIS"; badge.className = "rank-badge rank-free"; ocultarPanelAdmin(); }
        }
    });
}

function renderizarPosts(lista, filtro, busqueda) {
    const container = document.getElementById('postsContainer');
    if (!container) return;
    const categoriasValidas = modoActual === 'tienda' ? CAT_TIENDA : CAT_FORO;
    container.innerHTML = "";

    lista.forEach(item => {
        const data = item.data;
        if (!categoriasValidas.includes(data.categoria)) return;
        if (filtro !== 'Todos' && data.categoria !== filtro) return;
        if (busqueda && !data.titulo.toLowerCase().includes(busqueda) && !data.descripcion.toLowerCase().includes(busqueda)) return;

        const puntos = item.reputacion || 0;
        let badgeHtml = '';

        if (modoActual === 'tienda') {
            let color = '#f0ad4e'; let txt = 'Buena';
            if (puntos === 0) { color = '#bbb'; txt = 'Nuevo'; }
            if (puntos > 10) { color = '#00c853'; txt = 'Excelente'; }
            badgeHtml = `<div class="eneba-badge"><i class="fas fa-star" style="color:${color}"></i><span class="eneba-score">${puntos}</span><span class="eneba-label">${txt}</span></div>`;
        } else {
            badgeHtml = `<span style="font-size:0.8rem; color:#888;">Alumno</span>`;
        }

        let visual = (data.archivo && data.archivo.length > 5) ?
            (data.tipo === 'imagen' ? `<img src="${data.archivo}" class="card-image-preview">` : `<div style="padding:20px; text-align:center; background:#f8f9fa;"><i class="fas fa-file-pdf fa-3x" style="color:#d32f2f"></i></div>`) : '';

        let accion = '';
        let num = (data.telefono || '').replace(/\D/g, '').replace(/^0+/, '');

        if (modoActual === 'tienda') {
            accion = data.precio > 0
                ? `<a href="https://wa.me/593${num}?text=Hola, vi en StudyLink: ${data.titulo}" target="_blank" class="btn-whatsapp">Comprar en WhatsApp</a>`
                : `<a href="${data.archivo}" target="_blank" class="btn-download">Descargar</a>`;
        } else {
            if (data.categoria === 'Perdidos') {
                accion = `<a href="https://wa.me/${num}?text=Encontré tu ${data.titulo}" target="_blank" class="btn-claim">¡ES MÍO! (Reclamar)</a>`;
            } else {
                accion = `<button onclick="abrirDetallePost('${item.id}')" class="btn-reply">Ver Respuestas / Responder</button>`;
            }
        }

        const esMio = auth.currentUser?.email === data.usuario;

        let btnVote = '';
        if (modoActual === 'tienda' && !esMio) {
            btnVote = `<button onclick="darLike('${item.id}')" class="btn-vote" title="Recomendar Vendedor">+1</button>`;
        }

        const btnBorrar = esMio ? `<button class="btn-delete" onclick="eliminarPost('${item.id}')"><i class="fas fa-trash-alt"></i></button>` : '';

        container.innerHTML += `
            <div class="card">
                <div style="display:flex; justify-content:space-between; margin-bottom:10px;">
                    <span class="badge ${data.categoria}">${modoActual === 'tienda' && data.precio > 0 ? '$' + data.precio : data.categoria}</span>
                    ${btnBorrar}
                </div>
                <h3>${data.titulo}</h3>
                <p style="font-size:0.9rem; color:#555;">${data.descripcion}</p>
                ${visual}
                
                <div class="reputation-box" style="margin-top:auto;">
                    <div>
                        <span class="rep-user">${data.usuario.split('@')[0]}</span>
                        ${badgeHtml}
                    </div>
                    <div style="display:flex; align-items:center; gap:5px;">
                        ${btnVote}
                    </div>
                </div>
                <div style="margin-top:15px;">${accion}</div>
            </div>`;
    });
    if (!container.innerHTML) container.innerHTML = "<p style='text-align:center; color:#999; grid-column:1/-1;'>No hay resultados.</p>";
}

// --- VISOR DE DETALLE Y RESPUESTAS (CON BOTÓN DE ELIMINAR) ---
window.abrirDetallePost = async function (id) {
    postActualId = id;
    const modal = document.getElementById('modalDetalle');
    const contenido = document.getElementById('detalleContenido');

    const postItem = todosLosPosts.find(p => p.id === id);
    if (!postItem) return;
    const p = postItem.data; // Datos de la Pregunta (Dueño)

    let imgHtml = (p.archivo && p.archivo.length > 5) ? `<img src="${p.archivo}" style="max-width:100%; border-radius:8px; margin-top:10px;">` : '';

    contenido.innerHTML = `
        <div class="detail-question">
            <span class="badge ${p.categoria}">${p.categoria}</span>
            <h2>${p.titulo}</h2>
            <div class="detail-meta">
                <span>Por: <b>${p.usuario.split('@')[0]}</b></span> • <span>${p.fecha.toDate().toLocaleDateString()}</span>
            </div>
            <div class="detail-desc">${p.descripcion}</div>
            ${imgHtml}
        </div>
    `;

    modal.classList.add('active');

    const q = query(collection(db, "comentarios"), where("post_id", "==", id));

    onSnapshot(q, (snapshot) => {
        const lista = document.getElementById('listaRespuestas');
        lista.innerHTML = "";

        let comentarios = [];
        snapshot.forEach(doc => {
            comentarios.push({ id: doc.id, ...doc.data() });
        });

        comentarios.sort((a, b) => a.fecha.seconds - b.fecha.seconds);

        // --- LÓGICA DE PERMISOS PARA BORRAR ---
        const miEmail = auth.currentUser.email;
        const miUser = miEmail.split('@')[0];
        const soyAdmin = datosUsuario && datosUsuario.rol === 'admin';
        const soyDueñoPost = miEmail === p.usuario; // El que hizo la pregunta

        comentarios.forEach(r => {
            const likes = r.likes || 0;
            const soyAutorRespuesta = miUser === r.autor; // El que escribió la respuesta

            // ¿Mostrar botón borrar?
            let btnEliminar = '';
            if (soyAdmin || soyDueñoPost || soyAutorRespuesta) {
                btnEliminar = `<span class="delete-answer" onclick="eliminarComentario('${r.id}')" title="Borrar respuesta">&times;</span>`;
            }

            lista.innerHTML += `
                <div class="answer-card" style="position:relative;">
                    ${btnEliminar}
                    <div class="answer-header">
                        <span>${r.autor}</span> 
                        <span>${r.fecha.toDate().toLocaleDateString()}</span>
                    </div>
                    <div class="answer-body">${r.texto}</div>
                    
                    <div style="margin-top:10px; text-align:right;">
                        <button onclick="darGraciasRespuesta('${r.id}')" class="btn-thanks">
                            ❤️ Gracias <span>${likes}</span>
                        </button>
                    </div>
                </div>
            `;
        });

        if (comentarios.length === 0) lista.innerHTML = "<p style='text-align:center; color:#999; margin-top:20px;'>Nadie ha respondido aún. ¡Sé el primero!</p>";
    });
}

// --- NUEVA FUNCIÓN: BORRAR COMENTARIO ---
window.eliminarComentario = async function (id) {
    if (!confirm("¿Quieres eliminar esta respuesta?")) return;
    try {
        await deleteDoc(doc(db, "comentarios", id));
        // No hace falta recargar, el onSnapshot lo borra de la pantalla solito
    } catch (e) {
        console.error(e);
        alert("Error al eliminar.");
    }
}

window.darGraciasRespuesta = async function (idComentario) {
    if (localStorage.getItem(`gracias_${idComentario}`)) return alert("Ya agradeciste esta respuesta.");
    try {
        await updateDoc(doc(db, "comentarios", idComentario), { likes: increment(1) });
        localStorage.setItem(`gracias_${idComentario}`, "true");
    } catch (e) { console.error(e); }
}

window.cerrarDetalle = function () {
    document.getElementById('modalDetalle').classList.remove('active');
}

window.enviarRespuesta = async function () {
    if (!postActualId) return alert("Error: No se identificó el post.");
    const input = document.getElementById('inputRespuesta');
    const texto = input.value.trim();
    if (!texto) return;

    try {
        await addDoc(collection(db, "comentarios"), {
            post_id: postActualId,
            texto: texto,
            autor: auth.currentUser.email.split('@')[0],
            fecha: new Date(),
            likes: 0
        });
        input.value = "";
    } catch (e) { console.error(e); alert("No se pudo enviar."); }
}

// --- FUNCIONES RESTANTES ---
window.cambiarModo = function (modo) {
    modoActual = modo;
    document.getElementById('tabTienda').className = modo === 'tienda' ? 'tab-btn active' : 'tab-btn';
    document.getElementById('tabForo').className = modo === 'foro' ? 'tab-btn active' : 'tab-btn';

    const esTienda = modo === 'tienda';
    document.getElementById('camposVenta').style.display = esTienda ? 'grid' : 'none';
    document.getElementById('heroStore').style.display = esTienda ? 'block' : 'none';
    document.getElementById('tituloMuro').innerText = esTienda ? "📦 Mercado Estudiantil" : "💬 Foro Académico";
    document.getElementById('tituloFormulario').innerText = esTienda ? "🚀 Vender" : "❓ Preguntar";

    const container = document.getElementById('postsContainer');
    if (esTienda) container.classList.add('store-layout'); else container.classList.remove('store-layout');

    const cats = esTienda ? CAT_TIENDA : CAT_FORO;
    document.getElementById('categoriaApunte').innerHTML = `<option value="" disabled selected>Categoría</option>` + cats.map(c => `<option value="${c}">${c}</option>`).join('');
    document.getElementById('contenedorFiltros').innerHTML = `<button class="filter-btn active" onclick="filtrar('Todos')">Todo</button>` + cats.map(c => `<button class="filter-btn" onclick="filtrar('${c}')">${c}</button>`).join('');

    cargarAportes('Todos');
}
function inicializarModo(m) { window.cambiarModo(m); }

async function cargarAportes(filtro) {
    const q = query(collection(db, "aportes"), orderBy("fecha", "desc"));
    const snapshot = await getDocs(q);
    todosLosPosts = [];
    const reputacion = {};

    snapshot.forEach(d => {
        const data = d.data();
        if (data.usuario && data.categoria !== 'Perdidos')
            reputacion[data.usuario] = (reputacion[data.usuario] || 0) + (data.likes || 0);
        todosLosPosts.push({ id: d.id, data: data, reputacion: reputacion[data.usuario] || 0 });
    });
    renderizarPosts(todosLosPosts, filtro, "");
}

document.getElementById('uploadForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = e.target.querySelector('button');
    const rol = datosUsuario ? datosUsuario.rol : 'free';
    const q = query(collection(db, "aportes"), where("usuario", "==", auth.currentUser.email));
    const snap = await getDocs(q);

    if (rol === 'free' && snap.size >= 3) return alert("⚠️ Límite Gratis Alcanzado.");

    btn.disabled = true; btn.innerText = "Publicando...";
    let url = "", tipo = "texto";
    const file = document.getElementById('fileInput').files[0];

    if (file) {
        const fd = new FormData(); fd.append('file', file); fd.append('upload_preset', CLOUDINARY_PRESET);
        const res = await fetch(CLOUDINARY_URL, { method: 'POST', body: fd });
        const d = await res.json();
        url = d.secure_url; tipo = file.type.startsWith('image/') ? 'imagen' : 'documento';
    }

    await addDoc(collection(db, "aportes"), {
        titulo: document.getElementById('tituloApunte').value,
        categoria: document.getElementById('categoriaApunte').value,
        descripcion: document.getElementById('descripcionApunte').value,
        precio: document.getElementById('precioApunte').value || 0,
        telefono: document.getElementById('telefonoContacto').value || '',
        archivo: url, tipo: tipo, fecha: new Date(), usuario: auth.currentUser.email, likes: 0
    });

    alert("Publicado!"); e.target.reset(); window.cerrarModal(); cargarAportes('Todos'); btn.disabled = false; btn.innerText = "Publicar";
});

window.filtrar = (c) => { document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active')); event.target.classList.add('active'); cargarAportes(c); }
window.buscarPosts = () => { renderizarPosts(todosLosPosts, document.querySelector('.filter-btn.active').innerText === 'Todo' ? 'Todos' : document.querySelector('.filter-btn.active').innerText, document.getElementById('searchInput').value.toLowerCase()); }
window.darLike = async (id) => {
    if (localStorage.getItem(`vote_${id}`)) return alert("Ya votaste.");
    await updateDoc(doc(db, "aportes", id), { likes: increment(1) });
    localStorage.setItem(`vote_${id}`, "true"); cargarAportes(document.querySelector('.filter-btn.active').innerText === 'Todo' ? 'Todos' : document.querySelector('.filter-btn.active').innerText);
}
window.eliminarPost = async (id) => { if (confirm("¿Borrar?")) { await deleteDoc(doc(db, "aportes", id)); cargarAportes('Todos'); } }
window.abrirModal = () => document.getElementById('modalOverlay').classList.add('active');
window.cerrarModal = () => document.getElementById('modalOverlay').classList.remove('active');
document.getElementById('btnAbrirModal').addEventListener('click', window.abrirModal);
document.getElementById('btnLogout').addEventListener('click', () => signOut(auth).then(() => window.location.href = "index.html"));
function mostrarPanelAdmin() { if (!document.querySelector('.btn-admin-float')) { const b = document.createElement('button'); b.innerText = "👑"; b.className = "btn-admin-float"; b.onclick = () => document.getElementById('modalAdmin').style.display = 'flex'; document.body.appendChild(b); } }
function ocultarPanelAdmin() { const b = document.querySelector('.btn-admin-float'); if (b) b.remove(); }