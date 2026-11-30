import { Router } from 'express';
import authRoutes from '#features/auth/auth.routes';
import userRoutes from '#features/user/user.routes';
import roleRoutes from '#features/role/role.routes';
import subAdminRoutes from '#features/subadmin/subadmin.routes';
import uploadRoutes from '#features/upload/upload.routes';
import categoryRoutes from '#features/category/category.routes';
import productRoutes from '#features/product/product.routes';
import cartRoutes from '#features/cart/cart.routes';
import wishlistRoutes from '#features/wishlist/wishlist.routes';
import addressRoutes from '#features/address/address.routes';
import couponRoutes from '#features/coupon/coupon.routes';
import orderRoutes from '#features/order/order.routes';
import paymentRoutes from '#features/payment/payment.routes';
import reviewRoutes from '#features/review/review.routes';
import sessionTypeRoutes from '#features/sessiontype/sessiontype.routes';
import bookingRoutes from '#features/booking/booking.routes';
import availabilityRoutes from '#features/availability/availability.routes';
import notificationRoutes from '#features/notification/notification.routes';

const router = Router();
router.use('/auth', authRoutes);
router.use('/users', userRoutes);
router.use('/roles', roleRoutes);
router.use('/subadmins', subAdminRoutes);
router.use('/uploads', uploadRoutes);

// ---- crystal shop ----
router.use('/categories', categoryRoutes);
router.use('/products', productRoutes);
router.use('/cart', cartRoutes);
router.use('/wishlist', wishlistRoutes);
router.use('/addresses', addressRoutes);
router.use('/coupons', couponRoutes);
router.use('/orders', orderRoutes);
router.use('/payments', paymentRoutes);
router.use('/reviews', reviewRoutes);

// ---- session booking ----
router.use('/session-types', sessionTypeRoutes);
router.use('/bookings', bookingRoutes);
router.use('/booking-settings', availabilityRoutes);
router.use('/notifications', notificationRoutes);
router.get('/healthy', (req, res) => res.json({ status: 'ok health workinggsssssgssss' }));

// future: /bookings, /blogs, /announcements  (one folder each in src/features)

export default router;
