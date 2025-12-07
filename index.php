<html lang="es">
<head>
    <meta charset="utf-8" />
    <meta name="viewport"content="width=device-width, initial-scale=1" />
    <title>Login — Stock Monitor</title>

    <!-- Bootstrap 4 + FontAwesome por CDN -->
    <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/bootstrap@4.6.0/dist/css/bootstrap.min.css">
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/5.15.4/css/all.min.css">
    <link rel="stylesheet" href="styles.css">

    <!-- Favicon con logo -->
    <link rel="icon" type="image/jpeg" href="logo-stock-monitor.jpg" />

</head>

<body class="login-page">
		<main class="login-split">
			<section class="left-panel">
				<div class="logo-square">
					<img src="logo-stock-monitor.jpg" alt="Stock Monitor logo" class="login-logo" />
				</div>
				<h2 class="project-name">Stock Monitor</h2>
			</section>

			<section class="right-panel">
				<div class="login-card">
					<h1 class="login-heading">Inicio de Sesión</h1>
					<form id="loginForm" onsubmit="return false;">
					<label class="form-label">Introduce tu nombre de usuario</label>
					<input id="username" type="text" class="form-control" placeholder="Usuario" required />

					<label class="form-label">Introduce tu contraseña</label>
					<input id="password" type="password" class="form-control" placeholder="Contraseña" required />

					<!-- botón único para iniciar sesión -->
					<div class="actions-vertical">
						<button id="loginBtn" class="btn btn-primary btn-lg" type="button">Iniciar sesión</button>
					</div>
					</form>
					
					<!-- Link de recuperación de contraseña -->
					<div style="margin-top: 16px; text-align: center;">
						<a href="./forgot-password.html" style="color: #004aad; text-decoration: none; font-size: 13px;">
							¿Olvidaste tu contraseña?
						</a>
					</div>
				</div>
			</section>
		</main>

		<script src="api-client.js"></script>
		<script src="Inicio.js"></script>
	</body>
</html>
