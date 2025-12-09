// routes/post.routes.js
const express = require('express');
const axios = require('axios');

const Post = require('../models/Post');
const auth = require('../middleware/auth');

const router = express.Router();

// Helper: attach Pokemon data
async function attachPokemonMeta(attachExternal) {
  if (!attachExternal || attachExternal.type !== 'pokemon') return null;

  const name = attachExternal.name?.toLowerCase();
  if (!name) return null;

  const url = `https://pokeapi.co/api/v2/pokemon/${name}`;

  const { data } = await axios.get(url); // might throw

  return {
    type: 'pokemon',
    name,
    data,
  };
}

// POST /api/posts  (protected)
router.post('/', auth, async (req, res) => {
  try {
    const { title, content, tags, attachExternal } = req.body;

    if (!title || !content) {
      return res.status(400).json({ message: 'Title and content required' });
    }

    let externalMeta = null;

    // if attachExternal provided, call PokéAPI
    if (attachExternal && attachExternal.type === 'pokemon') {
      try {
        externalMeta = await attachPokemonMeta(attachExternal);
      } catch (err) {
        console.error('PokéAPI error:', err.message);
        return res
          .status(400)
          .json({ message: 'Could not fetch Pokemon data. Check name.' });
      }
    }

    const post = await Post.create({
      title,
      content,
      tags: tags || [],
      author: req.user.id,
      externalMeta,
    });

    res.status(201).json(post);
  } catch (err) {
    console.error('Create post error:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
});

// GET /api/posts  (public, basic)
router.get('/', async (req, res) => {
  try {
    const { page = 1, limit = 10, tag, search } = req.query;

    const query = {};

    if (tag) {
      query.tags = tag;
    }

    if (search) {
      query.$or = [
        { title: { $regex: search, $options: 'i' } },
        { content: { $regex: search, $options: 'i' } },
      ];
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const [posts, total] = await Promise.all([
      Post.find(query)
        .populate('author', 'username email')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(parseInt(limit)),
      Post.countDocuments(query),
    ]);

    res.json({
      total,
      page: parseInt(page),
      limit: parseInt(limit),
      posts,
    });
  } catch (err) {
    console.error('Get posts error:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
});

// GET /api/posts/:id
router.get('/:id', async (req, res) => {
  try {
    const post = await Post.findById(req.params.id).populate(
      'author',
      'username email'
    );

    if (!post) return res.status(404).json({ message: 'Post not found' });

    res.json(post);
  } catch (err) {
    console.error('Get post error:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
});

// PUT /api/posts/:id  (protected)
router.put('/:id', auth, async (req, res) => {
  try {
    const { title, content, tags } = req.body;

    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ message: 'Post not found' });

    // only owner
    if (post.author.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Not allowed' });
    }

    if (title) post.title = title;
    if (content) post.content = content;
    if (tags) post.tags = tags;

    await post.save();
    res.json(post);
  } catch (err) {
    console.error('Update post error:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
});

// DELETE /api/posts/:id  (protected)
router.delete('/:id', auth, async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ message: 'Post not found' });

    if (post.author.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Not allowed' });
    }

    await post.deleteOne();
    res.json({ message: 'Post deleted' });
  } catch (err) {
    console.error('Delete post error:', err.message);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
