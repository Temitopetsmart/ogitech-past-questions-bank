<?php
declare(strict_types=1);

/*
 * Generates the standard PWA icon sizes from the original OGITECH logo.
 * Only the two fixed sizes below are accepted.
 */
$size = isset($_GET['size']) ? (int) $_GET['size'] : 0;
if (!in_array($size, [192, 512], true)) {
    http_response_code(400);
    exit;
}

$sourcePath = __DIR__ . '/assets/images/logo.png';
if (!is_file($sourcePath) || !function_exists('imagecreatefrompng')) {
    http_response_code(503);
    exit;
}

$source = @imagecreatefrompng($sourcePath);
if (!$source) {
    http_response_code(404);
    exit;
}

$width = imagesx($source);
$height = imagesy($source);
if ($width < 1 || $height < 1) {
    imagedestroy($source);
    http_response_code(500);
    exit;
}

$icon = imagecreatetruecolor($size, $size);
imagealphablending($icon, false);
imagesavealpha($icon, true);
$transparent = imagecolorallocatealpha($icon, 255, 255, 255, 127);
imagefill($icon, 0, 0, $transparent);

imagecopyresampled(
    $icon,
    $source,
    0,
    0,
    0,
    0,
    $size,
    $size,
    $width,
    $height
);

header('Content-Type: image/png');
header('Cache-Control: public, max-age=2592000, immutable');
header('X-Content-Type-Options: nosniff');
imagepng($icon);

imagedestroy($icon);
imagedestroy($source);
