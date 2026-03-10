import { Request, Response, NextFunction } from 'express';
import { storyService } from '../services/story.service';
import { sendSuccess, sendCreated, qs } from '../utils/response';
import { IUserPayload } from '../types/index'; // Your app's user type
import { CreateStoryDtoType } from '../dtos/index';

interface AuthRequest extends Request {
  user?: IUserPayload;
}

export class StoryController {
  async createStory(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const mediaPath = req.file ? `/uploads/stories/${req.file.filename}` : undefined;
      const payload = { ...(req.body || {}) } as Record<string, string | undefined>;

      if (!payload.mediaType) {
        if (req.file?.mimetype?.startsWith('video/')) payload.mediaType = 'video';
        else if (req.file) payload.mediaType = 'image';
        else payload.mediaType = 'text';
      }

      if (!payload.textContent && payload.text) {
        payload.textContent = payload.text;
      }

      sendCreated(
        res,
        await storyService.createStory(req.user!.id, payload as CreateStoryDtoType, mediaPath),
        'Story created'
      );
    } catch (e) { next(e); }
  }

  async getFeedStories(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      sendSuccess(res, await storyService.getFeedStories(req.user!.id));
    } catch (e) { next(e); }
  }

  async getMyStories(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      sendSuccess(res, await storyService.getMyStories(req.user!.id));
    } catch (e) { next(e); }
  }

  async viewStory(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const storyId = qs(req.params.id);
      if (!storyId) throw new Error('Invalid story id');

      await storyService.viewStory(storyId, req.user!.id);
      sendSuccess(res, null, 'Story viewed');
    } catch (e) { next(e); }
  }

  async reactToStory(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const storyId = qs(req.params.id);
      if (!storyId) throw new Error('Invalid story id');

      await storyService.reactToStory(storyId, req.user!.id, req.body.emoji);
      sendSuccess(res, null, 'Reaction sent');
    } catch (e) { next(e); }
  }

  async deleteStory(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const storyId = qs(req.params.id);
      if (!storyId) throw new Error('Invalid story id');

      await storyService.deleteStory(storyId, req.user!.id);
      sendSuccess(res, null, 'Story deleted');
    } catch (e) { next(e); }
  }

  async getStoryViewers(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const storyId = qs(req.params.id);
      if (!storyId) throw new Error('Invalid story id');

      sendSuccess(res, await storyService.getStoryViewers(storyId, req.user!.id));
    } catch (e) { next(e); }
  }
}

export const storyController = new StoryController();
