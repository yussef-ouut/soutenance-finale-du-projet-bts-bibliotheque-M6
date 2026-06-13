<?php
try {
    $conn = new PDO('mysql:host=localhost;dbname=db_version_juin;charset=utf8mb4', 'root', '');
    echo 'Connected successfully to db_version_juin';
} catch (PDOException $e) {
    echo 'Connection failed: ' . $e->getMessage();
}
