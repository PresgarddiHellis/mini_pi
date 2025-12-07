<!doctype html>
<html lang="es">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width,initial-scale=1" />
    <title>Dashboard — Mini PI</title>
    <link rel="icon" type="image/jpeg" href="logo-stock-monitor.jpg" />
<?php

$localBootstrap = file_exists(__DIR__ . '/backend/vendor/bootstrap.min.css') ? 'backend/vendor/bootstrap.min.css' : null;
$localFa = file_exists(__DIR__ . '/backend/vendor/all.min.css') ? 'backend/vendor/all.min.css' : null;
$localChart = file_exists(__DIR__ . '/backend/vendor/chart.min.js') ? 'backend/vendor/chart.min.js' : null;

if ($localBootstrap) {
  echo "<link rel=\"stylesheet\" href=\"{$localBootstrap}\">\n";
} else {
  echo "<link rel=\"stylesheet\" href=\"https://cdn.jsdelivr.net/npm/bootstrap@4.6.0/dist/css/bootstrap.min.css\">\n";
}

if ($localFa) {
  echo "<link rel=\"stylesheet\" href=\"{$localFa}\">\n";
} else {
  echo "<link rel=\"stylesheet\" href=\"https://cdnjs.cloudflare.com/ajax/libs/font-awesome/5.15.4/css/all.min.css\">\n";
}

echo "<link rel=\"stylesheet\" href=\"styles.css\">\n";
?>

  </head>
  <body class="dashboard-page">
    <header class="topbar">
      <div class="topbar-inner">
        <div class="top-actions">
          <span id="roleLabel">Role</span>
          <button id="logoutBtn" class="btn small">Cerrar sesión</button>
        </div>
      </div>
    </header>

    <div class="layout">
      <aside class="sidebar" id="sidebar">
        <!-- navigation rendered by JS -->
      </aside>

      <section class="content" id="content">
        <div id="viewRoot" class="view-root">
          <!-- vistas dinámicas -->
        </div>
      </section>
    </div>

    <script src="api-client.js"></script>
    <script src="Inicio.js"></script>
    <?php
    // Prefer local Chart.js if available
    $localChart = file_exists(__DIR__ . '/backend/vendor/chart.min.js') ? 'backend/vendor/chart.min.js' : null;
    if ($localChart) {
      echo "<script src=\"{$localChart}\"></script>\n";
    } else {
      echo "<script src=\"https://cdn.jsdelivr.net/npm/chart.js@3.9.1/dist/chart.min.js\"></script>\n";
    }
    ?>
    <script src="dashboard-metrics.js"></script>
  </body>
</html>
