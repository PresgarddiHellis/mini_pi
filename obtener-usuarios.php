<?php
// obtener-usuarios.php
// Fallback legacy endpoint que devuelve JSON con la lista de usuarios

// Evitar que warnings/notices rompan el JSON de salida
error_reporting(0);
ini_set('display_errors', '0');

require_once __DIR__ . '/api/config.php';
session_start();

try {
    $query = "SELECT id, username, role, created_at FROM users ORDER BY created_at DESC";
    $result = $conn->query($query);
    if (!$result) {
        respondJSON(['error' => 'Error en la consulta'], 500);
    }

    $users = [];
    while ($row = $result->fetch_assoc()) {
        $users[] = $row;
    }

    respondJSON($users);
} catch (Exception $e) {
    respondJSON(['error' => $e->getMessage()], 500);
}
