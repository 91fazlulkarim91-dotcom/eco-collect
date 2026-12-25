import type { RequestHandler } from "express";
import mongoose from "mongoose";
import { AppError } from "../utils/app-error.js";
import { isEligibleSubscriptionStatus } from "../modules/payments/payments.service.js";

function buildUserFilter(userId: string): Record<string, unknown> {
  if (mongoose.Types.ObjectId.isValid(userId)) {
    return {
      $or: [
        { _id: new mongoose.Types.ObjectId(userId) },
        { _id: userId },
        { id: userId },
      ],
    };
  }
  return { $or: [{ _id: userId }, { id: userId }] };
}

/**
 * Reusable server-side authorization middleware for Premium-only routes.
 * Always reads live subscription state from MongoDB instead of trusting
 * client headers, request bodies, or cached JWT claims.
 *
 * Mount after `authenticate(auth)`.
 */
export const requirePremium: RequestHandler = async (
  request,
  _response,
  next,
) => {
  if (!request.authUser) {
    next(new AppError(401, "UNAUTHENTICATED", "Authentication is required."));
    return;
  }

  const database = mongoose.connection.db;
  if (!database) {
    next(
      new AppError(
        503,
        "DATABASE_UNAVAILABLE",
        "Unable to verify subscription status right now.",
      ),
    );
    return;
  }

  const user = await database
    .collection("user")
    .findOne(buildUserFilter(request.authUser.id), {
      projection: { isPremium: 1, subscriptionStatus: 1, isActive: 1 },
    });

  if (!user) {
    next(new AppError(401, "UNAUTHENTICATED", "Authentication is required."));
    return;
  }

  if (user.isActive === false) {
    next(new AppError(403, "ACCOUNT_DEACTIVATED", "This account is deactivated."));
    return;
  }

  const hasEligibleStatus =
    typeof user.subscriptionStatus === "string" &&
    isEligibleSubscriptionStatus(user.subscriptionStatus);

  if (user.isPremium !== true || !hasEligibleStatus) {
    next(
      new AppError(
        403,
        "PREMIUM_REQUIRED",
        "An active Premium subscription is required to access this resource.",
      ),
    );
    return;
  }

  next();
};
