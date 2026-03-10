import mongoose, { Document, Schema } from 'mongoose';
import { PostType, ReactionType } from '../types';

export interface IReaction {
  user: mongoose.Types.ObjectId;
  type: ReactionType;
  reactedAt: Date;
}

export interface IPost extends Document {
  _id: mongoose.Types.ObjectId;
  author: mongoose.Types.ObjectId;
  content: string;
  media: { url: string; type: 'image' | 'video'; thumbnail?: string }[];
  postType: PostType;
  reactions: IReaction[];
  commentCount: number;
  shareCount: number;
  visibility: 'public' | 'friends' | 'private';
  tags: mongoose.Types.ObjectId[]; // tagged users
  hashtags: string[];
  location: string | null;
  isEdited: boolean;
  editedAt: Date | null;
  isPinned: boolean;
  sharedFrom: mongoose.Types.ObjectId | null; // for shares
  savedBy: mongoose.Types.ObjectId[];
  createdAt: Date;
  updatedAt: Date;
}

const postSchema = new Schema<IPost>(
  {
    author: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    content: { type: String, maxlength: 5000, default: '' },
    media: [
      {
        url: { type: String, required: true },
        type: { type: String, enum: ['image', 'video'], required: true },
        thumbnail: String,
      },
    ],
    postType: { type: String, enum: Object.values(PostType), default: PostType.TEXT },
    reactions: [
      {
        user: { type: Schema.Types.ObjectId, ref: 'User' },
        type: { type: String, enum: Object.values(ReactionType) },
        reactedAt: { type: Date, default: Date.now },
      },
    ],
    commentCount: { type: Number, default: 0 },
    shareCount: { type: Number, default: 0 },
    visibility: { type: String, enum: ['public', 'friends', 'private'], default: 'public' },
    tags: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    hashtags: [{ type: String, lowercase: true }],
    location: { type: String, default: null },
    isEdited: { type: Boolean, default: false },
    editedAt: { type: Date, default: null },
    isPinned: { type: Boolean, default: false },
    sharedFrom: { type: Schema.Types.ObjectId, ref: 'Post', default: null },
    savedBy: [{ type: Schema.Types.ObjectId, ref: 'User' }],
  },
  { timestamps: true }
);

postSchema.index({ author: 1, createdAt: -1 });
postSchema.index({ hashtags: 1 });
postSchema.index({ visibility: 1 });
postSchema.index({ content: 'text', hashtags: 'text' });

export const Post = mongoose.model<IPost>('Post', postSchema);