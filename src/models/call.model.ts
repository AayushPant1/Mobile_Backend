import mongoose, { Document, Schema } from 'mongoose';
import { CallStatus, CallType } from '../types';

export interface ICall extends Document {
  _id: mongoose.Types.ObjectId;
  caller: mongoose.Types.ObjectId;
  receiver: mongoose.Types.ObjectId;
  conversation: mongoose.Types.ObjectId | null;
  type: CallType;
  status: CallStatus;
  startedAt: Date | null;
  endedAt: Date | null;
  duration: number; // seconds
  createdAt: Date;
}

const callSchema = new Schema<ICall>(
  {
    caller: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    receiver: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    conversation: { type: Schema.Types.ObjectId, ref: 'Conversation', default: null },
    type: { type: String, enum: Object.values(CallType), required: true },
    status: { type: String, enum: Object.values(CallStatus), default: CallStatus.CALLING },
    startedAt: { type: Date, default: null },
    endedAt: { type: Date, default: null },
    duration: { type: Number, default: 0 },
  },
  { timestamps: true }
);

callSchema.index({ caller: 1, createdAt: -1 });
callSchema.index({ receiver: 1, createdAt: -1 });

export const Call = mongoose.model<ICall>('Call', callSchema);