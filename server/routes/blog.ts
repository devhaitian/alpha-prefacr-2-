import { Router, Response } from 'express';
import { requireAuth, requireAdmin, AuthenticatedRequest } from '../middleware/auth';
import { supabase } from '../supabase';
import { loadLocalTable, insertLocal, updateLocal, deleteLocal, getLocalById, generateUUID } from './fallback_db';

const router = Router();

// Slugify helper
const slugify = (text: string): string => {
  return text
    .toString()
    .toLowerCase()
    .trim()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, '-')
    .replace(/[^\w-]+/g, '')
    .replace(/--+/g, '-');
};

// Get all posts (admins see all, students/non-admins see published only)
router.get('/', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    let query = supabase.from('blog_posts').select(`
      *,
      author:users (
        first_name,
        last_name
      )
    `);

    if (req.userRole !== 'admin') {
      query = query.eq('published', true);
    }

    const { data: posts, error } = await query.order('created_at', { ascending: false });
    if (error) {
      console.warn('[Blog DB Info] Falling back to local due to query error:', error.message);
      let localPosts = loadLocalTable('blog_posts');
      if (req.userRole !== 'admin') {
        localPosts = localPosts.filter(p => p.published === true);
      }
      return res.json(localPosts);
    }

    if (posts && posts.length > 0) {
      return res.json(posts);
    }
    
    let localPosts = loadLocalTable('blog_posts');
    if (req.userRole !== 'admin') {
      localPosts = localPosts.filter(p => p.published === true);
    }
    return res.json(localPosts);
  } catch (error: any) {
    console.warn('[Blog API Exception] Gracefully falling back to local files:', error.message);
    let localPosts = loadLocalTable('blog_posts');
    if (req.userRole !== 'admin') {
      localPosts = localPosts.filter(p => p.published === true);
    }
    return res.json(localPosts);
  }
});

// Get post by Slug
router.get('/slug/:slug', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { slug } = req.params;
    const { data: post, error } = await supabase
      .from('blog_posts')
      .select(`
        *,
        author:users (
          first_name,
          last_name
        )
      `)
      .eq('slug', slug)
      .single();

    if (error || !post) {
      const local = loadLocalTable('blog_posts');
      const found = local.find(p => p.slug === slug);
      if (found) {
        if (!found.published && req.userRole !== 'admin') {
          return res.status(403).json({ error: 'Accès interdit. Article non publié.' });
        }
        return res.json(found);
      }
      return res.status(404).json({ error: 'Article introuvable.' });
    }

    // Check authorization if unpublished
    if (!post.published && req.userRole !== 'admin') {
      return res.status(403).json({ error: 'Accès interdit. Article non publié.' });
    }

    return res.json(post);
  } catch (error: any) {
    const local = loadLocalTable('blog_posts');
    const found = local.find(p => p.slug === req.params.slug);
    if (found) {
      if (!found.published && req.userRole !== 'admin') {
        return res.status(403).json({ error: 'Accès interdit. Article non publié.' });
      }
      return res.json(found);
    }
    return res.status(500).json({ error: error.message });
  }
});

// Get post by ID
router.get('/:id', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { data: post, error } = await supabase
      .from('blog_posts')
      .select(`
        *,
        author:users (
          first_name,
          last_name
        )
      `)
      .eq('id', req.params.id)
      .single();

    if (error || !post) {
      const found = getLocalById('blog_posts', req.params.id);
      if (found) {
        if (!found.published && req.userRole !== 'admin') {
          return res.status(403).json({ error: 'Accès interdit. Article non publié.' });
        }
        return res.json(found);
      }
      return res.status(404).json({ error: 'Article introuvable.' });
    }

    if (!post.published && req.userRole !== 'admin') {
      return res.status(403).json({ error: 'Accès interdit. Article non publié.' });
    }

    return res.json(post);
  } catch (error: any) {
    const found = getLocalById('blog_posts', req.params.id);
    if (found) {
      if (!found.published && req.userRole !== 'admin') {
        return res.status(403).json({ error: 'Accès interdit. Article non publié.' });
      }
      return res.json(found);
    }
    return res.status(500).json({ error: error.message });
  }
});

