import mongoose, { Document, Schema } from 'mongoose';

export interface IHashtag extends Document {
  _id: mongoose.Types.ObjectId;
  tag: string;
  postCount: number;
  createdAt: Date;
  updatedAt: Date;
}

const hashtagSchema = new Schema<IHashtag>(
  {
    tag: { type: String, required: true, unique: true, lowercase: true, trim: true },
    postCount: { type: Number, default: 1 },
  },
  { timestamps: true }
);

// Only keep the non-duplicate index
hashtagSchema.index({ postCount: -1 });

export const Hashtag = mongoose.model<IHashtag>('Hashtag', hashtagSchema);