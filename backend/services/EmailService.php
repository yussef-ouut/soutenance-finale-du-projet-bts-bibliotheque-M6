<?php
/**
 * FICHIER : EmailService.php
 * RÔLE : Service d'envoi d'emails de notification
 * BUT : Ce fichier gère l'envoi d'emails automatiques aux utilisateurs
 *       lors d'événements importants : inscription, validation de projet,
 *       dépôt de rapport, assignation d'encadrant. Chaque email est
 *       formaté en HTML pour une meilleure présentation.
 *       Utilise la fonction native mail() de PHP.
 */

// Classe service responsable de tous les envois d'emails de l'application
class EmailService {
    
    /**
     * Méthode privée générique pour envoyer un email
     * Toutes les autres méthodes d'envoi passent par celle-ci
     * @param string $to - L'adresse email du destinataire
     * @param string $subject - L'objet de l'email
     * @param string $body - Le contenu HTML de l'email
     * @return bool - true si l'envoi a réussi, false sinon
     */
    private static function sendEmail($to, $subject, $body) {
        // Définit les en-têtes de l'email
        $headers = [
            'From: noreply@pfehub.com',                   // Adresse d'expédition (ne pas répondre)
            'Content-Type: text/html; charset=UTF-8'      // Format HTML avec encodage UTF-8
        ];
        
        // Envoie l'email via la fonction native PHP mail()
        // Les en-têtes sont joints avec des retours à la ligne (format SMTP)
        return mail($to, $subject, $body, implode("\r\n", $headers));
    }
    
    /**
     * Envoie un email de bienvenue lors de l'inscription d'un nouvel utilisateur
     * @param string $email - L'adresse email du nouvel utilisateur
     * @param string $nom - Le nom de l'utilisateur pour personnaliser le message
     * @return bool - true si l'envoi a réussi, false sinon
     */
    public static function sendWelcomeEmail($email, $nom) {
        // Objet de l'email de bienvenue
        $subject = "Bienvenue sur PFE Hub";
        // Corps de l'email en HTML : message de bienvenue personnalisé
        $body = "
            <h2>Bienvenue $nom !</h2>
            <p>Votre compte a été créé avec succès sur PFE Hub.</p>
            <p>Vous pouvez maintenant gérer vos projets et stages.</p>
            <br>
            <p>Cordialement,<br>L'équipe PFE Hub</p>
        ";
        
        // Appelle la méthode générique d'envoi d'email
        return self::sendEmail($email, $subject, $body);
    }
    
    /**
     * Envoie un email de notification quand un travail est validé par l'encadrant
     * @param string $email - L'adresse email de l'étudiant concerné
     * @param string $nom - Le nom de l'étudiant
     * @param string $type - Le type de travail validé (ex: 'projet', 'rapport', 'stage')
     * @return bool - true si l'envoi a réussi, false sinon
     */
    public static function sendValidationEmail($email, $nom, $type) {
        // Objet de l'email incluant le type de travail validé
        $subject = "Validation de votre $type";
        // Corps HTML informant l'étudiant de la validation
        $body = "
            <h2>Bonjour $nom,</h2>
            <p>Votre $type a été validé par l'encadrant.</p>
            <p>Vous pouvez consulter les commentaires dans votre espace.</p>
            <br>
            <p>Cordialement,<br>L'équipe PFE Hub</p>
        ";
        
        // Envoie l'email via la méthode générique
        return self::sendEmail($email, $subject, $body);
    }
    
    /**
     * Envoie un email à l'encadrant quand un étudiant dépose un nouveau rapport
     * @param string $email - L'adresse email de l'encadrant à notifier
     * @param string $nom - Le nom de l'étudiant qui a déposé le rapport
     * @return bool - true si l'envoi a réussi, false sinon
     */
    public static function sendReportEmail($email, $nom) {
        // Objet de l'email notifiant un nouveau dépôt de rapport
        $subject = "Nouveau rapport déposé";
        // Corps HTML informant l'encadrant du nouveau rapport
        $body = "
            <h2>Bonjour,</h2>
            <p>Un nouveau rapport a été déposé par $nom.</p>
            <p>Merci de le consulter et de le valider si nécessaire.</p>
            <br>
            <p>Cordialement,<br>L'équipe PFE Hub</p>
        ";
        
        // Envoie l'email via la méthode générique
        return self::sendEmail($email, $subject, $body);
    }
    
    /**
     * Envoie un email à un professeur quand il est assigné comme encadrant d'un projet
     * @param string $email - L'adresse email du professeur assigné
     * @param string $nom - Le nom du professeur
     * @param string $projectTitle - Le titre du projet auquel il est assigné
     * @return bool - true si l'envoi a réussi, false sinon
     */
    public static function sendAssignmentEmail($email, $nom, $projectTitle) {
        // Objet de l'email notifiant l'assignation
        $subject = "Nouvelle assignation de projet";
        // Corps HTML avec le titre du projet mis en évidence (balise <strong>)
        $body = "
            <h2>Bonjour $nom,</h2>
            <p>Vous avez été assigné au projet : <strong>$projectTitle</strong></p>
            <p>Vous pouvez maintenant suivre l'avancement et valider les travaux.</p>
            <br>
            <p>Cordialement,<br>L'équipe PFE Hub</p>
        ";
        
        // Envoie l'email via la méthode générique
        return self::sendEmail($email, $subject, $body);
    }
}
