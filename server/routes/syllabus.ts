import { Router, Response } from 'express';
import { requireAuth, requireAdmin, AuthenticatedRequest } from '../middleware/auth';
import fs from 'fs';
import path from 'path';

const router = Router();
const syllabusFile = path.join(process.cwd(), 'uploads', 'syllabus_settings.json');

const defaultSyllabi = {
  'Mathématiques': {
    title: "Algèbre Avancé & Complexes",
    subtitle: "Document PDF - Mis en ligne par l'administration",
    description: "Contient les questionnaires résolus de concours FDS de 2015 à 2024 ainsi que l'indexation complète des complexes géométriques.",
    file_url: "/uploads/syllabus_math.pdf"
  },
  'Biologie': {
    title: "Biologie Cellulaire & Physiologie",
    subtitle: "Guide d'Études - Mis en ligne par l'administration",
    description: "Structure cellulaire, métabolismes vivants, génétique mendélienne et moléculaire pour les concours de médecine.",
    file_url: "/uploads/syllabus_biology.pdf"
  },
  'Chimie': {
    title: "Chimie Organique & Clinique",
    subtitle: "Formulaire PDF - Mis en ligne par Dr. Marie",
    description: "Synthèse moléculaire complète, nomenclature UICPA approfondie et questionnaires d'entraînements blancs Médecine FMP.",
    file_url: "/uploads/syllabus_chemistry.pdf"
  },
  'Français': {
    title: "Littérature & Communication",
    subtitle: "Cahier d'Exercices",
    description: "Règles grammaticales, analyses de textes classiques et techniques de dissertation pour pré-fac.",
    file_url: "/uploads/syllabus_french.pdf"
  },
  'Connaissances Générales': {
    title: "Histoire, Géographie & Actualité",
    subtitle: "Fiche Synthétique de Culture Générale",
    description: "Chronologie historique d'Haïti, géographie physique et humaine, questions de culture générale pour examens d'admission.",
    file_url: "/uploads/syllabus_general.pdf"
  }
};

const loadSyllabi = (): typeof defaultSyllabi => {
  try {
    if (fs.existsSync(syllabusFile)) {
      const data = fs.readFileSync(syllabusFile, 'utf-8');
      return JSON.parse(data);
    }
  } catch (err) {
    console.error('Error loading syllabi', err);
  }
  return defaultSyllabi;
};

const saveSyllabi = (data: any) => {
  try {
    fs.writeFileSync(syllabusFile, JSON.stringify(data, null, 2), 'utf-8');
  } catch (err) {
    console.error('Error saving syllabi', err);
  }
};

// 1. GET all syllabi config
router.get('/', async (req, res) => {
  try {
    const syllabi = loadSyllabi();
    return res.json(syllabi);
  } catch (error: any) {
    return res.status(500).json({ error: error.message });
  }
});

// 2. PUT update syllabi config (Admin Only)
router.put('/', requireAuth, requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const updated = req.body;
    const current = loadSyllabi();
    
    // Merge or replacement safety
    const newSyllabi = { ...current, ...updated };
    saveSyllabi(newSyllabi);
    
    return res.json({ message: 'Syllabus mis à jour avec succès.', syllabi: newSyllabi });
  } catch (error: any) {
    return res.status(500).json({ error: error.message });
  }
});

export default router;
