<?php

class EmailService {
    
    private static function sendEmail($to, $subject, $body) {
        $headers = [
            'From: noreply@pfehub.com',
            'Content-Type: text/html; charset=UTF-8'
        ];
        
        return mail($to, $subject, $body, implode("\r\n", $headers));
    }
    
    public static function sendWelcomeEmail($email, $nom) {
        $subject = "Bienvenue sur PFE Hub";
        $body = "
            <h2>Bienvenue $nom !</h2>
            <p>Votre compte a été créé avec succès sur PFE Hub.</p>
            <p>Vous pouvez maintenant gérer vos projets et stages.</p>
            <br>
            <p>Cordialement,<br>L'équipe PFE Hub</p>
        ";
        
        return self::sendEmail($email, $subject, $body);
    }
    
    public static function sendValidationEmail($email, $nom, $type) {
        $subject = "Validation de votre $type";
        $body = "
            <h2>Bonjour $nom,</h2>
            <p>Votre $type a été validé par l'encadrant.</p>
            <p>Vous pouvez consulter les commentaires dans votre espace.</p>
            <br>
            <p>Cordialement,<br>L'équipe PFE Hub</p>
        ";
        
        return self::sendEmail($email, $subject, $body);
    }
    
    public static function sendReportEmail($email, $nom) {
        $subject = "Nouveau rapport déposé";
        $body = "
            <h2>Bonjour,</h2>
            <p>Un nouveau rapport a été déposé par $nom.</p>
            <p>Merci de le consulter et de le valider si nécessaire.</p>
            <br>
            <p>Cordialement,<br>L'équipe PFE Hub</p>
        ";
        
        return self::sendEmail($email, $subject, $body);
    }
    
    public static function sendAssignmentEmail($email, $nom, $projectTitle) {
        $subject = "Nouvelle assignation de projet";
        $body = "
            <h2>Bonjour $nom,</h2>
            <p>Vous avez été assigné au projet : <strong>$projectTitle</strong></p>
            <p>Vous pouvez maintenant suivre l'avancement et valider les travaux.</p>
            <br>
            <p>Cordialement,<br>L'équipe PFE Hub</p>
        ";
        
        return self::sendEmail($email, $subject, $body);
    }
}
