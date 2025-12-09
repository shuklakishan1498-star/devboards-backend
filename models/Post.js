// models/Post.js
const mongoose = require('mongoose');

const externalMetaSchema = new mongoose.Schema(
  {
    type: String, // e.g. "pokemon"
    name: String,
    data: Object,
  },
  { _id: false }
);

const postSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },
    content: {
      type: String,
      required: true,
    },
    tags: [
      {
        type: String,
        trim: true,
      },
    ],
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    externalMeta: externalMetaSchema,
  },
  { timestamps: true }
);

module.exports = mongoose.model('Post', postSchema);
