<?php
// deploy_check.php - Pequeña utilidad para subir a hosting y verificar problemas básicos
// Upload this file to your public_html root (junto a index.php) y ábrelo en el navegador.

function safe_echo($k, $v) {
    echo "<tr><td style=\"vertical-align:top;padding:6px 12px;border:1px solid #eee;\"><strong>$k</strong></td><td style=\"padding:6px 12px;border:1px solid #eee;\">" . htmlspecialchars($v) . "</td></tr>\n";
}

// Mostrar phpinfo link
if (php_sapi_name() !== 'cli') {
    echo "<h2>deploy_check.php</h2>";
    echo "<p>Este archivo ayuda a diagnosticar problemas básicos de despliegue en InfinityFree u otros hostings compartidos.</p>";
    echo "<table style='border-collapse:collapse;width:100%;max-width:900px;'>";

    safe_echo('PHP Version', phpversion());
    safe_echo('Server Software', $_SERVER['SERVER_SOFTWARE'] ?? 'N/A');
    safe_echo('Document Root', $_SERVER['DOCUMENT_ROOT'] ?? 'N/A');
    safe_echo('Script Filename', $_SERVER['SCRIPT_FILENAME'] ?? 'N/A');

    // Archivos esenciales
    $files = [
        'index.php',
        'index.html',
        'dashboard.php',
        'forgot-password.html',
        'reset-password.html',
        'backend/auth.php',
        'backend/config-api.php',
        'backend/secret.php'
    ];

    echo "<tr><td colspan=2 style='padding-top:12px;'><strong>Comprobación de archivos</strong></td></tr>";
    foreach ($files as $f) {
        $exists = file_exists(__DIR__ . DIRECTORY_SEPARATOR . $f) ? 'exists' : 'MISSING';
        $perms = file_exists(__DIR__ . DIRECTORY_SEPARATOR . $f) ? sprintf('%o', fileperms(__DIR__ . DIRECTORY_SEPARATOR . $f) & 0777) : '-';
        safe_echo($f, "$exists (perms: $perms)");
    }

    echo "</table>";

    echo "<p style='margin-top:18px;'>Recomendación: si ves que <code>backend/config-api.php</code> o <code>backend/secret.php</code> faltan, crea <code>backend/secret.php</code> con las credenciales de la base de datos proporcionadas por InfinityFree. Sigue README_DEPLOY_INFTY.md para el ejemplo.</p>";

    echo "<p style='margin-top:8px;'>Si PHP no se ejecuta (por ejemplo obtienes el código fuente), el hosting no tiene PHP activo o lo colocaste fuera de <code>public_html</code>.</p>";

    echo "<p style='margin-top:24px;'><a href='/?showphpinfo=1'>Mostrar phpinfo()</a> - usar solo temporalmente</p>";

    if (isset($_GET['showphpinfo']) && $_GET['showphpinfo'] == '1') {
        echo '<hr>'; phpinfo(); exit; // no más salida
    }

    // Intentar incluir config-api.php de forma capturada
    echo "<h3 style='margin-top:24px;'>Intento de incluir `backend/config-api.php`</h3>";
    ob_start();
    try {
        $path = __DIR__ . DIRECTORY_SEPARATOR . 'backend' . DIRECTORY_SEPARATOR . 'config-api.php';
        if (file_exists($path)) {
            // Incluir en sandbox: no ejecutar código destructivo
            include $path;
            $output = ob_get_clean();
            safe_echo('Include status', 'Included OK (output trimmed)');
        } else {
            ob_end_clean();
            safe_echo('Include status', 'MISSING - backend/config-api.php not found');
        }
    } catch (Throwable $e) {
        $err = 'Exception: ' . $e->getMessage();
        ob_end_clean();
        safe_echo('Include status', $err);
    }

    echo "<hr><p style='font-size:13px;color:#555;'>Después de revisar aquí, pega la salida en el chat o revisa los logs de error del hosting (Control Panel &rarr; Logs) para ver errores PHP/500.</p>";
    exit;
}

// Si se ejecuta en CLI, mostrar un resumen simplificado
if (php_sapi_name() === 'cli') {
    echo "deploy_check (CLI)\n";
    echo "PHP: " . phpversion() . "\n";
}
