import { Category } from "./category.model.js";
import type { CategoryListInput } from "./categories.validation.js";
import { AppError } from "../../utils/app-error.js";
import { escapeRegex, getListOptions } from "../../utils/list-query.js";

const categorySorts = ["name", "slug", "unitPrice", "sortOrder", "createdAt"];

export async function listCategories(
  input: CategoryListInput,
  includeInactive = false,
) {
  const { page, limit, skip, sort } = getListOptions(
    input,
    categorySorts,
    "sortOrder",
    "asc",
  );
  const filter: Record<string, unknown> = {};

  if (!includeInactive) {
    filter.isActive = true;
  } else if (input.isActive !== undefined) {
    filter.isActive = input.isActive === "true";
  }

  if (input.q) {
    const search = new RegExp(escapeRegex(input.q), "i");
    filter.$or = [{ name: search }, { slug: search }, { description: search }];
  }

  const [rows, total] = await Promise.all([
    Category.find(filter)
      .sort(sort as Record<string, 1 | -1>)
      .skip(skip)
      .limit(limit)
      .lean(),
    Category.countDocuments(filter),
  ]);
  return { rows, total, page, limit };
}

export async function getCategory(id: string, includeInactive = false) {
  const filter: Record<string, unknown> = { _id: id };
  if (!includeInactive) filter.isActive = true;
  const category = await Category.findOne(filter).lean();
  if (!category) {
    throw new AppError(404, "CATEGORY_NOT_FOUND", "Waste category not found.");
  }
  return category;
}

export async function createCategory(input: Record<string, unknown>) {
  return Category.create(input);
}

export async function updateCategory(
  id: string,
  input: Record<string, unknown>,
) {
  const category = await Category.findByIdAndUpdate(id, input, {
    new: true,
    runValidators: true,
  }).lean();
  if (!category) {
    throw new AppError(404, "CATEGORY_NOT_FOUND", "Waste category not found.");
  }
  return category;
}
