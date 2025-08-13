<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST');
header('Access-Control-Allow-Headers: Content-Type');

// Configuration
$uploadDir = 'uploads/gallery/';
$allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
$maxFileSize = 5 * 1024 * 1024; // 5MB
$maxFiles = 10;

// Create upload directory if it doesn't exist
if (!file_exists($uploadDir)) {
    mkdir($uploadDir, 0755, true);
}

// Response function
function sendResponse($success, $message, $data = null) {
    echo json_encode([
        'success' => $success,
        'message' => $message,
        'data' => $data
    ]);
    exit;
}

// Check if request is POST
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    sendResponse(false, 'Only POST requests are allowed');
}

// Check if files were uploaded
if (!isset($_FILES['images']) || empty($_FILES['images']['name'][0])) {
    sendResponse(false, 'No files were uploaded');
}

// Get form data
$title = isset($_POST['title']) ? trim($_POST['title']) : '';
$description = isset($_POST['description']) ? trim($_POST['description']) : '';
$category = isset($_POST['category']) ? trim($_POST['category']) : 'other';

// Validate form data
if (empty($title)) {
    sendResponse(false, 'Title is required');
}

// Validate category
$validCategories = ['events', 'academics', 'sports', 'cultural', 'facilities', 'graduation', 'other'];
if (!in_array($category, $validCategories)) {
    $category = 'other';
}

$uploadedFiles = [];
$errors = [];

// Process each uploaded file
$fileCount = count($_FILES['images']['name']);

if ($fileCount > $maxFiles) {
    sendResponse(false, "Maximum $maxFiles files allowed");
}

for ($i = 0; $i < $fileCount; $i++) {
    $fileName = $_FILES['images']['name'][$i];
    $fileTmpName = $_FILES['images']['tmp_name'][$i];
    $fileSize = $_FILES['images']['size'][$i];
    $fileType = $_FILES['images']['type'][$i];
    $fileError = $_FILES['images']['error'][$i];

    // Skip empty files
    if (empty($fileName)) {
        continue;
    }

    // Check for upload errors
    if ($fileError !== UPLOAD_ERR_OK) {
        $errors[] = "Error uploading $fileName";
        continue;
    }

    // Validate file type
    if (!in_array($fileType, $allowedTypes)) {
        $errors[] = "$fileName: Invalid file type. Only JPEG, PNG, GIF, and WebP are allowed";
        continue;
    }

    // Validate file size
    if ($fileSize > $maxFileSize) {
        $errors[] = "$fileName: File too large. Maximum size is 5MB";
        continue;
    }

    // Generate unique filename
    $fileExtension = strtolower(pathinfo($fileName, PATHINFO_EXTENSION));
    $uniqueFileName = uniqid() . '_' . time() . '.' . $fileExtension;
    $uploadPath = $uploadDir . $uniqueFileName;

    // Move uploaded file
    if (move_uploaded_file($fileTmpName, $uploadPath)) {
        // Determine the base URL
        $protocol = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off' || $_SERVER['SERVER_PORT'] == 443) ? "https://" : "http://";
        $host = $_SERVER['HTTP_HOST'];
        $baseURL = $protocol . $host;

        // Create thumbnail (optional)
        $thumbnailPath = createThumbnail($uploadPath, $uploadDir . 'thumbs/');
        
        $fileData = [
            'original_name' => $fileName,
            'file_name' => $uniqueFileName,
            'file_path' => $baseURL . '/' . $uploadPath,
            'thumbnail_path' => $thumbnailPath ? $baseURL . '/' . $thumbnailPath : null,
            'file_size' => $fileSize,
            'file_type' => $fileType,
            'title' => $title,
            'description' => $description,
            'category' => $category,
            'upload_date' => date('Y-m-d H:i:s')
        ];
        
        $uploadedFiles[] = $fileData;

        // Save to gallery database/JSON file (with relative paths)
        $saveData = $fileData;
        $saveData['file_path'] = $uploadPath;
        $saveData['thumbnail_path'] = $thumbnailPath;
        saveToGalleryData($saveData);
    } else {
        $errors[] = "Failed to upload $fileName";
    }
}

