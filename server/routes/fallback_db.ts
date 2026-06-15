import fs from 'fs';
import path from 'path';
import crypto from 'crypto';

// Helper to generate a valid UUID
export function generateUUID(): string {
  try {
    return crypto.randomUUID();
  } catch (err) {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
      const r = (Math.random() * 16) | 0;
      const v = c === 'x' ? r : (r & 0x3) | 0x8;
      return v.toString(16);
    });
  }
}

const uploadsDir = path.join(process.cwd(), 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// Default items to seed if files don't exist
const defaultCourses = [
  {
    id: 'math-prep-id',
    title: 'Mathématiques Pré-Universitaires',
    description: 'Un cours intensif couvrant l\'algèbre linéaire, l\'analyse mathématique (calcul différentiel et intégral) et la géométrie analytique pour préparer les examens d\'admission.',
    instructor_name: 'Dr. Jean-Pierre Durand',
    price: 150.00,
    pdf_url: '/uploads/math-syllabus.pdf',
    image_url: 'https://images.unsplash.com/photo-1509228468518-180dd4864904?auto=format&fit=crop&q=80&w=600',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  },
  {
    id: 'phy-chim-id',
    title: 'Physique-Chimie Générale',
    description: 'Mécanique classique, électricité et magnétisme, optique, réactions acido-basiques et méthodes d\'analyse chimique. Théorie et séances de travaux pratiques.',
    instructor_name: 'Prof. Marie Thérèse Laroche',
    price: 175.00,
    pdf_url: '/uploads/physics-syllabus.pdf',
    image_url: 'https://images.unsplash.com/photo-1532094349884-543bc11b234d?auto=format&fit=crop&q=80&w=600',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  },
  {
    id: 'prof-comp-id',
    title: 'Rédaction Professionnelle & Soft Skills',
    description: 'Maîtriser la prise de parole, la rédaction de rapports administratifs et scientifiques, ainsi que les compétences de négociation pour réussir en milieu universitaire.',
    instructor_name: 'Mme Claire Beaulieu',
    price: 100.00,
    pdf_url: '/uploads/writing-syllabus.pdf',
    image_url: 'https://images.unsplash.com/photo-1552664730-d307ca884978?auto=format&fit=crop&q=80&w=600',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  }
];

const defaultEvents = [
  {
    id: 'evt-col-id',
    title: 'Session Collaborative d\'Oraux de Physique-Chimie',
    description: 'Une session interactive pour s\'exercer aux examens oraux devant jury, avec rétroactions personnalisées de nos professeurs.',
    event_date: new Date(Date.now() + 86400000 * 3).toISOString(),
    location: 'Salle d\'étude Alpha - Campus Port-au-Prince',
    is_online: false,
    meeting_url: '',
    created_at: new Date().toISOString()
  },
  {
    id: 'evt-ori-id',
    title: 'Webinaire d\'Orientation Universitaire',
    description: 'Présentation des filières d\'études porteuses, critères d\'admission aux grandes universités locales et internationales, et opportunités de bourses.',
    event_date: new Date(Date.now() + 86400000 * 7).toISOString(),
    location: 'Zoom Live Session',
    is_online: true,
    meeting_url: 'https://zoom.us/j/example',
    created_at: new Date().toISOString()
  },
  {
    id: 'evt-adm-id',
    title: 'Atelier Préparation aux Examens d’Admission',
    description: 'Stratégies de gestion du temps, décryptage d\'anciens énoncés types et conseils méthodologiques indispensables.',
    event_date: new Date(Date.now() + 86400000 * 10).toISOString(),
    location: 'Auditorium National',
    is_online: false,
    meeting_url: '',
    created_at: new Date().toISOString()
  }
];

const defaultBlogPosts = [
  {
    id: 'blog-med-id',
    title: 'Comment réussir ses examens d\'admission en médecine ou ingénierie',
    slug: 'reussir-examens-admission',
    content: 'Les examens d\'admission représentent la première étape décisive pour intégrer les facultés les plus prestigieuses. Pour réussir, une préparation méthodique est incontournable. \n\n1. Comprendre le format des épreuves : Obtenez les anciens sujets de concours pour vous familiariser avec le style de question.\n2. Élaborer un calendrier d\'étude rigoureux : Consacrez des blocs de temps spécifiques aux matières scientifiques (maths, physique, chimie, biologie).\n3. Maîtriser le stress : Pratiquez des simulations d\'examen chronométrées pour apprendre à gérer votre temps et votre concentration sous pression.',
    cover_image_url: 'https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?auto=format&fit=crop&q=80&w=600',
    published: true,
    published_at: new Date().toISOString(),
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    author_id: null
  },
  {
    id: 'blog-phy-id',
    title: 'Guide d\'étude autonome pour la physique',
    slug: 'guide-etude-physique',
    content: 'La physique n\'est pas une simple récitation de formules, c\'est la compréhension des lois qui réissent notre univers. Pour exceller de manière autonome :\n\n- Privilégiez les schémas mécaniques. Dessinez chaque force pour en comprendre le vecteur.\n- Ne sautez pas les étapes mathématiques dans les démonstrations.\n- Multipliez les exercices pratiques avant d\'apprendre par cœur.\n- Discutez des concepts complexes avec des pairs pour confronter vos idées.',
    cover_image_url: 'https://images.unsplash.com/photo-1636466497217-26a8cbeaf0aa?auto=format&fit=crop&q=80&w=600',
    published: true,
    published_at: new Date().toISOString(),
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    author_id: null
  }
];

export const loadLocalTable = (tableName: string): any[] => {
  const filePath = path.join(uploadsDir, `${tableName}.json`);
  try {
    if (fs.existsSync(filePath)) {
      const content = fs.readFileSync(filePath, 'utf8');
      return JSON.parse(content);
    }
  } catch (err) {
    console.warn(`[Fallback DB] Error reading ${tableName}:`, err);
  }

  // Fallback to seeds
  if (tableName === 'courses') {
    saveLocalTable(tableName, defaultCourses);
    return defaultCourses;
  }
  if (tableName === 'events') {
    saveLocalTable(tableName, defaultEvents);
    return defaultEvents;
  }
  if (tableName === 'blog_posts') {
    saveLocalTable(tableName, defaultBlogPosts);
    return defaultBlogPosts;
  }

  return [];
};

export const saveLocalTable = (tableName: string, data: any[]) => {
  const filePath = path.join(uploadsDir, `${tableName}.json`);
  try {
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf8');
  } catch (err) {
    console.error(`[Fallback DB] Error saving ${tableName}:`, err);
  }
};

export const getLocalById = (tableName: string, id: string): any | null => {
  const list = loadLocalTable(tableName);
  return list.find((item: any) => item.id === id) || null;
};

export const insertLocal = (tableName: string, record: any): any => {
  const list = loadLocalTable(tableName);
  const newRecord = {
    id: record.id || generateUUID(),
    created_at: new Date().toISOString(),
    ...record
  };
  list.unshift(newRecord);
  saveLocalTable(tableName, list);
  return newRecord;
};

export const updateLocal = (tableName: string, id: string, updates: any): any | null => {
  const list = loadLocalTable(tableName);
  const index = list.findIndex((item: any) => item.id === id);
  if (index === -1) return null;

  const updatedRecord = {
    ...list[index],
    ...updates,
    updated_at: new Date().toISOString()
  };
  list[index] = updatedRecord;
  saveLocalTable(tableName, list);
  return updatedRecord;
};

export const deleteLocal = (tableName: string, id: string): boolean => {
  const list = loadLocalTable(tableName);
  const filtered = list.filter((item: any) => item.id !== id);
  if (filtered.length === list.length) return false;
  saveLocalTable(tableName, filtered);
  return true;
};
