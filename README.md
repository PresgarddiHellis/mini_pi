  Stock Monitor - Mini Pi

Sistema de gestión de inventario y ventas con interfaz web moderna. Panel de administración + vista de vendedor con sincronización en tiempo real.

En Hosting (InfinityFree fue utilizado en esta ocasion)
-   Hosting con PHP 7.4+ incluido
-   MySQL base de datos incluido
-   PHP sessions habilitadas
-   Soporte para métodos HTTP personalizados (recomendado)

Instalación en InfinityFree (Hosting Gratuito)

Paso 1:
En infinityfree primero hay que crear una cuenta
Despues se crea un dominio
Se clickea administrar dominio
Por ultimo administrador de archivos

Paso 2:
En administrador de archivos o file manager hay una carpeta llamada htdocs
Subir todo el proyecto ahi, los archivos no pueden estar dentro de una carpeta a exepcion de backend
De otra manera las rutas no cargaran bien

Paso 3: Importar BD en InfinityFree
clickear en el nombre de la cuenta en dominios llevara a un panel con varias opciones
Seleccionar Bases de datos MySQL
Crea base de datos: `if0_XXXXX_mini_pi_db` (El nombre que da InfinityFree)
Selecciona phpMyadmin
Ve a Importar y selecciona el archivo `api/mini_pi_db_for_infinityfree.sql`

Paso 3: Actualizar configuración
Editar `backend/secret.php`: con los datos que genera infinityfree
```php
<?php
define('DB_HOST', 'sql100.infinityfree.com'); // O el host asignado
define('DB_USER', 'if0_XXXXX');               // Tu usuario MySQL
define('DB_PASS', 'tu_contraseña');           // Tu contraseña
define('DB_NAME', 'if0_XXXXX_mini_pi_db');    // Nombre de BD asignado
define('DB_PORT', );
?>
```

Paso 4: Acceder
URL: https://tudominio.com
Credenciales iniciales:   
Administrador:
admin / admin123456789++
Vendedor:
juan / juan123
