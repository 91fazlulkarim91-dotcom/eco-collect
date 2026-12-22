import type { BetterAuthInstance } from "../auth/auth.js";
import { Payment } from "../payments/payment.model.js";
import { RecyclingRecordModel } from "../recycling/recycling.model.js";
import { CollectionRequest, requestStatuses } from "../requests/request.model.js";

type CountMetric = { _id: string; count: number };
type SumMetric = { _id?: null; total: number };
type MonthMetric = { _id: string; count?: number; total?: number };
type CategoryMetric = {
  _id: string;
  requests: number;
  collectedKg: number;
};
type RecyclingMetric = { recycledKg: number; co2SavedKg: number; records: number };

function getLastTwelveMonths(now: Date) {
  return Array.from({ length: 12 }, (_, index) => {
    const date = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 11 + index, 1),
    );
    return {
      date,
      key: date.toISOString().slice(0, 7),
      label: new Intl.DateTimeFormat("en", {
        month: "short",
        timeZone: "UTC",
      }).format(date),
    };
  });
}

function fillMonthSeries(
  months: ReturnType<typeof getLastTwelveMonths>,
  metrics: MonthMetric[],
  field: "count" | "total",
) {
  const values = new Map(metrics.map((metric) => [metric._id, metric[field] ?? 0]));
  return months.map(({ key, label }) => ({
    month: key,
    label,
    value: values.get(key) ?? 0,
  }));
}

export async function getAdminDashboardSummary(
  auth: BetterAuthInstance,
  now = new Date(),
) {
  const start = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 11, 1),
  );
  const end = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1));
  const months = getLastTwelveMonths(now);
  const internalAdapter = (await auth.$context).internalAdapter;
  const scheduledStatuses = ["SCHEDULED", "ASSIGNED", "ACCEPTED"] as const;

  const [
    customers,
    operators,
    totalRequests,
    pendingRequests,
    scheduledPickups,
    completedRequests,
    wasteCollected,
    revenue,
    recyclingMetrics,
    requestStatusesData,
    categoryDistribution,
    monthlyRequestsData,
    monthlyRevenueData,
    monthlyRecyclingData,
    recentRequests,
  ] = await Promise.all([
    internalAdapter.countTotalUsers([{ field: "role", value: "CUSTOMER" }]),
    internalAdapter.countTotalUsers([{ field: "role", value: "OPERATOR" }]),
    CollectionRequest.countDocuments({}),
    CollectionRequest.countDocuments({
      status: { $in: ["REQUESTED", "APPROVED", "PENDING"] },
    }),
    CollectionRequest.countDocuments({
      status: { $in: scheduledStatuses },
      requestedPickupAt: { $gte: now },
    }),
    CollectionRequest.countDocuments({ status: "COMPLETED" }),
    CollectionRequest.aggregate<SumMetric>([
      {
        $match: {
          status: "COMPLETED",
        },
      },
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
    Payment.aggregate<SumMetric>([
      { $match: { status: "PAID" } },
      { $group: { _id: null, total: { $sum: "$amount" } } },
    ]),
    RecyclingRecordModel.aggregate<RecyclingMetric>([
      {
        $group: {
          _id: null,
          recycledKg: { $sum: "$recycledQuantityKg" },
          co2SavedKg: { $sum: "$co2SavedKg" },
          records: { $sum: 1 },
        },
      },
    ]),
    CollectionRequest.aggregate<CountMetric>([
      { $group: { _id: "$status", count: { $sum: 1 } } },
    ]),
    CollectionRequest.aggregate<CategoryMetric>([
      { $match: { status: "COMPLETED" } },
      {
        $project: {
          categoryLines: {
            $cond: [
              { $gt: [{ $size: { $ifNull: ["$items", []] } }, 0] },
              "$items",
              [
                {
                  categorySnapshot: "$categorySnapshot",
                  quantityKg: {
                    $cond: [
                      { $eq: ["$categorySnapshot.unit", "KG"] },
                      "$quantity",
                      0,
                    ],
                  },
                },
              ],
            ],
          },
        },
      },
      { $unwind: "$categoryLines" },
      {
        $group: {
          _id: "$categoryLines.categorySnapshot.name",
          requests: { $sum: 1 },
          collectedKg: { $sum: "$categoryLines.quantityKg" },
        },
      },
      { $sort: { requests: -1, _id: 1 } },
    ]),
    CollectionRequest.aggregate<MonthMetric>([
      { $match: { createdAt: { $gte: start, $lt: end } } },
      {
        $group: {
          _id: {
            $dateToString: {
              format: "%Y-%m",
              date: "$createdAt",
              timezone: "UTC",
            },
          },
          count: { $sum: 1 },
        },
      },
    ]),
    Payment.aggregate<MonthMetric>([
      {
        $match: {
          status: "PAID",
          createdAt: { $gte: start, $lt: end },
        },
      },
      {
        $group: {
          _id: {
            $dateToString: {
              format: "%Y-%m",
              date: "$createdAt",
              timezone: "UTC",
            },
          },
          total: { $sum: "$amount" },
        },
      },
    ]),
    RecyclingRecordModel.aggregate<MonthMetric>([
      { $match: { recordedAt: { $gte: start, $lt: end } } },
      {
        $group: {
          _id: {
            $dateToString: {
              format: "%Y-%m",
              date: "$recordedAt",
              timezone: "UTC",
            },
          },
          total: { $sum: "$recycledQuantityKg" },
        },
      },
    ]),
    CollectionRequest.find({})
      .sort({ createdAt: -1 })
      .limit(6)
      .select(
        "requestNumber customerName categorySnapshot quantity status totalPrice requestedPickupAt createdAt",
      )
      .lean(),
  ]);

  const requestCounts = new Map(
    requestStatusesData.map((item) => [item._id, item.count]),
  );
  const recycling = recyclingMetrics[0];

  return {
    totals: {
      customers,
      operators,
      collectionRequests: totalRequests,
      pendingRequests,
      scheduledPickups,
      completedRequests,
      wasteCollectedKg: wasteCollected[0]?.total ?? 0,
      recycledWasteKg: recycling?.recycledKg ?? 0,
      revenueBdt: revenue[0]?.total ?? 0,
    },
    monthlyRequests: fillMonthSeries(months, monthlyRequestsData, "count").map(
      ({ month, label, value }) => ({ month, label, requests: value }),
    ),
    monthlyRevenue: fillMonthSeries(months, monthlyRevenueData, "total").map(
      ({ month, label, value }) => ({ month, label, revenueBdt: value }),
    ),
    monthlyRecycling: fillMonthSeries(months, monthlyRecyclingData, "total").map(
      ({ month, label, value }) => ({ month, label, recycledKg: value }),
    ),
    categoryDistribution: categoryDistribution.map((item) => ({
      category: item._id || "Uncategorized",
      requests: item.requests,
      collectedKg: item.collectedKg,
    })),
    recyclingStats: {
      recycledWasteKg: recycling?.recycledKg ?? 0,
      co2SavedKg: recycling?.co2SavedKg ?? 0,
      records: recycling?.records ?? 0,
    },
    requestStatusDistribution: requestStatuses.map((status) => ({
      status,
      count: requestCounts.get(status) ?? 0,
    })),
    recentRequests: recentRequests.map((request) => ({
      ...request,
      id: request._id.toString(),
      _id: undefined,
    })),
  };
}

