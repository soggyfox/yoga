<?php
session_start();

if (
    empty($_SESSION["authenticated"]) ||
    !isset($_SESSION["is_admin"]) ||
    $_SESSION["is_admin"] !== true
) {
    header("Location: login");
    exit;
}

// Handle adding new video
if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_POST['action'])) {
    $videos_file = 'videos.json';
    $videos = json_decode(file_get_contents($videos_file), true);

    if ($_POST['action'] === 'add') {
        $video_id = trim($_POST['video_id']);
        // Validate YouTube video ID format (11 characters, alphanumeric, hyphen, underscore)
        if (preg_match('/^[a-zA-Z0-9_-]{11}$/', $video_id)) {
            if (!in_array($video_id, $videos)) {
                array_unshift($videos, $video_id); // Add to beginning
                file_put_contents($videos_file, json_encode($videos, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES));
                $success_msg = "Video added successfully!";
            } else {
                $error_msg = "This video is already in the list.";
            }
        } else {
            $error_msg = "Invalid YouTube video ID format. It should be 11 characters long.";
        }
    } elseif ($_POST['action'] === 'delete') {
        $video_id = trim($_POST['video_id']);
        $key = array_search($video_id, $videos);
        if ($key !== false) {
            unset($videos[$key]);
            $videos = array_values($videos); // Re-index array
            file_put_contents($videos_file, json_encode($videos, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES));
            $success_msg = "Video removed successfully!";
        } else {
            $error_msg = "Video not found in the list.";
        }
    }
}

// Load current videos
$videos_file = 'videos.json';
$videos = json_decode(file_get_contents($videos_file), true);
?>

<!DOCTYPE html>
<html lang="en">

<head>
  <meta charset="utf-8">
  <meta content="width=device-width, initial-scale=1.0" name="viewport">

  <link rel="icon" type="image/png" href="assets/img/icon.jpg">
  <title>SYT - Manage Videos</title>

  <!-- Google Fonts -->
  <link href="https://fonts.googleapis.com/css?family=Open+Sans:300,300i,400,400i,600,600i,700,700i|Raleway:300,300i,400,400i,500,500i,600,600i,700,700i|Poppins:300,300i,400,400i,500,500i,600,600i,700,700i" rel="stylesheet">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Leckerli+One&family=Roboto:wght@300&display=swap" rel="stylesheet">

  <!-- Vendor CSS Files -->
  <link href="assets/vendor/animate.css/animate.min.css" rel="stylesheet">
  <link href="assets/vendor/bootstrap/css/bootstrap.min.css" rel="stylesheet">
  <link href="assets/vendor/bootstrap-icons/bootstrap-icons.css" rel="stylesheet">
  <link href="assets/vendor/boxicons/css/boxicons.min.css" rel="stylesheet">
  <link href="assets/vendor/glightbox/css/glightbox.min.css" rel="stylesheet">
  <link href="assets/vendor/swiper/swiper-bundle.min.css" rel="stylesheet">

  <!-- Template Main CSS File -->
  <link href="assets/css/style.css" rel="stylesheet">

  <style>
    .manage-container {
      max-width: 900px;
      margin: 60px auto;
      padding: 20px;
      background: white;
      border-radius: 10px;
      box-shadow: 0 4px 6px rgba(0,0,0,0.1);
    }
    .form-section {
      margin-bottom: 40px;
      padding: 20px;
      background: #f8f9fa;
      border-radius: 8px;
    }
    .success-msg {
      background-color: #d4edda;
      color: #155724;
      padding: 12px;
      border-radius: 5px;
      margin-bottom: 20px;
      border: 1px solid #c3e6cb;
    }
    .error-msg {
      background-color: #f8d7da;
      color: #721c24;
      padding: 12px;
      border-radius: 5px;
      margin-bottom: 20px;
      border: 1px solid #f5c6cb;
    }
    .video-item {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 12px;
      border: 1px solid #dee2e6;
      border-radius: 5px;
      margin-bottom: 10px;
      background: white;
    }
    .video-item .video-id {
      font-family: monospace;
      font-size: 14px;
      flex-grow: 1;
    }
    .video-item .video-preview {
      color: #6c757d;
      font-size: 12px;
      margin: 0 15px;
    }
    .delete-btn {
      background-color: #dc3545;
      color: white;
      border: none;
      padding: 6px 12px;
      border-radius: 4px;
      cursor: pointer;
      font-size: 12px;
    }
    .delete-btn:hover {
      background-color: #c82333;
    }
    .video-list {
      margin-top: 15px;
    }
    .btn-primary-custom {
      background-color: #755699;
      border-color: #755699;
      color: white;
      padding: 10px 20px;
      border-radius: 5px;
      cursor: pointer;
      font-size: 16px;
    }
    .btn-primary-custom:hover {
      background-color: #603d7d;
    }
    .back-link {
      display: inline-block;
      margin-bottom: 20px;
    }
    .back-link a {
      color: #755699;
      text-decoration: none;
      font-weight: 500;
    }
    .back-link a:hover {
      text-decoration: underline;
    }
  </style>
