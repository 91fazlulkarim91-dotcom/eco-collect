import { Payment } from "../payments/payment.model.js";
import { CollectionRequest } from "../requests/request.model.js";

type TotalResult = { _id?: null; total: number };

export async function getCustomerDashboardSummary(customerId: string) {
  const pendingStatuses = ["REQUESTED", "APPROVED", "PENDING"] as const;
  const scheduledStatuses = ["SCHEDULED", "ASSIGNED", "ACCEPTED"] as const;
  const now = new Date();
  const [
    totalRequests,
    pendingRequests,
    scheduledPickups,
    completedCollections,
    collectedWeight,
    amountPaid,
    recentRequests,
  ] = await Promise.all([
    CollectionRequest.countDocuments({ customerId }),
    CollectionRequest.countDocuments({
      customerId,
      status: { $in: pendingStatuses },
    }),
    CollectionRequest.countDocuments({
      customerId,
      status: { $in: scheduledStatuses },
      requestedPickupAt: { $gte: now },
    }),
    CollectionRequest.countDocuments({ customerId, status: "COMPLETED" }),
    CollectionRequest.aggregate<TotalResult>([
      { $match: { customerId, status: "COMPLETED" } },
      {
        $project: {
          collectedKg: {
            $cond: [
              { $gt: [{ $size: { $ifNull: ["$items", []] } }, 0] },
              { $sum: "$items.quantityKg" },
              {
                $cond: [
                  { $eq: ["$categorySnapshot.unit", "KG"] },
                  "$quantity",
                  0,
                ],
              },
            ],
          },
        },
      },
      { $group: { _id: null, total: { $sum: "$collectedKg" } } },
    ]),
    Payment.aggregate<TotalResult>([
      { $match: { customerId, status: "PAID" } },
      { $group: { _id: null, total: { $sum: "$amount" } } },
    ]),
    CollectionRequest.find({ customerId })
      .sort({ createdAt: -1 })
      .limit(5)
      .lean(),
  ]);
  const paymentRecords = await Payment.find({
    customerId,
    requestId: { $in: recentRequests.map((request) => request._id) },
  })
    .select("requestId status")
    .lean();
  const paymentStatuses = new Map(
    paymentRecords.flatMap((payment) =>
      payment.requestId ? [[payment.requestId.toString(), payment.status] as const] : [],
    ),
  );

  return {
    totals: {
      totalRequests,
      pendingRequests,
      scheduledPickups,
      completedCollections,
      totalWasteCollectedKg: collectedWeight[0]?.total ?? 0,
      totalAmountPaid: amountPaid[0]?.total ?? 0,
    },
    recentRequests: recentRequests.map((request) => ({
      ...request,
      id: request._id.toString(),
      _id: undefined,
      paymentStatus: paymentStatuses.get(request._id.toString()) ?? null,
    })),
  };
}
