const API_BASE = "https://portfolio-api-three-black.vercel.app/api/v1";

// Convierte la respuesta de la API a JSON y muestra errores.
async function revisarRespuesta(res) {
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.message || "Ocurrió un error con la solicitud");
  }
  return data;
}

// REGISTRO
const formRegistro = document.getElementById("formRegistro");

if (formRegistro) {
  formRegistro.addEventListener("submit", async function(event) {
    event.preventDefault();

    const usuario = {
      name: document.getElementById("name").value.trim(),
      email: document.getElementById("email").value.trim(),
      itsonId: document.getElementById("itsonId").value.trim(),
      password: document.getElementById("password").value
    };

    try {
      const res = await fetch(`${API_BASE}/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(usuario)
      });
      await revisarRespuesta(res);
      alert("Usuario registrado correctamente. Ahora inicia sesión.");
      window.location.href = "index.html";
    } catch (error) {
      document.getElementById("mensaje").textContent = error.message;
    }
  });
}

// LOGIN
const formLogin = document.getElementById("formLogin");

if (formLogin) {
  formLogin.addEventListener("submit", async function(event) {
    event.preventDefault();

    const usuario = {
      email: document.getElementById("email").value.trim(),
      password: document.getElementById("password").value
    };

    try {
      const res = await fetch(`${API_BASE}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(usuario)
      });
      const data = await revisarRespuesta(res);

      localStorage.setItem("authToken", data.token);
      localStorage.setItem("usuario", JSON.stringify(data.user));
      window.location.href = "home.html";
    } catch (error) {
      document.getElementById("mensaje").textContent = error.message;
    }
  });
}

// FUNCIONES DEL CRUD
function obtenerToken() {
  return localStorage.getItem("authToken");
}

function obtenerUsuario() {
  return JSON.parse(localStorage.getItem("usuario") || "null");
}

// GET /projects
async function getProjectsByUser() {
  const token = obtenerToken();
  const res = await fetch(`${API_BASE}/projects`, {
    headers: { "auth-token": token }
  });
  return revisarRespuesta(res);
}

// GET /projects/:projectId
async function getProjectById(id) {
  const token = obtenerToken();
  const res = await fetch(`${API_BASE}/projects/${id}`, {
    headers: { "auth-token": token }
  });
  return revisarRespuesta(res);
}

// POST /projects
async function createProject(project) {
  const token = obtenerToken();
  const res = await fetch(`${API_BASE}/projects`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "auth-token": token
    },
    body: JSON.stringify(project)
  });
  return revisarRespuesta(res);
}

