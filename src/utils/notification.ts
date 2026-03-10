import { Notification } from '../models/notification.model';
import { NotificationType } from '../types';

interface CreateNotifOptions {
  recipient: string;
  sender?: string;
  type: NotificationType;
  title: string;
  message: string;
  data?: Record<string, unknown>;
  link?: string;
}

export const createNotification = async (opts: CreateNotifOptions) => {
  return Notification.create({
    recipient: opts.recipient,
    sender: opts.sender || null,
    type: opts.type,
    title: opts.title,
    message: opts.message,
    data: opts.data || {},
    link: opts.link || null,
  });
};

export const notifyFriendRequest = (fromUsername: string, fromId: string, toId: string) =>
  createNotification({
    recipient: toId,
    sender: fromId,
    type: NotificationType.FRIEND_REQUEST,
    title: 'New Friend Request',
    message: `${fromUsername} sent you a friend request`,
    data: { fromId },
    link: `/profile/${fromId}`,
  });

export const notifyFriendAccepted = (fromUsername: string, fromId: string, toId: string) =>
  createNotification({
    recipient: toId,
    sender: fromId,
    type: NotificationType.FRIEND_ACCEPTED,
    title: 'Friend Request Accepted',
    message: `${fromUsername} accepted your friend request`,
    link: `/profile/${fromId}`,
  });

export const notifyPostLike = (likerUsername: string, likerId: string, authorId: string, postId: string) =>
  createNotification({
    recipient: authorId,
    sender: likerId,
    type: NotificationType.POST_LIKE,
    title: 'Post Liked',
    message: `${likerUsername} liked your post`,
    data: { postId },
    link: `/posts/${postId}`,
  });

export const notifyPostComment = (commenterUsername: string, commenterId: string, authorId: string, postId: string) =>
  createNotification({
    recipient: authorId,
    sender: commenterId,
    type: NotificationType.POST_COMMENT,
    title: 'New Comment',
    message: `${commenterUsername} commented on your post`,
    data: { postId },
    link: `/posts/${postId}`,
  });

export const notifyNewMessage = (senderUsername: string, senderId: string, recipientId: string, conversationId: string) =>
  createNotification({
    recipient: recipientId,
    sender: senderId,
    type: NotificationType.NEW_MESSAGE,
    title: 'New Message',
    message: `${senderUsername} sent you a message`,
    data: { conversationId },
    link: `/messages/${conversationId}`,
  });