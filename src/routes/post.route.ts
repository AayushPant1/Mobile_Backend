import { Router } from 'express';
import { postController } from '../controllers/post.controller';
import { authenticate, optionalAuth } from '../middleware/auth.middleware';
import { validate } from '../middleware/validate.middleware';
import { uploadPostMedia } from '../config/multer.config';
import { CreatePostDto, CreateCommentDto, ReactPostDto } from '../dtos/index';

const router = Router();

// Public with optional auth
router.get('/trending-hashtags', postController.getTrendingHashtags.bind(postController));
router.get('/hashtag/:tag', optionalAuth, postController.getPostsByHashtag.bind(postController));
router.get('/search', optionalAuth, postController.searchPosts.bind(postController));
router.get('/user/:userId', optionalAuth, postController.getUserPosts.bind(postController));
router.get('/:id', optionalAuth, postController.getPost.bind(postController));
router.get('/:id/comments', optionalAuth, postController.getComments.bind(postController));

// Protected
router.use(authenticate);
router.get('/', postController.getFeed.bind(postController));
router.post('/', uploadPostMedia, validate(CreatePostDto), postController.createPost.bind(postController));
router.get('/me/saved', postController.getSavedPosts.bind(postController));
router.put('/:id', uploadPostMedia, validate(CreatePostDto), postController.updatePost.bind(postController));
router.delete('/:id', postController.deletePost.bind(postController));
router.post('/:id/react', validate(ReactPostDto), postController.reactToPost.bind(postController));
router.post('/:id/share', postController.sharePost.bind(postController));
router.post('/:id/save', postController.savePost.bind(postController));
router.put('/:id/pin', postController.pinPost.bind(postController));
router.post('/:id/comments', validate(CreateCommentDto), postController.addComment.bind(postController));
router.delete('/:id/comments/:commentId', postController.deleteComment.bind(postController));

export default router;