// PUT /projects/:projectId
async function updateProject(projectId, updates) {
  const token = obtenerToken();
  const res = await fetch(`${API_BASE}/projects/${projectId}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      "auth-token": token
    },
    body: JSON.stringify(updates)
  });
  return revisarRespuesta(res);
}

// DELETE /projects/:projectId
async function deleteProject(projectId) {
  const token = obtenerToken();
  const res = await fetch(`${API_BASE}/projects/${projectId}`, {
    method: "DELETE",
    headers: { "auth-token": token }
  });
  return revisarRespuesta(res);
}

// HOME
const formProyecto = document.getElementById("formProyecto");

if (formProyecto) {
  const lista = document.getElementById("listaProyectos");
  const mensaje = document.getElementById("mensaje");
  const btnGuardar = document.getElementById("btnGuardar");
  const btnCancelar = document.getElementById("btnCancelar");
  const tituloFormulario = document.getElementById("tituloFormulario");
  let proyectoEditando = null;

  // Si no hay token, no se permite entrar al Home.
  if (!obtenerToken()) {
    window.location.href = "index.html";
  } else {
    cargarProyectos();
  }

  // Mostrar proyectos obtenidos de la API.
  async function cargarProyectos() {
    try {
      const data = await getProjectsByUser();
      const proyectos = Array.isArray(data) ? data : (data.projects || data.data || []);
      lista.innerHTML = "";

      if (proyectos.length === 0) {
        lista.textContent = "Todavía no tienes proyectos registrados.";
        return;
      }

      proyectos.forEach(function(proyecto) {
        const tarjeta = document.createElement("article");
        tarjeta.className = "proyecto";

        const nombre = document.createElement("h3");
        nombre.textContent = proyecto.title || "Sin título";

        const descripcion = document.createElement("p");
        descripcion.textContent = proyecto.description || "";

        const tecnologias = document.createElement("p");
        tecnologias.textContent = "Tecnologías: " +
          (Array.isArray(proyecto.technologies) ? proyecto.technologies.join(", ") : "");

        const repositorio = document.createElement("p");
        repositorio.textContent = "Repositorio: " + (proyecto.repository || "No indicado");

        const botones = document.createElement("div");
        botones.className = "acciones";

        const editar = document.createElement("button");
        editar.type = "button";
        editar.textContent = "Actualizar";
        editar.addEventListener("click", function() {
          prepararEdicion(proyecto._id || proyecto.id);
        });

        const eliminar = document.createElement("button");
        eliminar.type = "button";
        eliminar.textContent = "Eliminar";
        eliminar.className = "secundario";
        eliminar.addEventListener("click", function() {
          eliminarProyecto(proyecto._id || proyecto.id);
        });

        botones.append(editar, eliminar);
        tarjeta.append(nombre, descripcion, tecnologias, repositorio, botones);
        lista.appendChild(tarjeta);
      });
    } catch (error) {
      mensaje.textContent = error.message;
      if (error.message.toLowerCase().includes("token") ||
          error.message.toLowerCase().includes("unauthorized")) {
        localStorage.removeItem("authToken");
        localStorage.removeItem("usuario");
        window.location.href = "index.html";
      }
    }
  }

  // Cargar los datos de un proyecto para modificarlo.
  async function prepararEdicion(id) {
    try {
      const respuesta = await getProjectById(id);
      const proyecto = respuesta.project || respuesta.data || respuesta;

      proyectoEditando = id;
      document.getElementById("title").value = proyecto.title || "";
      document.getElementById("description").value = proyecto.description || "";
      document.getElementById("technologies").value =
        Array.isArray(proyecto.technologies) ? proyecto.technologies.join(", ") : "";
      document.getElementById("repository").value = proyecto.repository || "";

      tituloFormulario.textContent = "Actualizar proyecto";
      btnGuardar.textContent = "Guardar cambios";
      btnCancelar.classList.remove("oculto");
      window.scrollTo(0, 0);
    } catch (error) {
      mensaje.textContent = error.message;
    }
  }

  // Crear o actualizar dependiendo de si hay un proyecto seleccionado.
  formProyecto.addEventListener("submit", async function(event) {
    event.preventDefault();

    const usuario = obtenerUsuario();
    const tecnologias = document.getElementById("technologies").value
      .split(",")
      .map(function(tecnologia) { return tecnologia.trim(); })
      .filter(function(tecnologia) { return tecnologia !== ""; });

    const proyecto = {
      title: document.getElementById("title").value.trim(),
      description: document.getElementById("description").value.trim(),
      technologies: tecnologias,
      repository: document.getElementById("repository").value.trim(),
      images: []
    };

    try {
      if (proyectoEditando) {
        await updateProject(proyectoEditando, proyecto);
        mensaje.textContent = "Proyecto actualizado correctamente.";
      } else {
        if (!usuario || !usuario.id) {
          throw new Error("No se encontró el usuario de la sesión. Inicia sesión nuevamente.");
        }
        proyecto.userId = usuario.id;
        await createProject(proyecto);
        mensaje.textContent = "Proyecto agregado correctamente.";
      }

      formProyecto.reset();
      cancelarEdicion();
      await cargarProyectos();
    } catch (error) {
      mensaje.textContent = error.message;
    }
  });

  async function eliminarProyecto(id) {
    if (!id || !confirm("¿Seguro que deseas eliminar este proyecto?")) return;

    try {
      await deleteProject(id);
      mensaje.textContent = "Proyecto eliminado correctamente.";
      await cargarProyectos();
    } catch (error) {
      mensaje.textContent = error.message;
    }
  }

  function cancelarEdicion() {
    proyectoEditando = null;
    tituloFormulario.textContent = "Agregar proyecto";
    btnGuardar.textContent = "Agregar proyecto";
    btnCancelar.classList.add("oculto");
    formProyecto.reset();
  }

  btnCancelar.addEventListener("click", cancelarEdicion);

  // CERRAR SESIÓN
  document.getElementById("btnCerrarSesion").addEventListener("click", function() {
    localStorage.removeItem("authToken");
    localStorage.removeItem("usuario");
    window.location.href = "index.html";
  });
}
