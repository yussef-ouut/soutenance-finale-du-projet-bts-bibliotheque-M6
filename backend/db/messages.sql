-- Table pour les messages entre étudiants et professeurs
CREATE TABLE IF NOT EXISTS messages (
    id INT AUTO_INCREMENT PRIMARY KEY,
    id_expediteur INT NOT NULL,
    id_destinataire INT NOT NULL,
    sujet VARCHAR(255) NOT NULL,
    contenu TEXT NOT NULL,
    type_message ENUM('projet', 'stage', 'general', 'rapport') DEFAULT 'general',
    id_projet INT NULL,
    id_stage INT NULL,
    lu BOOLEAN DEFAULT FALSE,
    date_envoi TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (id_expediteur) REFERENCES utilisateurs(id) ON DELETE CASCADE,
    FOREIGN KEY (id_destinataire) REFERENCES utilisateurs(id) ON DELETE CASCADE,
    FOREIGN KEY (id_projet) REFERENCES projets(id) ON DELETE SET NULL,
    FOREIGN KEY (id_stage) REFERENCES stages(id) ON DELETE SET NULL
);

-- Index pour optimiser les recherches
CREATE INDEX idx_messages_expediteur ON messages(id_expediteur);
CREATE INDEX idx_messages_destinataire ON messages(id_destinataire);
CREATE INDEX idx_messages_lu ON messages(lu);
CREATE INDEX idx_messages_date ON messages(date_envoi);
