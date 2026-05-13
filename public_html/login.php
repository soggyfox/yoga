<!DOCTYPE html>
<html lang="en">

  <head>
    <meta charset="utf-8">
    <meta content="width=device-width, initial-scale=1.0" name="viewport">
  
    <link rel="icon" type="image/png" href="assets/img/icon.jpg">
    <title>SYT - Login</title>
  
    <!-- Google Fonts -->
    <link href="https://fonts.googleapis.com/css?family=Open+Sans:300,300i,400,400i,600,f600i,700,700i|Raleway:300,300i,400,400i,500,500i,600,600i,700,700i|Poppins:300,300i,400,400i,500,500i,600,600i,700,700i" rel="stylesheet">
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
  
</head>

<body style="background-color: #755699;">



  <main id="main">

    <section class="vh-100" class="login-section">
      <div class="container py-5 h-100">
        <div class="row d-flex justify-content-center align-items-center h-100">
          <div class="col-12 col-md-8 col-lg-6 col-xl-5">
            <div class="card shadow-2-strong" style="border-radius: 10px;">
              <div class="card-body p-5 text-center">
                <form method="post">
                <a href="index"><h1 class="login-logo">SYT</h1></a>
    
                <div class="form-outline mb-4">
                  <input type="password" name="password" placeholder="password" class="form-control form-control-lg" />
                </div>
    
    
                <button class="login-button" name="submit_button" class="btn btn-primary" type="submit">Enter</button><br><br>
                </form>
                <p style="font-size: 12px">
                  Please note that only videos as far back as last week are available to subscribed members for the current month.
                  To subscribe to videos/live classes please <strong><a href="contact">contact Dipali</a></strong>.
                  <br><br>
                  By entering you accept the <strong><a href="terms" target="_blank">terms and conditions</a></strong>.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>

  
  </main><!-- End #main -->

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

<?php
session_start();

if (isset($_SESSION["authenticated"]))
{
  header("location: videos.php");
}

if (isset($_POST['submit_button']))
{
  //------ PASSWORDS ---------
  $regular_pw = "happy2024yoga";       // Regular member password
  $admin_pw = "admin2024yoga";         // Admin password
  //------ PASSWORDS ---------

  $entered_pw = $_POST["password"]; 

  if ($admin_pw == $entered_pw)
  {
    $_SESSION['authenticated'] = true;
    $_SESSION['is_admin'] = true;
    header("location: videos.php");
  }
  elseif ($regular_pw == $entered_pw)
  {
    $_SESSION['authenticated'] = true;
    $_SESSION['is_admin'] = false;
    header("location: videos.php");
  }
  
  else
  {
    echo '<script>alert("Incorrect password")</script>';
  }

}
?>