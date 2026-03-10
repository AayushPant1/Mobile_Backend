import { Request, Response, NextFunction } from 'express';
import { messageService } from '../services/message.service';
import { sendSuccess, sendCreated} from '../utils/response';
import { IUserPayload } from '../types/index';
 import {  qs, qn } from '../utils/query';// your user payload type

interface AuthRequest extends Request {
  user?: IUserPayload;
}

export class MessageController {
  async sendMessage(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const mediaPath = req.file ? `/uploads/messages/${req.file.filename}` : undefined;
      sendCreated(res, await messageService.sendMessage(req.user!.id, req.user!.username, req.body, mediaPath));
    } catch (e) { next(e); }
  }

  async getMessages(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const conversationId = qs(req.params.conversationId);
      if (!conversationId) throw new Error('Invalid conversation id');

      const page = qn(req.query.page) ?? 1;
      const limit = qn(req.query.limit) ?? 30;
      sendSuccess(res, await messageService.getMessages(conversationId, req.user!.id, page, limit));
    } catch (e) { next(e); }
  }

  async getConversations(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      sendSuccess(res, await messageService.getUserConversations(req.user!.id));
    } catch (e) { next(e); }
  }

  async createGroup(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const avatarPath = req.file ? `/uploads/groups/${req.file.filename}` : undefined;
      sendCreated(res, await messageService.createGroup(req.user!.id, req.body, avatarPath), 'Group created');
    } catch (e) { next(e); }
  }

  async editMessage(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const messageId = qs(req.params.id);
      if (!messageId) throw new Error('Invalid message id');

      sendSuccess(res, await messageService.editMessage(messageId, req.user!.id, req.body.content), 'Message edited');
    } catch (e) { next(e); }
  }

  async deleteMessage(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const messageId = qs(req.params.id);
      if (!messageId) throw new Error('Invalid message id');

      const forEveryone = qs(req.query.forEveryone) === 'true';
      await messageService.deleteMessage(messageId, req.user!.id, forEveryone);
      sendSuccess(res, null, 'Message deleted');
    } catch (e) { next(e); }
  }

  async reactToMessage(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const messageId = qs(req.params.id);
      if (!messageId) throw new Error('Invalid message id');

      await messageService.reactToMessage(messageId, req.user!.id, req.body.emoji);
      sendSuccess(res, null, 'Reaction sent');
    } catch (e) { next(e); }
  }

  async forwardMessage(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const messageId = qs(req.params.id);
      if (!messageId) throw new Error('Invalid message id');

      const toConversationId = qs(req.body.toConversationId);
      if (!toConversationId) throw new Error('Invalid target conversation');

      sendCreated(res, await messageService.forwardMessage(messageId, req.user!.id, toConversationId));
    } catch (e) { next(e); }
  }

  async muteConversation(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const conversationId = qs(req.params.id);
      if (!conversationId) throw new Error('Invalid conversation id');

      await messageService.muteConversation(conversationId, req.user!.id);
      sendSuccess(res, null, 'Mute toggled');
    } catch (e) { next(e); }
  }

  async archiveConversation(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const conversationId = qs(req.params.id);
      if (!conversationId) throw new Error('Invalid conversation id');

      await messageService.archiveConversation(conversationId, req.user!.id);
      sendSuccess(res, null, 'Archive toggled');
    } catch (e) { next(e); }
  }

  async getArchivedConversations(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      sendSuccess(res, await messageService.getArchivedConversations(req.user!.id));
    } catch (e) { next(e); }
  }

  async leaveGroup(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const groupId = qs(req.params.id);
      if (!groupId) throw new Error('Invalid group id');

      await messageService.leaveGroup(groupId, req.user!.id);
      sendSuccess(res, null, 'Left group');
    } catch (e) { next(e); }
  }

  async addGroupMember(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const groupId = qs(req.params.id);
      if (!groupId) throw new Error('Invalid group id');

      const userId = qs(req.body.userId);
      if (!userId) throw new Error('Invalid user id');

      await messageService.addGroupMember(groupId, req.user!.id, userId);
      sendSuccess(res, null, 'Member added');
    } catch (e) { next(e); }
  }

  async removeGroupMember(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const groupId = qs(req.params.id);
      if (!groupId) throw new Error('Invalid group id');

      const userId = qs(req.body.userId);
      if (!userId) throw new Error('Invalid user id');

      await messageService.removeGroupMember(groupId, req.user!.id, userId);
      sendSuccess(res, null, 'Member removed');
    } catch (e) { next(e); }
  }

  async searchMessages(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const conversationId = qs(req.params.conversationId);
      if (!conversationId) throw new Error('Invalid conversation id');

      const q = qs(req.query.q) ?? '';
      sendSuccess(res, await messageService.searchMessages(conversationId, req.user!.id, q));
    } catch (e) { next(e); }
  }
}

export const messageController = new MessageController();