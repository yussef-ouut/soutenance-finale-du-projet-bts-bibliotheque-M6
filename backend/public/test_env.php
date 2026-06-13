<?php
require_once __DIR__ . '/../config/database.php';
$db = Database::getInstance();
echo "Connected, DB connection info: \n";
var_dump($db);
