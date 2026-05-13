<?php
session_start();
if (!isset($_SESSION["authenticated"]))
{
    //if the value was not set, you redirect the user to your login page
    header("location: login");
    exit;
}
?>

<!DOCTYPE html>
<html lang="en">

<head>
  <meta charset="utf-8">
  <meta content="width=device-width, initial-scale=1.0" name="viewport">

  <link rel="icon" type="image/png" href="assets/img/icon.jpg">
  <title>SYT - Videos</title>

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

  <!-- =======================================================
  * Template Name: Green - v4.7.0
  * Template URL: https://bootstrapmade.com/green-free-one-page-bootstrap-template/
  * Author: BootstrapMade.com
  * License: https://bootstrapmade.com/license/
  ======================================================== -->
</head>

<body style="background-color: #fed4ff">

    <main>
        <a href="index"><h1 style="text-align: center; margin-top: 60px; font-size: 60px; margin-bottom: 50px;" class="login-logo">SYT</h1></a>

        <div class="section-title">
            <h2>Members Only Yoga Videos</h2>
            <p style="color: black">Click on the video you would like to see, only videos as far back as last week are available.</p>
        </div>

        <?php
            // Load videos from JSON file
            $videos_file = 'videos.json';
            if (file_exists($videos_file)) {
                $vids = json_decode(file_get_contents($videos_file), true);
            } else {
                $vids = array();
            }

            foreach ($vids as $embedding_code)
            {
                echo 
                '
                <div class="yt">
                <iframe src="https://www.youtube.com/embed/' . trim($embedding_code) .'" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe>
                </div>
                ';
            }
        ?>
        
        <?php if (!empty($_SESSION["is_admin"]) && $_SESSION["is_admin"] === true): ?>
            <div style="text-align: center; margin-top: 40px; padding: 20px;">
                <a href="manage-videos" style="background-color: #755699; color: white; padding: 10px 20px; border-radius: 5px; text-decoration: none; display: inline-block;">Manage Videos (Admin)</a>
            </div>
        <?php endif; ?>
    
       


    </main>
    
    <a href="#" class="back-to-top d-flex align-items-center justify-content-center"><i class="bi bi-arrow-up-short"></i></a>

    <!-- Vendor JS Files -->
    <script src="assets/vendor/bootstrap/js/bootstrap.bundle.min.js"></script>
    <script src="assets/vendor/glightbox/js/glightbox.min.js"></script>
    <script src="assets/vendor/isotope-layout/isotope.pkgd.min.js"></script>
    <script src="assets/vendor/swiper/swiper-bundle.min.js"></script>
    <script src="assets/vendor/php-email-form/validate.js"></script>

    <!-- Template Main JS File -->
    <script src="assets/js/main.js"></script>

</body>

</html>