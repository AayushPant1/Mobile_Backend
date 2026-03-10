import mongoose, { Document, Schema } from 'mongoose';
import { MessageStatus, MessageType } from '../types';

export interface IMessage extends Document {
  _id: mongoose.Types.ObjectId;
  conversation: mongoose.Types.ObjectId;
  sender: mongoose.Types.ObjectId;
  content: string;
  messageType: MessageType;
  mediaUrl: string | null;
  mediaType: string | null;
  status: MessageStatus;
  readBy: { user: mongoose.Types.ObjectId; readAt: Date }[];
  deliveredTo: mongoose.Types.ObjectId[];
  deletedFor: mongoose.Types.ObjectId[];
  isDeletedForEveryone: boolean;
  isEdited: boolean;
  editedAt: Date | null;
  replyTo: mongoose.Types.ObjectId | null;
  reactions: { user: mongoose.Types.ObjectId; emoji: string }[];
  forwardedFrom: mongoose.Types.ObjectId | null;
  createdAt: Date;
  updatedAt: Date;
}

const messageSchema = new Schema<IMessage>(
  {
    conversation: { type: Schema.Types.ObjectId, ref: 'Conversation', required: true },
    sender: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    content: { type: String, maxlength: 5000, default: '' },
    messageType: { type: String, enum: Object.values(MessageType), default: MessageType.TEXT },
    mediaUrl: { type: String, default: null },
    mediaType: { type: String, default: null },
    status: { type: String, enum: Object.values(MessageStatus), default: MessageStatus.SENT },
    readBy: [
      {
        user: { type: Schema.Types.ObjectId, ref: 'User' },
        readAt: { type: Date, default: Date.now },
      },
    ],
    deliveredTo: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    deletedFor: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    isDeletedForEveryone: { type: Boolean, default: false },
    isEdited: { type: Boolean, default: false },
    editedAt: { type: Date, default: null },
    replyTo: { type: Schema.Types.ObjectId, ref: 'Message', default: null },
    reactions: [
      {
        user: { type: Schema.Types.ObjectId, ref: 'User' },
        emoji: { type: String },
      },
    ],
    forwardedFrom: { type: Schema.Types.ObjectId, ref: 'Message', default: null },
  },
  { timestamps: true }
);

messageSchema.index({ conversation: 1, createdAt: -1 });
messageSchema.index({ sender: 1 });

export const Message = mongoose.model<IMessage>('Message', messageSchema);