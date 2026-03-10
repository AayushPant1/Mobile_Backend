import mongoose, { Document, Schema } from 'mongoose';
import { StoryType } from '../types';

export interface IStoryView {
  user: mongoose.Types.ObjectId;
  viewedAt: Date;
}

export interface IStory extends Document {
  _id: mongoose.Types.ObjectId;
  author: mongoose.Types.ObjectId;
  mediaUrl: string | null;
  mediaType: StoryType;
  textContent: string | null;
  backgroundColor: string | null;
  fontStyle: string | null;
  caption: string | null;
  views: IStoryView[];
  reactions: { user: mongoose.Types.ObjectId; emoji: string }[];
  visibility: 'everyone' | 'friends' | 'close_friends';
  closeFriends: mongoose.Types.ObjectId[];
  duration: number; // seconds, for video
  expiresAt: Date;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const storySchema = new Schema<IStory>(
  {
    author: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    mediaUrl: { type: String, default: null },
    mediaType: { type: String, enum: Object.values(StoryType), required: true },
    textContent: { type: String, maxlength: 500, default: null },
    backgroundColor: { type: String, default: null },
    fontStyle: { type: String, default: null },
    caption: { type: String, maxlength: 200, default: null },
    views: [
      {
        user: { type: Schema.Types.ObjectId, ref: 'User' },
        viewedAt: { type: Date, default: Date.now },
      },
    ],
    reactions: [
      {
        user: { type: Schema.Types.ObjectId, ref: 'User' },
        emoji: { type: String },
      },
    ],
    visibility: { type: String, enum: ['everyone', 'friends', 'close_friends'], default: 'everyone' },
    closeFriends: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    duration: { type: Number, default: 5 },
    expiresAt: {
      type: Date,
      default: () => new Date(Date.now() + 24 * 60 * 60 * 1000), // 24 hours
    },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

storySchema.index({ author: 1, isActive: 1 });
storySchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 }); // TTL index

export const Story = mongoose.model<IStory>('Story', storySchema);