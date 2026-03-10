import { Server, Socket } from 'socket.io';
import jwt from 'jsonwebtoken';
import { config } from '../config';
import { User } from '../models/user.model';
import { messageService } from '../services/message.service';
import { storyService } from '../services/story.service';
import { IUserPayload } from '../types';

interface AuthSocket extends Socket {
  userId: string;
  username: string;
  role: string;
}

// In-memory online tracking
export const onlineUsers = new Map<string, string>(); // userId -> socketId
export const typingUsers = new Map<string, Set<string>>(); // conversationId -> Set of userIds

export const initializeSocket = (io: Server): void => {
  // Auth middleware
  io.use(async (socket: any, next) => {
    try {
      const token = socket.handshake.auth?.token || socket.handshake.headers?.authorization?.replace('Bearer ', '');
      if (!token) return next(new Error('Authentication required'));

      const payload = jwt.verify(token, config.jwt.secret) as IUserPayload;
      const user = await User.findById(payload.id).select('username role status');
      if (!user || user.status === 'banned') return next(new Error('Access denied'));

      socket.userId = payload.id;
      socket.username = user.username;
      socket.role = user.role;
      next();
    } catch {
      next(new Error('Invalid token'));
    }
  });

  io.on('connection', async (socket: any) => {
    const userId: string = socket.userId;
    const username: string = socket.username;

    console.log(`🟢 ${username} connected [${socket.id}]`);

    // Register online
    onlineUsers.set(userId, socket.id);
    await User.findByIdAndUpdate(userId, { isOnline: true, lastSeen: new Date() });

    // Join personal room
    socket.join(`user:${userId}`);

    // Notify friends that user is online
    const user = await User.findById(userId).select('friends');
    if (user?.friends) {
      const friendSocketIds = user.friends
        .map((fid) => onlineUsers.get(fid.toString()))
        .filter(Boolean) as string[];
      if (friendSocketIds.length) {
        io.to(friendSocketIds).emit('user:online', { userId, username });
      }
    }

    // ─── Conversations ────────────────────────────────────────────────────────

    socket.on('conversation:join', (conversationId: string) => {
      socket.join(`conversation:${conversationId}`);
    });

    socket.on('conversation:leave', (conversationId: string) => {
      socket.leave(`conversation:${conversationId}`);
    });

    // ─── Messaging ────────────────────────────────────────────────────────────

    socket.on('message:send', async (data: {
      content?: string;
      conversationId?: string;
      receiverId?: string;
      replyTo?: string;
      messageType?: string;
    }) => {
      try {
        const message = await messageService.sendMessage(userId, username, {
          content: data.content,
          conversationId: data.conversationId,
          receiverId: data.receiverId,
          replyTo: data.replyTo,
          messageType: data.messageType as any,
        });

        // Emit to everyone in the conversation
        io.to(`conversation:${message.conversation}`).emit('message:new', message);

        // Push notification to offline participants if direct message
        if (data.receiverId) {
          const receiverSocketId = onlineUsers.get(data.receiverId);
          if (receiverSocketId) {
            io.to(receiverSocketId).emit('notification:new', {
              type: 'new_message',
              title: 'New Message',
              message: `${username} sent you a message`,
              data: { conversationId: message.conversation, senderId: userId },
            });
          }
        }
      } catch (err: any) {
        socket.emit('error', { event: 'message:send', message: err.message });
      }
    });

    socket.on('message:edit', async (data: { messageId: string; content: string; conversationId: string }) => {
      try {
        const message = await messageService.editMessage(data.messageId, userId, data.content);
        io.to(`conversation:${data.conversationId}`).emit('message:edited', message);
      } catch (err: any) {
        socket.emit('error', { event: 'message:edit', message: err.message });
      }
    });

    socket.on('message:delete', async (data: { messageId: string; conversationId: string; forEveryone: boolean }) => {
      try {
        await messageService.deleteMessage(data.messageId, userId, data.forEveryone);
        if (data.forEveryone) {
          io.to(`conversation:${data.conversationId}`).emit('message:deleted', {
            messageId: data.messageId,
            conversationId: data.conversationId,
          });
        }
      } catch (err: any) {
        socket.emit('error', { event: 'message:delete', message: err.message });
      }
    });

    socket.on('message:react', async (data: { messageId: string; conversationId: string; emoji: string }) => {
      try {
        await messageService.reactToMessage(data.messageId, userId, data.emoji);
        io.to(`conversation:${data.conversationId}`).emit('message:reacted', {
          messageId: data.messageId,
          userId,
          username,
          emoji: data.emoji,
        });
      } catch (err: any) {
        socket.emit('error', { event: 'message:react', message: err.message });
      }
    });

    socket.on('message:read', (data: { conversationId: string }) => {
      socket.to(`conversation:${data.conversationId}`).emit('message:read', {
        conversationId: data.conversationId,
        readBy: userId,
        readAt: new Date(),
      });
    });

    // ─── Typing ───────────────────────────────────────────────────────────────

    socket.on('typing:start', (data: { conversationId: string }) => {
      if (!typingUsers.has(data.conversationId)) typingUsers.set(data.conversationId, new Set());
      typingUsers.get(data.conversationId)!.add(userId);
      socket.to(`conversation:${data.conversationId}`).emit('typing:start', {
        userId, username, conversationId: data.conversationId,
      });
    });

    socket.on('typing:stop', (data: { conversationId: string }) => {
      typingUsers.get(data.conversationId)?.delete(userId);
      socket.to(`conversation:${data.conversationId}`).emit('typing:stop', {
        userId, conversationId: data.conversationId,
      });
    });

    // ─── Stories ──────────────────────────────────────────────────────────────

    socket.on('story:view', async (data: { storyId: string }) => {
      try {
        await storyService.viewStory(data.storyId, userId);
        // Optionally notify story author
      } catch { /* ignore */ }
    });

    // ─── Friend requests (real-time) ──────────────────────────────────────────

    socket.on('friend:request', (data: { toId: string }) => {
      const toSocket = onlineUsers.get(data.toId);
      if (toSocket) {
        io.to(toSocket).emit('friend:request', {
          from: { id: userId, username },
        });
      }
    });

    socket.on('friend:accepted', (data: { toId: string }) => {
      const toSocket = onlineUsers.get(data.toId);
      if (toSocket) {
        io.to(toSocket).emit('friend:accepted', { by: { id: userId, username } });
      }
    });

    // ─── Calls (signaling) ────────────────────────────────────────────────────

    socket.on('call:initiate', (data: { receiverId: string; callType: 'voice' | 'video'; offer: unknown }) => {
      const receiverSocket = onlineUsers.get(data.receiverId);
      if (receiverSocket) {
        io.to(receiverSocket).emit('call:incoming', {
          callerId: userId,
          callerUsername: username,
          callType: data.callType,
          offer: data.offer,
        });
      } else {
        socket.emit('call:missed', { receiverId: data.receiverId });
      }
    });

    socket.on('call:answer', (data: { callerId: string; answer: unknown }) => {
      const callerSocket = onlineUsers.get(data.callerId);
      if (callerSocket) io.to(callerSocket).emit('call:answered', { answer: data.answer });
    });

    socket.on('call:reject', (data: { callerId: string }) => {
      const callerSocket = onlineUsers.get(data.callerId);
      if (callerSocket) io.to(callerSocket).emit('call:rejected', { by: userId });
    });

    socket.on('call:end', (data: { peerId: string }) => {
      const peerSocket = onlineUsers.get(data.peerId);
      if (peerSocket) io.to(peerSocket).emit('call:ended', { by: userId });
    });

    socket.on('call:ice-candidate', (data: { peerId: string; candidate: unknown }) => {
      const peerSocket = onlineUsers.get(data.peerId);
      if (peerSocket) io.to(peerSocket).emit('call:ice-candidate', { candidate: data.candidate, from: userId });
    });

    // ─── Online users list ────────────────────────────────────────────────────

    socket.on('users:online', (callback: (ids: string[]) => void) => {
      if (typeof callback === 'function') callback(Array.from(onlineUsers.keys()));
    });

    // ─── Disconnect ───────────────────────────────────────────────────────────

    socket.on('disconnect', async () => {
      console.log(`🔴 ${username} disconnected`);
      onlineUsers.delete(userId);
      await User.findByIdAndUpdate(userId, { isOnline: false, lastSeen: new Date() });

      // Notify friends offline
      if (user?.friends) {
        const friendSocketIds = user.friends
          .map((fid) => onlineUsers.get(fid.toString()))
          .filter(Boolean) as string[];
        if (friendSocketIds.length) {
          io.to(friendSocketIds).emit('user:offline', { userId });
        }
      }

      // Clean up typing
      for (const [convId, users] of typingUsers.entries()) {
        if (users.has(userId)) {
          users.delete(userId);
          io.to(`conversation:${convId}`).emit('typing:stop', { userId, conversationId: convId });
        }
      }
    });
  });
};