import { Router } from 'express';
import * as profileController from '../controllers/profile.controller';
import { authenticate } from '../middlewares/auth.middleware';
import { validateBody } from '../middlewares/validate.middleware';
import {
  addressSchema,
  changePasswordSchema,
  updateProfileSchema,
} from '../validators/profile.validator';
import { uploadAvatar } from '../middlewares/upload.middleware';

const router = Router();
router.use(authenticate);

/**
 * @swagger
 * /profile:
 *   get:
 *     summary: Get my profile (with addresses)
 *     tags: [Profile]
 *     responses:
 *       200: { description: Profile fetched }
 */
router.get('/', profileController.getMe);

/**
 * @swagger
 * /profile:
 *   patch:
 *     summary: Update profile (multipart for avatar)
 *     tags: [Profile]
 *     requestBody:
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               name: { type: string }
 *               phone: { type: string }
 *               avatar: { type: string, format: binary }
 *     responses:
 *       200: { description: Profile updated }
 */
router.patch(
  '/',
  uploadAvatar,
  validateBody(updateProfileSchema),
  profileController.updateProfile
);

/**
 * @swagger
 * /profile/change-password:
 *   post:
 *     summary: Change password
 *     tags: [Profile]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [currentPassword, newPassword]
 *             properties:
 *               currentPassword: { type: string }
 *               newPassword: { type: string }
 *     responses:
 *       200: { description: Password changed }
 */
router.post(
  '/change-password',
  validateBody(changePasswordSchema),
  profileController.changePassword
);

// Address book
/**
 * @swagger
 * /profile/addresses:
 *   get:
 *     summary: List addresses
 *     tags: [Profile]
 *     responses:
 *       200: { description: Addresses fetched }
 *   post:
 *     summary: Add address
 *     tags: [Profile]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [fullName, phone, street, city, state, postalCode]
 *             properties:
 *               label: { type: string }
 *               fullName: { type: string }
 *               phone: { type: string }
 *               street: { type: string }
 *               city: { type: string }
 *               state: { type: string }
 *               postalCode: { type: string }
 *               country: { type: string }
 *               isDefault: { type: boolean }
 *     responses:
 *       201: { description: Address added }
 */
router.get('/addresses', profileController.listAddresses);
router.post(
  '/addresses',
  validateBody(addressSchema),
  profileController.addAddress
);

/**
 * @swagger
 * /profile/addresses/{id}:
 *   patch:
 *     summary: Update address
 *     tags: [Profile]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               label: { type: string }
 *               fullName: { type: string }
 *               phone: { type: string }
 *               street: { type: string }
 *               city: { type: string }
 *               state: { type: string }
 *               postalCode: { type: string }
 *               country: { type: string }
 *               isDefault: { type: boolean }
 *     responses:
 *       200: { description: Address updated }
 *   delete:
 *     summary: Delete address
 *     tags: [Profile]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Address deleted }
 */
router.patch(
  '/addresses/:id',
  validateBody(addressSchema.partial()),
  profileController.updateAddress
);
router.delete('/addresses/:id', profileController.deleteAddress);

export default router;