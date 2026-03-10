import mongoose from 'mongoose';
import { Story, IStory } from '../models/story.model';
import { User } from '../models/user.model';
import { NotFoundError, ForbiddenError } from '../errors/http-error';
import { CreateStoryDtoType } from '../dtos/index';

class StoryService {
  async createStory(authorId: string, data: CreateStoryDtoType, mediaPath?: string): Promise<IStory> {
    return Story.create({
      author: authorId,
      mediaUrl: mediaPath || null,
      mediaType: data.mediaType,
      textContent: data.textContent || null,
      backgroundColor: data.backgroundColor || null,
      fontStyle: data.fontStyle || null,
      caption: data.caption || null,
      visibility: data.visibility || 'everyone',
    });
  }

  async getFeedStories(userId: string) {
    const user = await User.findById(userId);
    if (!user) throw new NotFoundError();

    const friendIds = user.friends.map((id) => id.toString());
    const now = new Date();

    const stories = await Story.find({
      isActive: true,
      expiresAt: { $gt: now },
      $or: [
        { author: userId },
        { author: { $in: friendIds }, visibility: { $in: ['everyone', 'friends'] } },
        { visibility: 'everyone', author: { $nin: user.blockedUsers } },
      ],
    })
      .populate('author', 'username avatar isOnline')
      .sort({ createdAt: -1 });

    // Group by author
    const grouped: Record<string, { author: any; stories: IStory[] }> = {};
    for (const story of stories) {
      const authorId = (story.author as any)._id.toString();
      if (!grouped[authorId]) {
        grouped[authorId] = { author: story.author, stories: [] };
      }
      grouped[authorId].stories.push(story);
    }

    return Object.values(grouped);
  }

  async getMyStories(userId: string) {
    return Story.find({ author: userId, isActive: true }).sort({ createdAt: -1 });
  }

  async viewStory(storyId: string, viewerId: string): Promise<void> {
    const story = await Story.findById(storyId);
    if (!story) throw new NotFoundError('Story not found');

    const alreadyViewed = story.views.some((v) => v.user.toString() === viewerId);
    if (!alreadyViewed) {
      await Story.findByIdAndUpdate(storyId, {
        $addToSet: { views: { user: new mongoose.Types.ObjectId(viewerId) } },
      });
    }
  }

  async reactToStory(storyId: string, userId: string, emoji: string): Promise<void> {
    const story = await Story.findById(storyId);
    if (!story) throw new NotFoundError();
    await Story.findByIdAndUpdate(storyId, {
      $pull: { reactions: { user: new mongoose.Types.ObjectId(userId) } },
    });
    await Story.findByIdAndUpdate(storyId, {
      $addToSet: { reactions: { user: new mongoose.Types.ObjectId(userId), emoji } },
    });
  }

  async deleteStory(storyId: string, userId: string): Promise<void> {
    const story = await Story.findById(storyId);
    if (!story) throw new NotFoundError();
    if (story.author.toString() !== userId) throw new ForbiddenError();
    await Story.findByIdAndUpdate(storyId, { isActive: false });
  }

  async getStoryViewers(storyId: string, userId: string) {
    const story = await Story.findById(storyId).populate('views.user', 'username avatar');
    if (!story) throw new NotFoundError();
    if (story.author.toString() !== userId) throw new ForbiddenError('Only author can see viewers');
    return story.views;
  }
}

export const storyService = new StoryService();