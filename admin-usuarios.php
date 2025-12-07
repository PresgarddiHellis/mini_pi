<?php include('backend/conexion.php'); ?>
<!doctype html>
<html lang="es">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width,initial-scale=1" />
    <title>Gestión de Usuarios — Mini PI</title>
    <link rel="stylesheet" href="styles.css" />
  </head>
  <body class="dashboard-page">
    <header class="topbar">
      <div class="topbar-inner">
        <h2 id="top-title">Gestión de Usuarios</h2>
        <div class="top-actions">
          <button id="logoutBtn" class="btn btn-sm btn-secondary">Cerrar sesión</button>
        </div>
      </div>
    </header>

    <div class="container-lg" style="padding: 20px; max-width: 1400px; margin: 0 auto;">

      <!-- Sección: Crear Nuevo Usuario -->
      <div class="card card-primary shadow mb-4">
        <div class="card-header">
          <h5 class="card-title">➕ Crear Nuevo Usuario</h5>
        </div>
        <div class="card-body">
          <form id="formCrearUsuario" method="POST" class="row">
            <div class="col-6">
              <div class="form-group">
                <label class="form-label">Nombre Completo</label>
                <input type="text" name="nombre" id="nombre" class="form-control" placeholder="Juan Pérez" required>
                <small class="form-text">Nombre del usuario para identificación</small>
              </div>
            </div>

            <div class="col-6">
              <div class="form-group">
                <label class="form-label">Email</label>
                <input type="email" name="email" id="email" class="form-control" placeholder="usuario@empresa.com" required>
                <small class="form-text">Email único para login</small>
              </div>
            </div>

            <div class="col-6">
              <div class="form-group">
                <label class="form-label">Contraseña</label>
                <input type="password" name="contrasena" id="contrasena" class="form-control" placeholder="••••••••" required>
                <small class="form-text">Mínimo 6 caracteres</small>
              </div>
            </div>

            <div class="col-6">
              <div class="form-group">
                <label class="form-label">Rol</label>
                <select name="rol" id="rol" class="form-control" required>
                  <option value="">-- Seleccionar Rol --</option>
                  <option value="usuario">Usuario</option>
                  <option value="administrador">Administrador</option>
                </select>
              </div>
            </div>

            <div class="col-12">
              <div class="d-flex gap-2">
                <button type="submit" class="btn btn-success btn-lg">💾 Crear Usuario</button>
                <button type="reset" class="btn btn-secondary btn-lg">Limpiar</button>
              </div>
            </div>
          </form>
        </div>
      </div>

      <!-- Sección: Tabla de Usuarios -->
      <div class="card shadow">
        <div class="card-header">
          <h5 class="card-title">👥 Usuarios Registrados</h5>
          <small class="text-muted">Total de usuarios: <span id="totalUsuarios">0</span></small>
        </div>
        <div class="card-body">
          <div class="table-responsive">
            <table class="table table-striped table-hover">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Nombre</th>
                  <th>Email</th>
                  <th>Rol</th>
                  <th>Fecha Creación</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody id="tablaUsuarios">
                <tr>
                  <td colspan="6" class="text-center text-muted">
                    <div class="spinner"></div>
                    Cargando usuarios...
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>

    </div>

    <!-- Modal para editar usuario -->
    <div class="modal" id="modalEditar" style="display:none;">
      <div class="modal-dialog">
        <div class="modal-content">
          <div class="modal-header">
            <h5 class="modal-title">Editar Usuario</h5>
            <button class="btn-close" onclick="cerrarModalEditar()"></button>
          </div>
          <div class="modal-body">
            <form id="formEditarUsuario">
              <input type="hidden" id="editarId" name="id">
              
              <div class="form-group">
                <label class="form-label">Nombre</label>
                <input type="text" id="editarNombre" name="nombre" class="form-control" required>
              </div>

              <div class="form-group">
                <label class="form-label">Email</label>
                <input type="email" id="editarEmail" name="email" class="form-control" required>
              </div>

              <div class="form-group">
                <label class="form-label">Rol</label>
                <select id="editarRol" name="rol" class="form-control" required>
                  <option value="usuario">Usuario</option>
                  <option value="administrador">Administrador</option>
                </select>
              </div>

              <div class="alert alert-info">
                <strong>💡 Nota:</strong> No puedes cambiar la contraseña aquí. El usuario debe hacerlo desde su perfil.
              </div>
            </form>
          </div>
          <div class="modal-footer">
            <button class="btn btn-secondary" onclick="cerrarModalEditar()">Cancelar</button>
            <button class="btn btn-primary" onclick="guardarEdicionUsuario()">Guardar Cambios</button>
          </div>
        </div>
      </div>
    </div>

    <!-- Overlay para modal -->
    <div id="modalOverlay" style="display:none; position:fixed; top:0; left:0; right:0; bottom:0; background:rgba(0,0,0,0.5); z-index:9997;" onclick="cerrarModalEditar()"></div>

    <script src="api-client.js"></script>
    <script src="Inicio.js"></script>
    <script>
      // Cargar usuarios al iniciar
      document.addEventListener('DOMContentLoaded', function() {
        cargarUsuarios();

        // Formulario de crear usuario
        document.getElementById('formCrearUsuario').addEventListener('submit', function(e) {
          e.preventDefault();
          crearUsuario();
        });

        // Logout
        document.getElementById('logoutBtn').addEventListener('click', function() {
          if (confirm('¿Estás seguro que deseas cerrar sesión?')) {
            localStorage.clear();
            window.location.href = 'index.php';
          }
        });
      });

      async function cargarUsuarios() {
        try {
          const response = await fetch('backend/obtener-usuarios.php');
          const data = await response.json();

          if (data.success) {
            renderizarTabla(data.usuarios);
            document.getElementById('totalUsuarios').textContent = data.usuarios.length;
          } else {
            mostrarAlerta('Error al cargar usuarios', 'danger');
          }
        } catch (error) {
          console.error('Error:', error);
          mostrarAlerta('Error de conexión', 'danger');
        }
      }

      function renderizarTabla(usuarios) {
        const tbody = document.getElementById('tablaUsuarios');
        
        if (usuarios.length === 0) {
          tbody.innerHTML = '<tr><td colspan="6" class="text-center text-muted">No hay usuarios registrados</td></tr>';
          return;
        }

        tbody.innerHTML = usuarios.map(usuario => `
          <tr>
            <td><strong>#${usuario.id}</strong></td>
            <td>${usuario.nombre}</td>
            <td>${usuario.email}</td>
            <td>
              <span class="badge ${usuario.rol === 'administrador' ? 'badge-danger' : 'badge-info'}">
                ${usuario.rol.charAt(0).toUpperCase() + usuario.rol.slice(1)}
              </span>
            </td>
            <td><small class="text-muted">${new Date(usuario.fecha_creacion).toLocaleDateString('es-ES')}</small></td>
            <td>
              <div class="d-flex gap-2">
                <button class="btn btn-sm btn-primary" onclick="abrirModalEditar(${usuario.id}, '${usuario.nombre}', '${usuario.email}', '${usuario.rol}')">
                  ✏️ Editar
                </button>
                <button class="btn btn-sm btn-danger" onclick="eliminarUsuario(${usuario.id}, '${usuario.nombre}')">
                  🗑️ Eliminar
                </button>
              </div>
            </td>
          </tr>
        `).join('');
      }

      async function crearUsuario() {
        const nombre = document.getElementById('nombre').value.trim();
        const email = document.getElementById('email').value.trim();
        const contrasena = document.getElementById('contrasena').value;
        const rol = document.getElementById('rol').value;

        if (!nombre || !email || !contrasena || !rol) {
          mostrarAlerta('Por favor completa todos los campos', 'warning');
          return;
        }

        if (contrasena.length < 6) {
          mostrarAlerta('La contraseña debe tener al menos 6 caracteres', 'warning');
          return;
        }

        try {
          const response = await fetch('backend/registrar-usuario.php', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ nombre, email, contrasena, rol })
          });

          const data = await response.json();

          if (data.success) {
            mostrarAlerta(`✅ Usuario "${nombre}" creado exitosamente`, 'success');
            document.getElementById('formCrearUsuario').reset();
            cargarUsuarios();
          } else {
            mostrarAlerta(data.error || 'Error al crear usuario', 'danger');
          }
        } catch (error) {
          console.error('Error:', error);
          mostrarAlerta('Error de conexión', 'danger');
        }
      }

      function abrirModalEditar(id, nombre, email, rol) {
        document.getElementById('editarId').value = id;
        document.getElementById('editarNombre').value = nombre;
        document.getElementById('editarEmail').value = email;
        document.getElementById('editarRol').value = rol;
        
        document.getElementById('modalEditar').style.display = 'flex';
        document.getElementById('modalOverlay').style.display = 'block';
        document.getElementById('modalEditar').style.alignItems = 'center';
        document.getElementById('modalEditar').style.justifyContent = 'center';
      }

      function cerrarModalEditar() {
        document.getElementById('modalEditar').style.display = 'none';
        document.getElementById('modalOverlay').style.display = 'none';
      }

      async function guardarEdicionUsuario() {
        const id = document.getElementById('editarId').value;
        const nombre = document.getElementById('editarNombre').value.trim();
        const email = document.getElementById('editarEmail').value.trim();
        const rol = document.getElementById('editarRol').value;

        if (!nombre || !email || !rol) {
          mostrarAlerta('Por favor completa todos los campos', 'warning');
          return;
        }

        try {
          const response = await fetch('backend/editar-usuario.php', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ id, nombre, email, rol })
          });

          const data = await response.json();

          if (data.success) {
            mostrarAlerta('✅ Usuario actualizado exitosamente', 'success');
            cerrarModalEditar();
            cargarUsuarios();
          } else {
            mostrarAlerta(data.error || 'Error al actualizar usuario', 'danger');
          }
        } catch (error) {
          console.error('Error:', error);
          mostrarAlerta('Error de conexión', 'danger');
        }
      }

      async function eliminarUsuario(id, nombre) {
        if (!confirm(`¿Estás seguro que deseas eliminar a "${nombre}"?`)) {
          return;
        }

        try {
          const response = await fetch('backend/eliminar-usuario.php', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ id })
          });

          const data = await response.json();

          if (data.success) {
            mostrarAlerta(`✅ Usuario "${nombre}" eliminado`, 'success');
            cargarUsuarios();
          } else {
            mostrarAlerta(data.error || 'Error al eliminar usuario', 'danger');
          }
        } catch (error) {
          console.error('Error:', error);
          mostrarAlerta('Error de conexión', 'danger');
        }
      }

      function mostrarAlerta(mensaje, tipo) {
        const alertas = {
          success: 'alert-success',
          danger: 'alert-danger',
          warning: 'alert-warning',
          info: 'alert-info'
        };

        const div = document.createElement('div');
        div.className = `alert ${alertas[tipo] || 'alert-info'}`;
        div.textContent = mensaje;
        div.style.position = 'fixed';
        div.style.top = '80px';
        div.style.right = '20px';
        div.style.zIndex = '10000';
        div.style.minWidth = '300px';
        div.style.animation = 'slideIn 0.3s ease-out';

        document.body.appendChild(div);

        setTimeout(() => {
          div.style.animation = 'slideOut 0.3s ease-out';
          setTimeout(() => div.remove(), 300);
        }, 3000);
      }
    </script>
  </body>
</html>
