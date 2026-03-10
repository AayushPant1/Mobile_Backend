import { Request, Response, NextFunction } from 'express';
import { postService } from '../services/post.service';
import { sendSuccess, sendCreated } from '../utils/response';
import { IUserPayload } from '../types/index'; 
import {  qs, qn } from '../utils/query';// Your user payload type

interface AuthRequest extends Request {
  user?: IUserPayload;
}

export class PostController {
  async createPost(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const files = (req.files as Express.Multer.File[]) || [];
      const mediaPaths = files.map(f => ({ url: `/uploads/posts/${f.filename}`, type: 'image' as const }));
      const post = await postService.createPost(req.user!.id, req.body, mediaPaths);
      sendCreated(res, post, 'Post created');
    } catch (e) { next(e); }
  }

  async getFeed(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const page = qn(req.query.page) || 1;
      const limit = qn(req.query.limit) || 10;
      sendSuccess(res, await postService.getFeed(req.user!.id, page, limit));
    } catch (e) { next(e); }
  }

  async getUserPosts(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = qs(req.params.userId);
      if (!userId) throw new Error('Invalid user id');

      const page = qn(req.query.page) || 1;
      sendSuccess(res, await postService.getUserPosts(userId, req.user!.id, page));
    } catch (e) { next(e); }
  }

  async getPost(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const postId = qs(req.params.id);
      if (!postId) throw new Error('Invalid post id');

      sendSuccess(res, await postService.getPost(postId));
    } catch (e) { next(e); }
  }

  async updatePost(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const postId = qs(req.params.id);
      if (!postId) throw new Error('Invalid post id');

      sendSuccess(res, await postService.updatePost(postId, req.user!.id, req.body), 'Post updated');
    } catch (e) { next(e); }
  }

  async deletePost(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const postId = qs(req.params.id);
      if (!postId) throw new Error('Invalid post id');

      await postService.deletePost(postId, req.user!.id, req.user!.role);
      sendSuccess(res, null, 'Post deleted');
    } catch (e) { next(e); }
  }

  async reactToPost(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const postId = qs(req.params.id);
      if (!postId) throw new Error('Invalid post id');

      sendSuccess(res, await postService.reactToPost(postId, req.user!.id, req.body.type));
    } catch (e) { next(e); }
  }

  async sharePost(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const postId = qs(req.params.id);
      if (!postId) throw new Error('Invalid post id');

      const content = req.body.content || '';
      sendCreated(res, await postService.sharePost(postId, req.user!.id, content));
    } catch (e) { next(e); }
  }

  async savePost(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const postId = qs(req.params.id);
      if (!postId) throw new Error('Invalid post id');

      sendSuccess(res, await postService.savePost(postId, req.user!.id));
    } catch (e) { next(e); }
  }

  async getSavedPosts(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const page = qn(req.query.page) || 1;
      sendSuccess(res, await postService.getSavedPosts(req.user!.id, page));
    } catch (e) { next(e); }
  }

  async pinPost(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const postId = qs(req.params.id);
      if (!postId) throw new Error('Invalid post id');

      sendSuccess(res, await postService.pinPost(postId, req.user!.id), 'Post pin toggled');
    } catch (e) { next(e); }
  }

  async addComment(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const postId = qs(req.params.id);
      if (!postId) throw new Error('Invalid post id');

      sendCreated(res, await postService.addComment(postId, req.user!.id, req.body, req.user!.username), 'Comment added');
    } catch (e) { next(e); }
  }

  async getComments(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const postId = qs(req.params.id);
      if (!postId) throw new Error('Invalid post id');

      const page = qn(req.query.page) || 1;
      sendSuccess(res, await postService.getComments(postId, page));
    } catch (e) { next(e); }
  }

  async deleteComment(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const commentId = qs(req.params.commentId);
      if (!commentId) throw new Error('Invalid comment id');

      await postService.deleteComment(commentId, req.user!.id, req.user!.role);
      sendSuccess(res, null, 'Comment deleted');
    } catch (e) { next(e); }
  }

  async searchPosts(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const q = qs(req.query.q) || '';
      const page = qn(req.query.page) || 1;
      sendSuccess(res, await postService.searchPosts(q, page));
    } catch (e) { next(e); }
  }

  async getTrendingHashtags(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try { sendSuccess(res, await postService.getTrendingHashtags()); } catch (e) { next(e); }
  }

  async getPostsByHashtag(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const tag = qs(req.params.tag);
      if (!tag) throw new Error('Invalid hashtag');

      const page = qn(req.query.page) || 1;
      sendSuccess(res, await postService.getPostsByHashtag(tag, page));
    } catch (e) { next(e); }
  }
}

export const postController = new PostController();