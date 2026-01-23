import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import { getFirestore, collection, addDoc, getDocs, orderBy, query, deleteDoc, doc, updateDoc, increment } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";
import { getAuth, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";

// --- CONFIGURACIÓN ---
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

onAuthStateChanged(auth, (user) => {
    if (!user) window.location.href = "index.html";
    else inicializarModo('tienda');
});

window.cambiarModo = function (modo) {
    modoActual = modo;
    document.getElementById('tabTienda').className = modo === 'tienda' ? 'tab-btn active' : 'tab-btn';
    document.getElementById('tabForo').className = modo === 'foro' ? 'tab-btn active' : 'tab-btn';

    const camposVenta = document.getElementById('camposVenta');
    const banner = document.getElementById('bannerSeguridad');
    const tituloForm = document.getElementById('tituloFormulario');
    const tituloMuro = document.getElementById('tituloMuro');
    const selectCat = document.getElementById('categoriaApunte');
    const filtrosDiv = document.getElementById('contenedorFiltros');

    if (modo === 'tienda') {
        camposVenta.style.display = 'grid';
        banner.style.display = 'flex';
        tituloForm.innerText = "🚀 Publicar Producto";
        tituloMuro.innerText = "📦 Mercado Estudiantil";
        selectCat.innerHTML = `<option value="" disabled selected>Categoría</option>` + CAT_TIENDA.map(c => `<option value="${c}">${c}</option>`).join('');
        filtrosDiv.innerHTML = `<button class="filter-btn active" onclick="filtrar('Todos')">Todo</button>` + CAT_TIENDA.map(c => `<button class="filter-btn" onclick="filtrar('${c}')">${c}</button>`).join('');
    } else {
        camposVenta.style.display = 'none';
        banner.style.display = 'none';
        tituloForm.innerText = "❓ Publicar Duda o Aporte";
        tituloMuro.innerText = "💬 Foro Académico";
        selectCat.innerHTML = `<option value="" disabled selected>Tema</option>` + CAT_FORO.map(c => `<option value="${c}">${c === 'Perdidos' ? '🚨 OBJETOS PERDIDOS' : c}</option>`).join('');
        filtrosDiv.innerHTML = `<button class="filter-btn active" onclick="filtrar('Todos')">Todo</button>` + CAT_FORO.map(c => `<button class="filter-btn" onclick="filtrar('${c}')">${c === 'Perdidos' ? '🚨 Perdidos' : c}</button>`).join('');
    }
    cargarAportes('Todos');
}

function inicializarModo(modo) { window.cambiarModo(modo); }

// --- SUBIR ---
const uploadForm = document.getElementById('uploadForm');
if (uploadForm) {
    uploadForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const btn = uploadForm.querySelector('button');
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
            cargarAportes('Todos');
        } catch (error) {
            console.error(error);
            alert("Error al subir");
        } finally {
            btn.disabled = false;
            btn.innerText = "Publicar";
        }
    });
}

// --- FUNCIÓN DE INTERACCIÓN (LIKE / ESTRELLA) ---
window.darLike = async function (idDoc, tipo) {
    const yaVoto = localStorage.getItem(`voto_${idDoc}`);
    if (yaVoto) {
        alert(tipo === 'star' ? "Ya calificaste a este vendedor ⭐" : "Ya diste like a este aporte ❤️");
        return;
    }

    try {
        const docRef = doc(db, "aportes", idDoc);
        await updateDoc(docRef, { likes: increment(1) });

        localStorage.setItem(`voto_${idDoc}`, "true");
        // Recargar vista actual
        const filtroActivo = document.querySelector('.filter-btn.active').innerText;
        cargarAportes(filtroActivo === 'Todo' ? 'Todos' : filtroActivo);

    } catch (error) { console.error(error); }
}


