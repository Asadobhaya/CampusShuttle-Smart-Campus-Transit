import { Notification } from '../models/Notification.js';
import { AppError, asyncHandler } from '../utils/errors.js';

export const listMyNotifications = asyncHandler(async (req, res) => {
  const userId = req.user._id.toString();

  const notifications = await Notification.find({
    $or: [{ targetUser: req.user._id }, { targetRole: { $in: ['ALL', req.user.role] } }],
  })
    .populate('targetRoute', 'name code')
    .sort({ createdAt: -1 })
    .limit(40);

  const items = notifications.map((n) => {
    const obj = n.toJSON();
    const isRead = (n.readBy || []).some((entry) => entry.user.toString() === userId);
    delete obj.readBy;
    return { ...obj, isRead };
  });

  const unreadCount = items.filter((i) => !i.isRead).length;

  res.status(200).json({
    success: true,
    unreadCount,
    notifications: items,
  });
});

export const markNotificationRead = asyncHandler(async (req, res) => {
  const notification = await Notification.findById(req.params.id);
  if (!notification) throw new AppError('Notification not found.', 404);

  const alreadyRead = notification.readBy.some(
    (entry) => entry.user.toString() === req.user._id.toString()
  );

  if (!alreadyRead) {
    notification.readBy.push({ user: req.user._id, readAt: new Date() });
    await notification.save();
  }

  res.status(200).json({ success: true, message: 'Notification marked as read.' });
});

export const markAllNotificationsRead = asyncHandler(async (req, res) => {
  await Notification.updateMany(
    {
      $or: [{ targetUser: req.user._id }, { targetRole: { $in: ['ALL', req.user.role] } }],
      'readBy.user': { $ne: req.user._id },
    },
    {
      $push: { readBy: { user: req.user._id, readAt: new Date() } },
    }
  );

  res.status(200).json({ success: true, message: 'All notifications marked as read.' });
});
