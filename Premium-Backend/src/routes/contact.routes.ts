import { Router } from 'express';
import { asyncHandler } from '../utils/asyncHandler';
import { sendResponse } from '../utils/ApiResponse';
import { ApiError } from '../utils/ApiError';
import { validateBody } from '../middlewares/validate.middleware';
import { contactSchema } from '../validators/contact.validator';
import { EmailService } from '../services/email.service';

const router = Router();

/**
 * @swagger
 * /contact:
 *   post:
 *     summary: Send a message to the shop owner
 *     tags: [Contact]
 *     security: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name, email, message]
 *             properties:
 *               name: { type: string }
 *               email: { type: string }
 *               subject: { type: string }
 *               message: { type: string }
 *     responses:
 *       200:
 *         description: Message sent
 *       502:
 *         description: Email could not be delivered
 */
router.post(
  '/',
  validateBody(contactSchema),
  asyncHandler(async (req, res) => {
    try {
      await EmailService.sendContactEmail(req.body);
    } catch (error) {
      console.error('Contact email failed to send:', error);
      // Don't claim success when the message was not delivered.
      throw new ApiError(502, "We couldn't send your message right now. Please try again, or email us directly.");
    }

    sendResponse(res, 200, 'Message sent successfully');
  })
);

export default router;
