import mongoose, { Document, Model, Schema } from 'mongoose';
import bcrypt from 'bcryptjs';
import { UserRole, UserStatus } from '../types';

export interface IUser extends Document {
  username: string;
  email: string;
  password: string;
  role: UserRole;
  status: UserStatus;

  // Profile
  avatar: string | null;
  coverPhoto: string | null;
  bio: string;
  phone: string | null;
  website: string | null;
  location: string | null;
  dateOfBirth: Date | null;
  gender: 'male' | 'female' | 'other' | null;

  // Status
  isOnline: boolean;
  lastSeen: Date;
  isVerified: boolean;

  // Tokens
  refreshToken: string | null;

  // Social
  friends: mongoose.Types.ObjectId[];
  friendRequests: { from: mongoose.Types.ObjectId; sentAt: Date }[];
  sentFriendRequests: mongoose.Types.ObjectId[];
  blockedUsers: mongoose.Types.ObjectId[];
  followers: mongoose.Types.ObjectId[];
  following: mongoose.Types.ObjectId[];

  // Settings
  settings: {
    notifications: boolean;
    messageNotifications: boolean;
    postNotifications: boolean;
    friendRequestNotifications: boolean;
    profileVisibility: 'public' | 'friends' | 'private';
    lastSeenVisibility: 'everyone' | 'friends' | 'nobody';
    storyVisibility: 'everyone' | 'friends' | 'nobody';
    onlineStatusVisibility: 'everyone' | 'friends' | 'nobody';
    allowMessagesFrom: 'everyone' | 'friends';
  };

  // Methods
  comparePassword(candidate: string): Promise<boolean>;
  toSafeObject(): Partial<IUser>;
}

interface IUserModel extends Model<IUser> {
  findByEmail(email: string): Promise<IUser | null>;
}

const userSchema = new Schema<IUser, IUserModel>(
  {
    username: { type: String, required: true, unique: true, trim: true, minlength: 3, maxlength: 30 },
    email: { type: String, required: true, unique: true, trim: true, lowercase: true },
    password: { type: String, required: true, minlength: 6, select: false },
    role: { type: String, enum: Object.values(UserRole), default: UserRole.USER },
    status: { type: String, enum: Object.values(UserStatus), default: UserStatus.ACTIVE },

    // Profile
    avatar: { type: String, default: null },
    coverPhoto: { type: String, default: null },
    bio: { type: String, maxlength: 300, default: '' },
    phone: { type: String, default: null },
    website: { type: String, default: null },
    location: { type: String, maxlength: 100, default: null },
    dateOfBirth: { type: Date, default: null },
    gender: { type: String, enum: ['male', 'female', 'other', null], default: null },

    // Status
    isOnline: { type: Boolean, default: false },
    lastSeen: { type: Date, default: Date.now },
    isVerified: { type: Boolean, default: false },

    // Tokens
    refreshToken: { type: String, select: false, default: null },

    // Social
    friends: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    friendRequests: [
      { from: { type: Schema.Types.ObjectId, ref: 'User' }, sentAt: { type: Date, default: Date.now } },
    ],
    sentFriendRequests: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    blockedUsers: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    followers: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    following: [{ type: Schema.Types.ObjectId, ref: 'User' }],

    // Settings
    settings: {
      notifications: { type: Boolean, default: true },
      messageNotifications: { type: Boolean, default: true },
      postNotifications: { type: Boolean, default: true },
      friendRequestNotifications: { type: Boolean, default: true },
      profileVisibility: { type: String, enum: ['public', 'friends', 'private'], default: 'public' },
      lastSeenVisibility: { type: String, enum: ['everyone', 'friends', 'nobody'], default: 'everyone' },
      storyVisibility: { type: String, enum: ['everyone', 'friends', 'nobody'], default: 'everyone' },
      onlineStatusVisibility: { type: String, enum: ['everyone', 'friends', 'nobody'], default: 'everyone' },
      allowMessagesFrom: { type: String, enum: ['everyone', 'friends'], default: 'everyone' },
    },
  },
  { timestamps: true, toJSON: { virtuals: true }, toObject: { virtuals: true } }
);

// Virtuals
userSchema.virtual('friendCount').get(function (this: IUser) { return this.friends?.length || 0; });
userSchema.virtual('followerCount').get(function (this: IUser) { return this.followers?.length || 0; });
userSchema.virtual('followingCount').get(function (this: IUser) { return this.following?.length || 0; });

// Indexes (duplicate indexes removed)
userSchema.index({ status: 1 });
userSchema.index({ username: 'text', bio: 'text' });

// Hash password before save
userSchema.pre('save', async function (this: IUser) {
  if (!this.isModified('password')) return;
  this.password = await bcrypt.hash(this.password, 12);
});

// Methods
userSchema.methods.comparePassword = async function (this: IUser, candidate: string): Promise<boolean> {
  return bcrypt.compare(candidate, this.password);
};

userSchema.methods.toSafeObject = function (this: IUser): Partial<IUser> {
  const obj = this.toObject();
  delete obj.password;
  delete obj.refreshToken;
  return obj;
};

// Statics
userSchema.statics.findByEmail = function (this: IUserModel, email: string) {
  return this.findOne({ email }).select('+password +refreshToken');
};

export const User = mongoose.model<IUser, IUserModel>('User', userSchema);