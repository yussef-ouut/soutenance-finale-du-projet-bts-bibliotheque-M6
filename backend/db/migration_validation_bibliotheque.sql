-- Migration : validation obligatoire avant publication en bibliothèque
USE pfe_hub_db;

ALTER TABLE projets
    MODIFY etat ENUM('en_attente', 'valide', 'refuse', 'en_cours', 'termine') DEFAULT 'en_attente';

-- Retirer de la bibliothèque les projets non validés
UPDATE projets
SET visibilite = 'prive'
WHERE etat NOT IN ('valide', 'termine');

-- Harmoniser les anciens états
UPDATE projets SET etat = 'en_attente' WHERE etat IN ('en_cours', 'attente') OR etat IS NULL OR etat = '';
UPDATE projets SET etat = 'valide' WHERE etat = 'termine';
