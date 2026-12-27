export type PublicCategoryContext = {
  name: string;
  description?: string;
  unit?: string;
  unitPrice?: number;
  acceptedWasteExamples?: string[];
};

export type PublicAreaContext = {
  name: string;
  city?: string;
  district?: string;
  upazila?: string;
};

export function buildWebsiteContext(input: {
  categories?: PublicCategoryContext[];
  categoriesTotal?: number;
  areas?: PublicAreaContext[];
  areasTotal?: number;
}) {
  const categories = input.categories?.slice(0, 18) ?? [];
  const areas = input.areas?.slice(0, 24) ?? [];
  const parts = [
    "EcoCollect is a smart waste collection and recycling platform. The website provides public information about active waste categories and service areas, and signed-in customers can submit and track pickup requests in their dashboard.",
    "A pickup request form asks the customer to choose an available service area and one or more active waste categories, enter quantities and an address, and select a requested pickup date. A time slot and notes can also be supplied. This assistant cannot submit requests or confirm a pickup.",
    "The category service stores each active category's name, description, unit, unit price, and accepted examples. Use the live list below for category availability and rates; do not generalize from it to unlisted materials.",
    "Request invoices and payment status are shown in the customer's dashboard. The backend supports request payment states UNPAID, PENDING, PAID, FAILED, REFUNDED, and CANCELLED. Payment availability and instructions must be taken from the user's dashboard; do not promise a particular payment method or outcome.",
    "Customers can view recycling records in the authenticated recycling API/dashboard data. Recycling records are created by an administrator or an operator for a completed collection request. The chatbot cannot create or change recycling records.",
    "Helpful pages: /waste-categories for current categories, /dashboard/request-pickup to start a request, /dashboard/requests to view requests, and /dashboard/payments for invoices and payment status. Service-area availability can change; use the active service-area list below when available.",
  ];

  if (input.categories) {
    parts.push(
      `Current active categories${input.categoriesTotal && input.categoriesTotal > categories.length ? ` (showing ${categories.length} of ${input.categoriesTotal})` : ""}: ${categories
        .map((category) => {
          const examples = category.acceptedWasteExamples?.slice(0, 5).join(", ");
          const rate =
            typeof category.unitPrice === "number"
              ? `; rate ${category.unitPrice} BDT per kg (the pickup form labels current rates per kilogram)`
              : "";
          return `${category.name}${category.description ? ` — ${category.description}` : ""}${examples ? `; examples: ${examples}` : ""}${rate}`;
        })
        .join(" | ") || "No active category records were returned."}`,
    );
  } else {
    parts.push("Live active category data is unavailable for this response. Direct the user to /waste-categories and do not guess category names or rates.");
  }

  if (input.areas) {
    parts.push(
      `Current active service areas${input.areasTotal && input.areasTotal > areas.length ? ` (showing ${areas.length} of ${input.areasTotal})` : ""}: ${areas
        .map((area) => [area.name, area.upazila, area.district, area.city].filter(Boolean).join(", "))
        .join(" | ") || "No active service-area records were returned."}`,
    );
  } else {
    parts.push("Live active service-area data is unavailable for this response. Direct the user to the pickup form and do not guess coverage.");
  }

  return `<verified_ecocollect_context>\n${parts.join("\n\n")}\n</verified_ecocollect_context>`;
}
