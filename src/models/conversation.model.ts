import mongoose, { Document, Schema } from 'mongoose';
import { ConversationType } from '../types';

export interface IConversation extends Document {
  _id: mongoose.Types.ObjectId;
  type: ConversationType;
  participants: mongoose.Types.ObjectId[];
  // Group fields
  groupName: string | null;
  groupAvatar: string | null;
  groupDescription: string | null;
  groupAdmin: mongoose.Types.ObjectId | null;
  groupModerators: mongoose.Types.ObjectId[];
  // Last message cache
  lastMessage: mongoose.Types.ObjectId | null;
  lastMessageAt: Date | null;
  lastMessagePreview: string | null;
  // Muted/Pinned per user
  mutedBy: mongoose.Types.ObjectId[];
  pinnedBy: mongoose.Types.ObjectId[];
  // Archived per user
  archivedBy: mongoose.Types.ObjectId[];
  createdAt: Date;
  updatedAt: Date;
}

const conversationSchema = new Schema<IConversation>(
  {
    type: { type: String, enum: Object.values(ConversationType), required: true, default: ConversationType.DIRECT },
    participants: [{ type: Schema.Types.ObjectId, ref: 'User', required: true }],
    groupName: { type: String, maxlength: 50, default: null },
    groupAvatar: { type: String, default: null },
    groupDescription: { type: String, maxlength: 200, default: null },
    groupAdmin: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    groupModerators: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    lastMessage: { type: Schema.Types.ObjectId, ref: 'Message', default: null },
    lastMessageAt: { type: Date, default: null },
    lastMessagePreview: { type: String, default: null },
    mutedBy: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    pinnedBy: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    archivedBy: [{ type: Schema.Types.ObjectId, ref: 'User' }],
  },
  { timestamps: true }
);

conversationSchema.index({ participants: 1 });
conversationSchema.index({ lastMessageAt: -1 });

export const Conversation = mongoose.model<IConversation>('Conversation', conversationSchema);