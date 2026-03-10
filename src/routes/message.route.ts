import { Router } from 'express';
import { messageController } from '../controllers/message.controller';
import { authenticate } from '../middleware/auth.middleware';
import { validate } from '../middleware/validate.middleware';
import { uploadMessageMedia, uploadGroupAvatar } from '../config/multer.config';
import { SendMessageDto, CreateGroupDto } from '../dtos/index';

const router = Router();
router.use(authenticate);

// Conversations
router.get('/conversations', messageController.getConversations.bind(messageController));
router.get('/conversations/archived', messageController.getArchivedConversations.bind(messageController));
router.post('/conversations/group', uploadGroupAvatar, validate(CreateGroupDto), messageController.createGroup.bind(messageController));
router.get('/conversations/:conversationId/messages', messageController.getMessages.bind(messageController));
router.get('/conversations/:conversationId/search', messageController.searchMessages.bind(messageController));
router.put('/conversations/:id/mute', messageController.muteConversation.bind(messageController));
router.put('/conversations/:id/archive', messageController.archiveConversation.bind(messageController));
router.delete('/conversations/:id/leave', messageController.leaveGroup.bind(messageController));
router.post('/conversations/:id/members', messageController.addGroupMember.bind(messageController));
router.delete('/conversations/:id/members', messageController.removeGroupMember.bind(messageController));

// Messages
router.post('/', uploadMessageMedia, validate(SendMessageDto), messageController.sendMessage.bind(messageController));
router.put('/:id', messageController.editMessage.bind(messageController));
router.delete('/:id', messageController.deleteMessage.bind(messageController));
router.post('/:id/react', messageController.reactToMessage.bind(messageController));
router.post('/:id/forward', messageController.forwardMessage.bind(messageController));

export default router;