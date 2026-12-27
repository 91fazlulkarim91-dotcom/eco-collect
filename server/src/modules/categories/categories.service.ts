import { Category } from "./category.model.js";
import type { CategoryListInput } from "./categories.validation.js";
import { AppError } from "../../utils/app-error.js";
import { escapeRegex, getListOptions } from "../../utils/list-query.js";
import { CollectionRequest } from "../requests/request.model.js";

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
  const name = input.name;
  const slug = input.slug;
  if (typeof name === "string" && typeof slug === "string") {
    const duplicate = await Category.exists({
      $or: [{ slug }, { name: new RegExp(`^${escapeRegex(name)}$`, "i") }],
    });
    if (duplicate) throw new AppError(409, "CATEGORY_DUPLICATE", "A category with this name or slug already exists.");
  }
  return Category.create(input);
}

export async function updateCategory(
  id: string,
  input: Record<string, unknown>,
) {
  const name = input.name;
  const slug = input.slug;
  if (typeof name === "string" || typeof slug === "string") {
    const category = await Category.findById(id).select("name slug").lean();
    if (!category) throw new AppError(404, "CATEGORY_NOT_FOUND", "Waste category not found.");
    const duplicate = await Category.exists({
      _id: { $ne: id },
      $or: [
        { slug: typeof slug === "string" ? slug : category.slug },
        { name: new RegExp(`^${escapeRegex(typeof name === "string" ? name : category.name)}$`, "i") },
      ],
    });
    if (duplicate) throw new AppError(409, "CATEGORY_DUPLICATE", "A category with this name or slug already exists.");
  }
  const category = await Category.findByIdAndUpdate(id, input, {
    new: true,
    runValidators: true,
  }).lean();
  if (!category) {
    throw new AppError(404, "CATEGORY_NOT_FOUND", "Waste category not found.");
  }
  return category;
}

export async function deleteCategory(id: string) {
  const used = await CollectionRequest.exists({
    $or: [{ categoryId: id }, { "items.categoryId": id }],
  });
  if (used) {
    throw new AppError(
      409,
      "CATEGORY_IN_USE",
      "Categories used by collection requests cannot be deleted. Deactivate the category to stop new requests.",
    );
  }
  const category = await Category.findByIdAndDelete(id).lean();
  if (!category) {
    throw new AppError(404, "CATEGORY_NOT_FOUND", "Waste category not found.");
  }
  return category;
}