// --- CARGAR POSTS (LÓGICA MAESTRA) ---
async function cargarAportes(filtro) {
    const container = document.getElementById('postsContainer');
    container.innerHTML = "<p>Cargando...</p>";

    const categoriasValidas = modoActual === 'tienda' ? CAT_TIENDA : CAT_FORO;
    const q = query(collection(db, "aportes"), orderBy("fecha", "desc"));
    const snapshot = await getDocs(q);

    // CALCULAR REPUTACIÓN
    const reputacionUsuario = {};
    const docsProcesados = [];

    snapshot.forEach(docSnap => {
        const d = docSnap.data();
        // Solo sumamos reputación si NO es objetos perdidos (ahí no hay likes)
        if (d.usuario && d.categoria !== 'Perdidos') {
            reputacionUsuario[d.usuario] = (reputacionUsuario[d.usuario] || 0) + (d.likes || 0);
        }
        docsProcesados.push({ id: docSnap.id, data: d });
    });

    container.innerHTML = "";
    let hayPosts = false;

    docsProcesados.forEach((item) => {
        const data = item.data;
        const totalVotos = data.likes || 0;

        if (!categoriasValidas.includes(data.categoria)) return;
        if (filtro !== 'Todos' && data.categoria !== filtro) return;

        hayPosts = true;

        // --- 1. DEFINIR MEDALLAS O CERTIFICACIÓN SEGÚN MODO ---
        let statusBadge = '';
        let puntos = reputacionUsuario[data.usuario] || 0;

        if (modoActual === 'tienda') {
            // Lógica Amazon: Si tiene más de 5 estrellas en total -> VERIFICADO
            if (puntos >= 5) {
                statusBadge = `<span class="verified-badge" title="Vendedor con buenas calificaciones">✅ Verificado</span>`;
            }
        } else {
            // Lógica Foro: Medallas
            if (puntos >= 10) statusBadge = `<span class="user-medal" title="Usuario Legendario">🏆</span>`;
            else if (puntos >= 3) statusBadge = `<span class="user-medal" title="Usuario Colaborador">🥈</span>`;
        }

        // --- 2. DEFINIR BOTÓN DE ACCIÓN (Like vs Estrella vs Nada) ---
        let btnInteraccion = '';
        const esMio = auth.currentUser && auth.currentUser.email === data.usuario;

        if (data.categoria === 'Perdidos') {
            // EN PERDIDOS NO HAY LIKES
            btnInteraccion = '';
        } else if (!esMio) {
            if (modoActual === 'tienda') {
                // EN TIENDA ES ESTRELLA
                btnInteraccion = `
                <button onclick="darLike('${item.id}', 'star')" class="btn-star" title="Recomendar Vendedor">
                    ⭐ <span style="font-size:0.8rem">${totalVotos}</span>
                </button>`;
            } else {
                // EN FORO ES CORAZÓN
                btnInteraccion = `
                <button onclick="darLike('${item.id}', 'like')" class="btn-like" title="Gracias / Útil">
                    ❤️ <span style="font-size:0.8rem">${totalVotos}</span>
                </button>`;
            }
        } else {
            // SI ES MIO, SOLO VEO EL CONTADOR
            let icono = modoActual === 'tienda' ? '⭐' : '❤️';
            btnInteraccion = `<span style="font-size:0.9rem; color:#888;">${icono} ${totalVotos}</span>`;
        }


        // --- 3. RENDERIZADO VISUAL ---
        let visual = data.tipo === 'imagen'
            ? `<img src="${data.archivo}" class="card-image-preview">`
            : `<div style="text-align:center; padding:20px; background:#f8f9fa;"><i class="fas fa-file-pdf" style="font-size:3rem; color:#dc3545;"></i></div>`;

        let accion = '';
        let etiqueta = '';
        let num = (data.telefono || '').replace(/\D/g, '').replace(/^0+/, '');

        if (modoActual === 'tienda') {
            etiqueta = data.precio > 0 ? `<span class="badge-price">$${data.precio}</span>` : `<span class="badge-free">GRATIS</span>`;
            accion = data.precio > 0
                ? `<a href="https://wa.me/593${num}?text=Me interesa ${data.titulo}" target="_blank" style="background:#25D366; color:white;"><i class="fab fa-whatsapp"></i> Comprar</a>`
                : `<a href="${data.archivo}" target="_blank" style="background:#007bff; color:white;">Descargar</a>`;
        } else {
            etiqueta = `<span class="badge ${data.categoria}">${data.categoria}</span>`;
            if (data.categoria === 'Perdidos') {
                accion = `<a href="https://wa.me/${num}?text=Encontraste mi ${data.titulo}" target="_blank" style="background:#d32f2f; color:white;"><i class="fas fa-exclamation-circle"></i> ¡Es mío!</a>`;
            } else {
                accion = `
                    <a href="${data.archivo}" target="_blank" style="background:#f0f7ff; color:#007bff; border:1px solid #007bff;">${data.tipo === 'imagen' ? '🔍 Ver Zoom' : '📄 Leer PDF'}</a>
                    <a href="https://wa.me/?text=Ayuda con ${data.titulo}: ${window.location.href}" target="_blank" style="margin-top:5px; background:#6f42c1; color:white;"><i class="fab fa-whatsapp"></i> Compartir</a>`;
            }
        }

        const btnBorrar = esMio ? `<button class="btn-delete" onclick="eliminarPost('${item.id}')"><i class="fas fa-trash-alt"></i></button>` : '';
        const nombreUsuario = data.usuario.split('@')[0];

        container.innerHTML += `
            <div class="card">
                <div style="display:flex; justify-content:space-between; align-items:center;">
                    <div>${etiqueta}</div>
                    <div style="display:flex; gap:10px; align-items:center;">
                        ${btnInteraccion} ${btnBorrar}
                    </div>
                </div>
                <h3>${data.titulo}</h3>
                <p>${data.descripcion}</p>
                ${visual}
                <div class="card-actions" style="margin-top:10px;">${accion}</div>
                <small style="display:flex; align-items:center; margin-top:10px; color:#999;">
                    Usuario: <strong>${nombreUsuario}</strong> ${statusBadge} </small>
            </div>
        `;
    });

    if (!hayPosts) container.innerHTML = "<p style='text-align:center; color:#999;'>No hay nada publicado en esta sección.</p>";
}

window.eliminarPost = async (id) => { if (confirm("¿Borrar?")) { await deleteDoc(doc(db, "aportes", id)); cargarAportes('Todos'); } }
window.filtrar = (cat) => { document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active')); event.target.classList.add('active'); cargarAportes(cat); }
document.getElementById('btnLogout').addEventListener('click', () => { signOut(auth).then(() => window.location.href = "index.html"); });