</head>

<body style="background-color: #fed4ff">

    <main>
        <div class="back-link">
            <a href="videos">&larr; Back to Videos</a>
        </div>

        <div class="manage-container">
            <?php if (!empty($_SESSION["is_admin"]) && $_SESSION["is_admin"] === true): ?>
                <a href="index" style="text-align: center; display: block; margin-bottom: 30px;"><h1 class="login-logo">SYT</h1></a>
                
                <h2 style="text-align: center; margin-bottom: 30px; color: #333;">Manage Videos (Admin Only)</h2>
            <?php endif; ?>

            <?php if (isset($success_msg)): ?>
                <div class="success-msg"><?php echo $success_msg; ?></div>
            <?php endif; ?>
            <?php if (isset($error_msg)): ?>
                <div class="error-msg"><?php echo $error_msg; ?></div>
            <?php endif; ?>

            <!-- Add Video Section -->
            <div class="form-section">
                <h3 style="margin-bottom: 20px; color: #333;">Add New Video</h3>
                <form method="POST">
                    <div style="margin-bottom: 15px;">
                        <label for="video_id" style="display: block; margin-bottom: 8px; font-weight: 500;">YouTube Video ID:</label>
                        <input type="text" id="video_id" name="video_id" placeholder="e.g., dQw4w9WgXcQ" required style="width: 100%; padding: 10px; border: 1px solid #ddd; border-radius: 5px; font-family: monospace;">
                        <small style="display: block; margin-top: 8px; color: #666;">
                            The 11-character code from YouTube URL (youtube.com/watch?v=<strong>VIDEO_ID</strong>)
                        </small>
                    </div>
                    <button type="submit" name="action" value="add" class="btn-primary-custom">Add Video</button>
                </form>
            </div>

            <!-- Current Videos Section -->
            <div class="form-section">
                <h3 style="margin-bottom: 20px; color: #333;">Current Videos (<?php echo count($videos); ?> total)</h3>
                
                <?php if (empty($videos)): ?>
                    <p style="color: #666;">No videos added yet.</p>
                <?php else: ?>
                    <div class="video-list">
                        <?php foreach ($videos as $index => $video_id): ?>
                            <div class="video-item">
                                <span class="video-preview">#<?php echo $index + 1; ?></span>
                                <span class="video-id"><?php echo htmlspecialchars($video_id); ?></span>
                                <form method="POST" style="display: inline;">
                                    <input type="hidden" name="action" value="delete">
                                    <input type="hidden" name="video_id" value="<?php echo htmlspecialchars($video_id); ?>">
                                    <button type="submit" class="delete-btn" onclick="return confirm('Delete this video?');">Delete</button>
                                </form>
                            </div>
                        <?php endforeach; ?>
                    </div>
                <?php endif; ?>
            </div>
        </div>
    </main>

    <a href="#" class="back-to-top d-flex align-items-center justify-content-center"><i class="bi bi-arrow-up-short"></i></a>

    <!-- Vendor JS Files -->
    <script src="assets/vendor/bootstrap/js/bootstrap.bundle.min.js"></script>
    <script src="assets/vendor/glightbox/js/glightbox.min.js"></script>
    <script src="assets/vendor/isotope-layout/isotope.pkgd.min.js"></script>
    <script src="assets/vendor/swiper/swiper-bundle.min.js"></script>

</body>

</html>
