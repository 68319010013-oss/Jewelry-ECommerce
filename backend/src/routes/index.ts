import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { register, login } from '../controllers/authController';
import { listProducts, productDetail, categories } from '../controllers/productController';
import * as shop from '../controllers/shopController';
import * as admin from '../controllers/adminController';
import { requireAuth, requireAdmin } from '../middleware/auth';
import { uploadProduct, uploadSlip } from '../middleware/upload';
import { asyncHandler } from '../utils/http';

const router = Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'ลองเข้าสู่ระบบหรือสมัครสมาชิกบ่อยเกินไป กรุณารอสักครู่' }
});

const orderPaymentLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'ทำรายการคำสั่งซื้อหรือชำระเงินบ่อยเกินไป กรุณารอสักครู่' }
});

router.get('/health', (_req, res) => res.json({ message: 'Jewelry API is running', version: '2.2' }));

router.post('/auth/register', authLimiter, asyncHandler(register));
router.post('/auth/login', authLimiter, asyncHandler(login));

router.get('/products', asyncHandler(listProducts));
router.get('/products/:id', asyncHandler(productDetail));
router.get('/categories', asyncHandler(categories));

router.get('/me', requireAuth, asyncHandler(shop.me));
router.put('/me', requireAuth, asyncHandler(shop.updateProfile));
router.get('/cart', requireAuth, asyncHandler(shop.getCart));
router.post('/cart', requireAuth, asyncHandler(shop.addCart));
router.patch('/cart', requireAuth, asyncHandler(shop.updateCartQty));
router.delete('/cart', requireAuth, asyncHandler(shop.removeCart));

router.post('/orders', requireAuth, orderPaymentLimiter, asyncHandler(shop.placeOrder));
router.get('/orders', requireAuth, asyncHandler(shop.myOrders));
router.post('/orders/:id/cancel', requireAuth, orderPaymentLimiter, asyncHandler(shop.cancelMyOrder));
router.post('/payments', requireAuth, orderPaymentLimiter, uploadSlip.single('slip'), asyncHandler(shop.uploadPayment));
router.get('/payments/:orderId/slip', requireAuth, asyncHandler(shop.getPaymentSlip));

router.get('/admin/products', requireAuth, requireAdmin, asyncHandler(admin.listAllProducts));
router.post('/admin/products', requireAuth, requireAdmin, uploadProduct.single('image'), asyncHandler(admin.addProduct));
router.put('/admin/products/:id', requireAuth, requireAdmin, uploadProduct.single('image'), asyncHandler(admin.updateProduct));
router.delete('/admin/products/:id', requireAuth, requireAdmin, asyncHandler(admin.deleteProduct));
router.patch('/admin/products/:id/restore', requireAuth, requireAdmin, asyncHandler(admin.restoreProduct));
router.get('/admin/orders', requireAuth, requireAdmin, asyncHandler(admin.allOrders));
router.put('/admin/orders/:id', requireAuth, requireAdmin, asyncHandler(admin.updateOrder));

export default router;
