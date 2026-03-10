import mongoose, { Document, Schema } from 'mongoose';
import { ReportReason, ReportStatus } from '../types';

export interface IReport extends Document {
  _id: mongoose.Types.ObjectId;
  reporter: mongoose.Types.ObjectId;
  reportedUser: mongoose.Types.ObjectId | null;
  reportedPost: mongoose.Types.ObjectId | null;
  reportedMessage: mongoose.Types.ObjectId | null;
  reportedComment: mongoose.Types.ObjectId | null;
  reason: ReportReason;
  description: string;
  status: ReportStatus;
  reviewedBy: mongoose.Types.ObjectId | null;
  reviewedAt: Date | null;
  adminNote: string | null;
  createdAt: Date;
}

const reportSchema = new Schema<IReport>(
  {
    reporter: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    reportedUser: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    reportedPost: { type: Schema.Types.ObjectId, ref: 'Post', default: null },
    reportedMessage: { type: Schema.Types.ObjectId, ref: 'Message', default: null },
    reportedComment: { type: Schema.Types.ObjectId, ref: 'Comment', default: null },
    reason: { type: String, enum: Object.values(ReportReason), required: true },
    description: { type: String, maxlength: 500, default: '' },
    status: { type: String, enum: Object.values(ReportStatus), default: ReportStatus.PENDING },
    reviewedBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    reviewedAt: { type: Date, default: null },
    adminNote: { type: String, default: null },
  },
  { timestamps: true }
);

reportSchema.index({ status: 1, createdAt: -1 });
reportSchema.index({ reporter: 1 });

export const Report = mongoose.model<IReport>('Report', reportSchema);