// Send response
if (!empty($uploadedFiles)) {
    $message = count($uploadedFiles) . ' file(s) uploaded successfully';
    if (!empty($errors)) {
        $message .= '. Some files had errors: ' . implode(', ', $errors);
    }
    sendResponse(true, $message, $uploadedFiles);
} else {
    sendResponse(false, 'No files were uploaded. Errors: ' . implode(', ', $errors));
}

// Function to create thumbnail
function createThumbnail($sourcePath, $thumbDir, $thumbWidth = 300, $thumbHeight = 200) {
    if (!file_exists($thumbDir)) {
        mkdir($thumbDir, 0755, true);
    }

    $imageInfo = getimagesize($sourcePath);
    if (!$imageInfo) {
        return null;
    }

    $sourceWidth = $imageInfo[0];
    $sourceHeight = $imageInfo[1];
    $sourceType = $imageInfo[2];

    // Calculate thumbnail dimensions
    $ratio = min($thumbWidth / $sourceWidth, $thumbHeight / $sourceHeight);
    $newWidth = intval($sourceWidth * $ratio);
    $newHeight = intval($sourceHeight * $ratio);

    // Create source image
    switch ($sourceType) {
        case IMAGETYPE_JPEG:
            $sourceImage = imagecreatefromjpeg($sourcePath);
            break;
        case IMAGETYPE_PNG:
            $sourceImage = imagecreatefrompng($sourcePath);
            break;
        case IMAGETYPE_GIF:
            $sourceImage = imagecreatefromgif($sourcePath);
            break;
        case IMAGETYPE_WEBP:
            $sourceImage = imagecreatefromwebp($sourcePath);
            break;
        default:
            return null;
    }

    if (!$sourceImage) {
        return null;
    }

    // Create thumbnail
    $thumbImage = imagecreatetruecolor($newWidth, $newHeight);
    
    // Preserve transparency for PNG and GIF
    if ($sourceType == IMAGETYPE_PNG || $sourceType == IMAGETYPE_GIF) {
        imagealphablending($thumbImage, false);
        imagesavealpha($thumbImage, true);
        $transparent = imagecolorallocatealpha($thumbImage, 255, 255, 255, 127);
        imagefilledrectangle($thumbImage, 0, 0, $newWidth, $newHeight, $transparent);
    }

    imagecopyresampled($thumbImage, $sourceImage, 0, 0, 0, 0, $newWidth, $newHeight, $sourceWidth, $sourceHeight);

    // Save thumbnail
    $thumbFileName = 'thumb_' . basename($sourcePath);
    $thumbPath = $thumbDir . $thumbFileName;

    switch ($sourceType) {
        case IMAGETYPE_JPEG:
            imagejpeg($thumbImage, $thumbPath, 85);
            break;
        case IMAGETYPE_PNG:
            imagepng($thumbImage, $thumbPath);
            break;
        case IMAGETYPE_GIF:
            imagegif($thumbImage, $thumbPath);
            break;
        case IMAGETYPE_WEBP:
            imagewebp($thumbImage, $thumbPath, 85);
            break;
    }

    imagedestroy($sourceImage);
    imagedestroy($thumbImage);

    return $thumbPath;
}

// Function to save gallery data
function saveToGalleryData($fileData) {
    $dataFile = 'data/gallery.json';
    
    // Create data directory if it doesn't exist
    if (!file_exists('data/')) {
        mkdir('data/', 0755, true);
    }

    $galleryData = [];
    if (file_exists($dataFile)) {
        $jsonData = file_get_contents($dataFile);
        $galleryData = json_decode($jsonData, true) ?: [];
    }

    $galleryData[] = $fileData;

    file_put_contents($dataFile, json_encode($galleryData, JSON_PRETTY_PRINT));
}
?>
