
const API_BASE = "https://portfolio-api-three-black.vercel.app/api/v1";

// Convierte la respuesta de la API a JSON.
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
        headers: {
          "Content-Type": "application/json"
        },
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
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(usuario)
      });

      const data = await revisarRespuesta(res);

      // La API devuelve userPublicData, no user.
      if (!data.token || !data.userPublicData) {
        throw new Error("La respuesta de la API no contiene los datos esperados.");
      }

      localStorage.setItem("authToken", data.token);
      localStorage.setItem("usuario", JSON.stringify(data.userPublicData));

      window.location.href = "home.html";

    } catch (error) {
      document.getElementById("mensaje").textContent = error.message;
      console.error(error);
    }
  });
}

// FUNCIONES DE SESIÓN
function obtenerToken() {
  return localStorage.getItem("authToken");
}

function obtenerUsuario() {
  const usuarioGuardado = localStorage.getItem("usuario");

  if (!usuarioGuardado || usuarioGuardado === "undefined") {
    return null;
  }

  try {
    return JSON.parse(usuarioGuardado);
  } catch (error) {
    return null;
  }
}

// Obtener el ID ITSON del usuario conectado.
function obtenerIdITSON() {
  const usuario = obtenerUsuario();

  if (!usuario || !usuario.itsonId) {
    throw new Error("No se encontró el ID ITSON del usuario.");
  }

  return usuario.itsonId;
}

// FUNCIONES DEL CRUD

// GET /projects
async function getProjectsByUser() {
  const token = obtenerToken();

  const res = await fetch(`${API_BASE}/projects`, {
    headers: {
      "auth-token": token
    }
  });

  return revisarRespuesta(res);
}

// GET /publicProjects/:itsonId
async function getPublicProjects() {
  const itsonId = obtenerIdITSON();

  const res = await fetch(
    `${API_BASE}/publicProjects/${encodeURIComponent(itsonId)}`
  );

  return revisarRespuesta(res);
}

// GET /projects/:projectId
async function getProjectById(id) {
  const token = obtenerToken();

  const res = await fetch(`${API_BASE}/projects/${id}`, {
    headers: {
      "auth-token": token
    }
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
    headers: {
      "auth-token": token
    }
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

  // Verificar sesión.
  if (!obtenerToken() || !obtenerUsuario()) {
    localStorage.removeItem("authToken");
    localStorage.removeItem("usuario");
    window.location.href = "index.html";
  } else {
    cargarProyectos();
  }

  // MOSTRAR PROYECTOS DEL BACKOFFICE
  async function cargarProyectos() {
    try {
      const data = await getProjectsByUser();

      const proyectos = Array.isArray(data)
        ? data
        : (data.projects || data.data || []);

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
          (Array.isArray(proyecto.technologies)
            ? proyecto.technologies.join(", ")
            : "");

        const repositorio = document.createElement("p");
        repositorio.textContent =
          "Repositorio: " + (proyecto.repository || "No indicado");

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

        tarjeta.append(
          nombre,
          descripcion,
          tecnologias,
          repositorio,
          botones
        );

        lista.appendChild(tarjeta);
      });

    } catch (error) {
      mensaje.textContent = error.message;

      if (
        error.message.toLowerCase().includes("token") ||
        error.message.toLowerCase().includes("unauthorized")
      ) {
        localStorage.removeItem("authToken");
        localStorage.removeItem("usuario");
        window.location.href = "index.html";
      }
    }
  }

  // CONSULTAR PROYECTOS PÚBLICOS DEL USUARIO CONECTADO
  async function cargarProyectosPublicos() {
    try {
      const data = await getPublicProjects();
      console.log("Proyectos públicos:", data);
      return data;

    } catch (error) {
      console.error("Error al obtener proyectos públicos:", error);
      throw error;
    }
  }

  // EDITAR PROYECTO
  async function prepararEdicion(id) {
    try {
      const respuesta = await getProjectById(id);

      const proyecto =
        respuesta.project || respuesta.data || respuesta;

      proyectoEditando = id;

      document.getElementById("title").value =
        proyecto.title || "";

      document.getElementById("description").value =
        proyecto.description || "";

      document.getElementById("technologies").value =
        Array.isArray(proyecto.technologies)
          ? proyecto.technologies.join(", ")
          : "";

      document.getElementById("repository").value =
        proyecto.repository || "";

      tituloFormulario.textContent = "Actualizar proyecto";
      btnGuardar.textContent = "Guardar cambios";
      btnCancelar.classList.remove("oculto");

      window.scrollTo(0, 0);

    } catch (error) {
      mensaje.textContent = error.message;
    }
  }

  // CREAR O ACTUALIZAR PROYECTO
  formProyecto.addEventListener("submit", async function(event) {
    event.preventDefault();

    const tecnologias = document.getElementById("technologies").value
      .split(",")
      .map(function(tecnologia) {
        return tecnologia.trim();
      })
      .filter(function(tecnologia) {
        return tecnologia !== "";
      });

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

  // ELIMINAR PROYECTO
  async function eliminarProyecto(id) {
    if (!id || !confirm("¿Seguro que deseas eliminar este proyecto?")) {
      return;
    }

    try {
      await deleteProject(id);

      mensaje.textContent = "Proyecto eliminado correctamente.";

      await cargarProyectos();

    } catch (error) {
      mensaje.textContent = error.message;
    }
  }

  // CANCELAR EDICIÓN
  function cancelarEdicion() {
    proyectoEditando = null;

    tituloFormulario.textContent = "Agregar proyecto";
    btnGuardar.textContent = "Agregar proyecto";

    btnCancelar.classList.add("oculto");
    formProyecto.reset();
  }

  btnCancelar.addEventListener("click", cancelarEdicion);

  // CERRAR SESIÓN
  const btnCerrarSesion = document.getElementById("btnCerrarSesion");

  if (btnCerrarSesion) {
    btnCerrarSesion.addEventListener("click", function() {
      localStorage.removeItem("authToken");
      localStorage.removeItem("usuario");

      window.location.href = "index.html";
    });
  }
}
