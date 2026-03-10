import { Router } from 'express';
import { storyController } from '../controllers/story.controller';
import { authenticate } from '../middleware/auth.middleware';
import { validate } from '../middleware/validate.middleware';
import { uploadStoryMedia } from '../config/multer.config';
import { CreateStoryDto } from '../dtos/index';

const router = Router();
router.use(authenticate);

router.get('/feed', storyController.getFeedStories.bind(storyController));
router.get('/mine', storyController.getMyStories.bind(storyController));
router.post('/', uploadStoryMedia, validate(CreateStoryDto), storyController.createStory.bind(storyController));
router.post('/:id/view', storyController.viewStory.bind(storyController));
router.post('/:id/react', storyController.reactToStory.bind(storyController));
router.get('/:id/viewers', storyController.getStoryViewers.bind(storyController));
router.delete('/:id', storyController.deleteStory.bind(storyController));

export default router;