// Create post - Admin only
router.post('/', requireAuth, requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { title, content, cover_image_url, published } = req.body;

    if (!title || !content) {
      return res.status(400).json({ error: 'Le titre et le contenu sont requis.' });
    }

    const baseSlug = slugify(title);
    
    // Ensure slug uniqueness
    let finalSlug = baseSlug;
    let isUnique = false;
    let attempts = 0;
    const local = loadLocalTable('blog_posts');
    
    while (!isUnique && attempts < 10) {
      const existsLocal = local.find(p => p.slug === finalSlug);
      if (!existsLocal) {
        isUnique = true;
      } else {
        attempts++;
        finalSlug = `${baseSlug}-${Math.round(Math.random() * 1000)}`;
      }
    }

    const isPublished = !!published;
    const postId = generateUUID();
    
    const newPostObj = {
      id: postId,
      author_id: req.user.id,
      title,
      slug: finalSlug,
      content,
      cover_image_url: cover_image_url || '',
      published: isPublished,
      published_at: isPublished ? new Date().toISOString() : null,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };

    // Save locally
    const localSaved = insertLocal('blog_posts', newPostObj);

    try {
      const { data: post, error } = await supabase
        .from('blog_posts')
        .insert(newPostObj)
        .select()
        .single();

      if (error) {
        console.warn('[Blog Insert Exception - Local fallback used]:', error.message);
      } else if (post) {
        return res.status(201).json({
          message: 'Article de blog créé avec succès (Synchronisé avec Supabase).',
          post
        });
      }
    } catch (dbErr: any) {
      console.warn('[Blog Sync Exception Blocked]:', dbErr.message);
    }

    return res.status(201).json({
      message: 'Article de blog créé avec succès (Sauvegardé localement).',
      post: localSaved
    });
  } catch (error: any) {
    return res.status(400).json({ error: error.message });
  }
});

// Update post - Admin only
router.put('/:id', requireAuth, requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { title, content, cover_image_url, published } = req.body;

    const existingLocal = getLocalById('blog_posts', req.params.id);
    let updatedSlug = existingLocal ? existingLocal.slug : slugify(title || 'post');
    if (title && existingLocal && title !== existingLocal.title) {
      updatedSlug = slugify(title);
    }

    const isCurrentlyPublished = published !== undefined ? !!published : (existingLocal ? existingLocal.published : false);
    let publishedAt = existingLocal ? existingLocal.published_at : null;
    if (isCurrentlyPublished && (!existingLocal || !existingLocal.published)) {
      publishedAt = new Date().toISOString();
    } else if (!isCurrentlyPublished) {
      publishedAt = null;
    }

    const updatedLocal = updateLocal('blog_posts', req.params.id, {
      title: title ?? undefined,
      slug: title ? updatedSlug : undefined,
      content: content ?? undefined,
      cover_image_url: cover_image_url ?? undefined,
      published: published !== undefined ? isCurrentlyPublished : undefined,
      published_at: publishedAt
    });

    try {
      const { data: post, error } = await supabase
        .from('blog_posts')
        .update({
          title: title ?? undefined,
          slug: title ? updatedSlug : undefined,
          content: content ?? undefined,
          cover_image_url: cover_image_url ?? undefined,
          published: published !== undefined ? isCurrentlyPublished : undefined,
          published_at: publishedAt,
          updated_at: new Date().toISOString()
        })
        .eq('id', req.params.id)
        .select()
        .single();

      if (error) {
        console.warn('[Blog Update Exception - Local fallback used]:', error.message);
      } else if (post) {
        return res.json({
          message: 'Article mis à jour avec succès (Synchronisé avec Supabase).',
          post
        });
      }
    } catch (dbErr: any) {
      console.warn('[Blog Update Blocked]:', dbErr.message);
    }

    if (!updatedLocal && !existingLocal) {
      return res.status(404).json({ error: 'Article introuvable.' });
    }

    return res.json({
      message: 'Article mis à jour avec succès (Sauvegardé localement).',
      post: updatedLocal
    });
  } catch (error: any) {
    return res.status(400).json({ error: error.message });
  }
});

// Delete post - Admin only
router.delete('/:id', requireAuth, requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const deletedLocal = deleteLocal('blog_posts', req.params.id);

    try {
      const { error } = await supabase
        .from('blog_posts')
        .delete()
        .eq('id', req.params.id);

      if (error) {
        console.warn('[Blog Delete error from Supabase - local applied]:', error.message);
      }
    } catch (dbErr: any) {
      console.warn('[Blog Supabase Delete execution blocked]:', dbErr.message);
    }

    return res.json({ message: 'Article supprimé avec succès.' });
  } catch (error: any) {
    return res.status(500).json({ error: error.message });
  }
});

export default router;
