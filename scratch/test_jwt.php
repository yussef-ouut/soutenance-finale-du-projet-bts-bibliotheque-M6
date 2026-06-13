<?php
require_once 'backend/utils/JwtUtils.php';

$_ENV['JWT_SECRET'] = 'test_secret';

$payload = [
    'iat' => time(),
    'exp' => time() + 3600,
    'data' => [
        'id' => 1,
        'name' => 'test with special chars >>>> ???? ////'
    ]
];

$jwt = JwtUtils::generate($payload);
echo "JWT: $jwt\n";

$validated = JwtUtils::validate($jwt);
if ($validated) {
    echo "Validated successfully\n";
    print_r($validated);
} else {
    echo "Validation failed\n";
}
