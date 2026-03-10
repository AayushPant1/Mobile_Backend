import mongoose, { Document, Schema } from 'mongoose';
import { ReactionType } from '../types';

export interface IComment extends Document {
  _id: mongoose.Types.ObjectId;
  post: mongoose.Types.ObjectId;
  author: mongoose.Types.ObjectId;
  content: string;
  media: string | null;
  reactions: { user: mongoose.Types.ObjectId; type: ReactionType }[];
  replies: mongoose.Types.ObjectId[];
  replyTo: mongoose.Types.ObjectId | null; // parent comment for nested
  isEdited: boolean;
  editedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const commentSchema = new Schema<IComment>(
  {
    post: { type: Schema.Types.ObjectId, ref: 'Post', required: true },
    author: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    content: { type: String, required: true, maxlength: 1000 },
    media: { type: String, default: null },
    reactions: [
      {
        user: { type: Schema.Types.ObjectId, ref: 'User' },
        type: { type: String, enum: Object.values(ReactionType) },
      },
    ],
    replies: [{ type: Schema.Types.ObjectId, ref: 'Comment' }],
    replyTo: { type: Schema.Types.ObjectId, ref: 'Comment', default: null },
    isEdited: { type: Boolean, default: false },
    editedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

commentSchema.index({ post: 1, createdAt: -1 });
commentSchema.index({ author: 1 });

export const Comment = mongoose.model<IComment>('Comment', commentSchema);