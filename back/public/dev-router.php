<?php

declare(strict_types=1);

$documentRoot = realpath(__DIR__);
$requestPath = rawurldecode(parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/');
$relativePath = ltrim(str_replace(['/', '\\'], DIRECTORY_SEPARATOR, $requestPath), DIRECTORY_SEPARATOR);
$staticFile = $documentRoot === false
    ? false
    : realpath($documentRoot . DIRECTORY_SEPARATOR . $relativePath);
$rootPrefix = $documentRoot === false
    ? ''
    : rtrim($documentRoot, DIRECTORY_SEPARATOR) . DIRECTORY_SEPARATOR;

if (
    $staticFile !== false
    && is_file($staticFile)
    && str_starts_with(strtolower($staticFile), strtolower($rootPrefix))
) {
    return false;
}

require __DIR__ . '/index.php';
