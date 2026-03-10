import { Request } from 'express';

// ─── Enums ────────────────────────────────────────────────────────────────────

export enum UserRole {
  USER = 'user',
  ADMIN = 'admin',
}

export enum UserStatus {
  ACTIVE = 'active',
  INACTIVE = 'inactive',
  BANNED = 'banned',
}

export enum MessageStatus {
  SENT = 'sent',
  DELIVERED = 'delivered',
  READ = 'read',
}

export enum MessageType {
  TEXT = 'text',
  IMAGE = 'image',
  FILE = 'file',
  SYSTEM = 'system',
}

export enum StoryType {
  IMAGE = 'image',
  VIDEO = 'video',
  TEXT = 'text',
}

export enum PostType {
  TEXT = 'text',
  IMAGE = 'image',
  MULTIPLE = 'multiple',
}

export enum ReactionType {
  LIKE = 'like',
  LOVE = 'love',
  HAHA = 'haha',
  WOW = 'wow',
  SAD = 'sad',
  ANGRY = 'angry',
}

export enum NotificationType {
  FRIEND_REQUEST = 'friend_request',
  FRIEND_ACCEPTED = 'friend_accepted',
  NEW_MESSAGE = 'new_message',
  POST_LIKE = 'post_like',
  POST_COMMENT = 'post_comment',
  COMMENT_REPLY = 'comment_reply',
  POST_MENTION = 'post_mention',
  GROUP_INVITE = 'group_invite',
  STORY_SEEN = 'story_seen',
  SYSTEM = 'system',
}

export enum ConversationType {
  DIRECT = 'direct',
  GROUP = 'group',
}

export enum CallStatus {
  CALLING = 'calling',
  ONGOING = 'ongoing',
  ENDED = 'ended',
  MISSED = 'missed',
  REJECTED = 'rejected',
}

export enum CallType {
  VOICE = 'voice',
  VIDEO = 'video',
}

export enum ReportReason {
  SPAM = 'spam',
  HARASSMENT = 'harassment',
  INAPPROPRIATE = 'inappropriate',
  FAKE = 'fake',
  OTHER = 'other',
}

export enum ReportStatus {
  PENDING = 'pending',
  REVIEWED = 'reviewed',
  RESOLVED = 'resolved',
  DISMISSED = 'dismissed',
}

// ─── Interfaces ───────────────────────────────────────────────────────────────

export interface IUserPayload {
  id: string;
  email: string;
  username: string;
  role: UserRole;
}

export interface ITokenPair {
  accessToken: string;
  refreshToken: string;
}

export interface IPaginationOptions {
  page: number;
  limit: number;
}

export interface IPaginatedResult<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
}

export interface IApiResponse<T = unknown> {
  success: boolean;
  message?: string;
  data?: T;
  error?: string;
}

// ─── Express Extensions ───────────────────────────────────────────────────────

declare global {
  namespace Express {
    interface Request {
      user?: IUserPayload;
    }
  }
}

export interface AuthRequest extends Request {
  user: IUserPayload;
}