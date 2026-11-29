import { Router } from 'express';
import { authenticate } from '../middlewares/auth.middleware';
import * as wishlistController from '../controllers/wishlist.controller';

const router = Router();

router.use(authenticate);
router.get('/', wishlistController.getWishlist);
router.put('/:productId', wishlistController.addWishlistProduct);
router.delete('/:productId', wishlistController.removeWishlistProduct);

export default router;
