import mongoose from 'mongoose';
import { Post, IPost } from '../models/post.model';
import { Comment, IComment } from '../models/comment.model';
import { Hashtag } from '../models/hastag.model';
import { User } from '../models/user.model';
import { notifyPostLike, notifyPostComment } from '../utils/notification';
import { NotFoundError, ForbiddenError, BadRequestError } from '../errors/http-error';
import { CreatePostDtoType, CreateCommentDtoType } from '../dtos/index';
import { paginate } from '../utils/response';

const processHashtags = async (hashtags: string[]) => {
  for (const tag of hashtags) {
    await Hashtag.findOneAndUpdate({ tag }, { $inc: { postCount: 1 } }, { upsert: true });
  }
};

const extractHashtags = (content: string): string[] => {
  const matches = content.match(/#[a-zA-Z0-9_]+/g) || [];
  return matches.map((h) => h.slice(1).toLowerCase());
};

class PostService {
  async createPost(
    authorId: string,
    data: CreatePostDtoType,
    mediaPaths: { url: string; type: 'image' | 'video' }[] = []
  ): Promise<IPost> {
    const hashtags = [
      ...(data.hashtags || []),
      ...extractHashtags(data.content || ''),
    ].map((h) => h.toLowerCase());

    const post = await Post.create({
      author: authorId,
      content: data.content || '',
      media: mediaPaths,
      postType: mediaPaths.length > 1 ? 'multiple' : mediaPaths.length === 1 ? 'image' : 'text',
      visibility: data.visibility || 'public',
      location: data.location || null,
      hashtags: [...new Set(hashtags)],
      tags: data.tags?.map((id) => new mongoose.Types.ObjectId(id)) || [],
    });

    if (hashtags.length) await processHashtags(hashtags);

    return post.populate('author', 'username avatar isOnline');
  }

  async getFeed(userId: string, page = 1, limit = 10) {
    const user = await User.findById(userId);
    if (!user) throw new NotFoundError();
    const friendIds = user.friends.map((id) => id.toString());
    const skip = (page - 1) * limit;

    const filter = {
      $or: [
        { author: userId, visibility: { $in: ['public', 'friends', 'private'] } },
        { author: { $in: friendIds }, visibility: { $in: ['public', 'friends'] } },
        { visibility: 'public', author: { $nin: user.blockedUsers } },
      ],
    };

    const [data, total] = await Promise.all([
      Post.find(filter)
        .populate('author', 'username avatar isOnline')
        .populate('sharedFrom', 'content author media createdAt')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Post.countDocuments(filter),
    ]);

    return paginate(data, total, page, limit);
  }

  async getUserPosts(targetUserId: string, requesterId: string, page = 1, limit = 10) {
    const skip = (page - 1) * limit;
    const visibility = targetUserId === requesterId ? ['public', 'friends', 'private'] : ['public', 'friends'];
    const filter = { author: targetUserId, visibility: { $in: visibility } };

    const [data, total] = await Promise.all([
      Post.find(filter).populate('author', 'username avatar').sort({ createdAt: -1 }).skip(skip).limit(limit),
      Post.countDocuments(filter),
    ]);
    return paginate(data, total, page, limit);
  }

  async getPost(postId: string): Promise<IPost> {
    const post = await Post.findById(postId)
      .populate('author', 'username avatar isOnline')
      .populate('tags', 'username avatar');
    if (!post) throw new NotFoundError('Post not found');
    return post;
  }

  async updatePost(postId: string, authorId: string, data: Partial<CreatePostDtoType>): Promise<IPost> {
    const post = await Post.findOne({ _id: postId, author: authorId });
    if (!post) throw new NotFoundError('Post not found');

    post.content = data.content ?? post.content;
    post.visibility = (data.visibility as any) ?? post.visibility;
    post.location = data.location ?? post.location;
    post.isEdited = true;
    post.editedAt = new Date();
    await post.save();
    return post.populate('author', 'username avatar');
  }

  async deletePost(postId: string, userId: string, role: string): Promise<void> {
    const post = await Post.findById(postId);
    if (!post) throw new NotFoundError('Post not found');
    if (post.author.toString() !== userId && role !== 'admin') throw new ForbiddenError();
    await Promise.all([Post.findByIdAndDelete(postId), Comment.deleteMany({ post: postId })]);
  }

  async reactToPost(postId: string, userId: string, reactionType: string): Promise<{ totalReactions: number; userReaction: string | null }> {
    const post = await Post.findById(postId);
    if (!post) throw new NotFoundError('Post not found');

    const existingIndex = post.reactions.findIndex((r) => r.user.toString() === userId);

    if (existingIndex >= 0) {
      if (post.reactions[existingIndex].type === reactionType) {
        post.reactions.splice(existingIndex, 1); // toggle off
      } else {
        post.reactions[existingIndex].type = reactionType as any;
      }
    } else {
      post.reactions.push({ user: new mongoose.Types.ObjectId(userId), type: reactionType as any, reactedAt: new Date() });
      if (post.author.toString() !== userId) {
        const user = await User.findById(userId).select('username');
        if (user) await notifyPostLike(user.username, userId, post.author.toString(), postId);
      }
    }

    await post.save();
    const userReaction = post.reactions.find((r) => r.user.toString() === userId);
    return { totalReactions: post.reactions.length, userReaction: userReaction?.type || null };
  }

  async sharePost(originalPostId: string, userId: string, content?: string): Promise<IPost> {
    const original = await Post.findById(originalPostId);
    if (!original) throw new NotFoundError('Post not found');
    original.shareCount += 1;
    await original.save();

    return Post.create({ author: userId, content: content || '', sharedFrom: originalPostId, postType: 'text', visibility: 'public' });
  }

  async savePost(postId: string, userId: string): Promise<{ saved: boolean }> {
    const post = await Post.findById(postId);
    if (!post) throw new NotFoundError();
    const isSaved = post.savedBy.map(String).includes(userId);
    if (isSaved) {
      await Post.findByIdAndUpdate(postId, { $pull: { savedBy: userId } });
      return { saved: false };
    }
    await Post.findByIdAndUpdate(postId, { $addToSet: { savedBy: userId } });
    return { saved: true };
  }

  async getSavedPosts(userId: string, page = 1, limit = 10) {
    const skip = (page - 1) * limit;
    const [data, total] = await Promise.all([
      Post.find({ savedBy: userId }).populate('author', 'username avatar').sort({ createdAt: -1 }).skip(skip).limit(limit),
      Post.countDocuments({ savedBy: userId }),
    ]);
    return paginate(data, total, page, limit);
  }

  async pinPost(postId: string, userId: string): Promise<void> {
    const post = await Post.findOne({ _id: postId, author: userId });
    if (!post) throw new NotFoundError();
    post.isPinned = !post.isPinned;
    await post.save();
  }

  // Comments
  async addComment(postId: string, authorId: string, data: CreateCommentDtoType, authorUsername: string): Promise<IComment> {
    const post = await Post.findById(postId);
    if (!post) throw new NotFoundError('Post not found');

    const comment = await Comment.create({
      post: postId,
      author: authorId,
      content: data.content,
      replyTo: data.replyTo ? new mongoose.Types.ObjectId(data.replyTo) : null,
    });

    await Post.findByIdAndUpdate(postId, { $inc: { commentCount: 1 } });

    if (data.replyTo) {
      await Comment.findByIdAndUpdate(data.replyTo, { $addToSet: { replies: comment._id } });
    }

    if (post.author.toString() !== authorId) {
      await notifyPostComment(authorUsername, authorId, post.author.toString(), postId);
    }

    return comment.populate('author', 'username avatar');
  }

  async getComments(postId: string, page = 1, limit = 20) {
    const skip = (page - 1) * limit;
    const filter = { post: postId, replyTo: null };
    const [data, total] = await Promise.all([
      Comment.find(filter)
        .populate('author', 'username avatar')
        .populate({ path: 'replies', populate: { path: 'author', select: 'username avatar' }, options: { limit: 3 } })
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Comment.countDocuments(filter),
    ]);
    return paginate(data, total, page, limit);
  }

  async deleteComment(commentId: string, userId: string, role: string): Promise<void> {
    const comment = await Comment.findById(commentId);
    if (!comment) throw new NotFoundError();
    if (comment.author.toString() !== userId && role !== 'admin') throw new ForbiddenError();
    await Promise.all([
      Comment.findByIdAndDelete(commentId),
      Post.findByIdAndUpdate(comment.post, { $inc: { commentCount: -1 } }),
    ]);
  }

  async searchPosts(query: string, page = 1, limit = 10) {
    const skip = (page - 1) * limit;
    const filter = { $text: { $search: query }, visibility: 'public' };
    const [data, total] = await Promise.all([
      Post.find(filter).populate('author', 'username avatar').sort({ score: { $meta: 'textScore' } }).skip(skip).limit(limit),
      Post.countDocuments(filter),
    ]);
    return paginate(data, total, page, limit);
  }

  async getTrendingHashtags(limit = 10) {
    return Hashtag.find().sort({ postCount: -1 }).limit(limit);
  }

  async getPostsByHashtag(hashtag: string, page = 1, limit = 10) {
    const skip = (page - 1) * limit;
    const filter = { hashtags: hashtag.toLowerCase(), visibility: 'public' };
    const [data, total] = await Promise.all([
      Post.find(filter).populate('author', 'username avatar').sort({ createdAt: -1 }).skip(skip).limit(limit),
      Post.countDocuments(filter),
    ]);
    return paginate(data, total, page, limit);
  }
}

export const postService = new PostService();