import { z } from 'zod';

// ─── Auth ────────────────────────────────────────────────────────────────────

export const RegisterDto = z.object({
  username: z
    .string()
    .min(3, 'Username must be at least 3 characters')
    .max(30, 'Username cannot exceed 30 characters')
    .regex(/^[a-zA-Z0-9_]+$/, 'Username can only contain letters, numbers, underscores'),
  email: z.string().email('Invalid email'),
  password: z.string().min(6, 'Password must be at least 6 characters').max(50),
  phone: z.string().optional(),
  bio: z.string().max(300).optional(),
  dateOfBirth: z.string().optional(),
  gender: z.enum(['male', 'female', 'other']).optional(),
});

export const LoginDto = z.object({
  email: z.string().email('Invalid email'),
  password: z.string().min(1, 'Password is required'),
});

export const ChangePasswordDto = z.object({
  currentPassword: z.string().min(1),
  newPassword: z.string().min(6, 'New password must be at least 6 characters').max(50),
});

// ─── Profile ─────────────────────────────────────────────────────────────────

export const UpdateProfileDto = z.object({
  username: z.string().min(3).max(30).optional(),
  bio: z.string().max(300).optional(),
  phone: z.string().optional(),
  website: z.string().url().optional().or(z.literal('')),
  location: z.string().max(100).optional(),
  dateOfBirth: z.string().optional(),
  gender: z.enum(['male', 'female', 'other']).optional(),
});

export const UpdateSettingsDto = z.object({
  notifications: z.boolean().optional(),
  messageNotifications: z.boolean().optional(),
  postNotifications: z.boolean().optional(),
  friendRequestNotifications: z.boolean().optional(),
  profileVisibility: z.enum(['public', 'friends', 'private']).optional(),
  lastSeenVisibility: z.enum(['everyone', 'friends', 'nobody']).optional(),
  storyVisibility: z.enum(['everyone', 'friends', 'nobody']).optional(),
  onlineStatusVisibility: z.enum(['everyone', 'friends', 'nobody']).optional(),
  allowMessagesFrom: z.enum(['everyone', 'friends']).optional(),
});

// ─── Post ────────────────────────────────────────────────────────────────────

export const CreatePostDto = z.object({
  content: z.string().max(5000).optional(),
  visibility: z.enum(['public', 'friends', 'private']).optional(),
  location: z.string().max(100).optional(),
  hashtags: z.array(z.string()).optional(),
  tags: z.array(z.string()).optional(),
});

export const UpdatePostDto = z.object({
  content: z.string().max(5000).optional(),
  visibility: z.enum(['public', 'friends', 'private']).optional(),
  location: z.string().max(100).optional(),
});

export const ReactPostDto = z.object({
  type: z.enum(['like', 'love', 'haha', 'wow', 'sad', 'angry']),
});

// ─── Comment ─────────────────────────────────────────────────────────────────

export const CreateCommentDto = z.object({
  content: z.string().min(1, 'Comment cannot be empty').max(1000),
  replyTo: z.string().optional(),
});

// ─── Story ───────────────────────────────────────────────────────────────────

export const CreateStoryDto = z.object({
  textContent: z.string().max(500).optional(),
  backgroundColor: z.string().optional(),
  fontStyle: z.string().optional(),
  caption: z.string().max(200).optional(),
  visibility: z.enum(['everyone', 'friends', 'close_friends']).optional(),
  mediaType: z.enum(['image', 'video', 'text']).optional(),
});

// ─── Message ─────────────────────────────────────────────────────────────────

export const SendMessageDto = z.object({
  content: z.string().max(5000).optional(),
  conversationId: z.string().optional(),
  receiverId: z.string().optional(),
  replyTo: z.string().optional(),
  messageType: z.enum(['text', 'image', 'file', 'system']).optional(),
}).refine((d) => d.content || d.receiverId || d.conversationId, {
  message: 'content, conversationId or receiverId is required',
});

export const CreateGroupDto = z.object({
  groupName: z.string().min(1, 'Group name required').max(50),
  participantIds: z.array(z.string()).min(1),
  groupDescription: z.string().max(200).optional(),
});

// ─── Report ──────────────────────────────────────────────────────────────────

export const CreateReportDto = z.object({
  reportedUser: z.string().optional(),
  reportedPost: z.string().optional(),
  reportedComment: z.string().optional(),
  reportedMessage: z.string().optional(),
  reason: z.enum(['spam', 'harassment', 'inappropriate', 'fake', 'other']),
  description: z.string().max(500).optional(),
});

// ─── Types ───────────────────────────────────────────────────────────────────

export type RegisterDtoType = z.infer<typeof RegisterDto>;
export type LoginDtoType = z.infer<typeof LoginDto>;
export type UpdateProfileDtoType = z.infer<typeof UpdateProfileDto>;
export type UpdateSettingsDtoType = z.infer<typeof UpdateSettingsDto>;
export type CreatePostDtoType = z.infer<typeof CreatePostDto>;
export type CreateCommentDtoType = z.infer<typeof CreateCommentDto>;
export type CreateStoryDtoType = z.infer<typeof CreateStoryDto>;
export type SendMessageDtoType = z.infer<typeof SendMessageDto>;
export type CreateGroupDtoType = z.infer<typeof CreateGroupDto>;
export type CreateReportDtoType = z.infer<typeof CreateReportDto>;
