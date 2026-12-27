import type { RequestHandler } from "express";
import type { z } from "zod";
import { asyncHandler } from "../../utils/async-handler.js";
import { sendPage } from "../../utils/list-query.js";
import { serializeRecord } from "../../utils/serialize.js";
import { getValidatedInput } from "../../utils/validated-input.js";
import { getRouteParam } from "../../utils/route-param.js";
import {
  createCategorySchema,
  type CategoryListInput,
  updateCategorySchema,
} from "./categories.validation.js";
import {
  createCategory,
  deleteCategory,
  getCategory,
  listCategories,
  updateCategory,
} from "./categories.service.js";

export const listActiveCategoriesController: RequestHandler = asyncHandler(
  async (_request, response) => {
    const input = getValidatedInput<CategoryListInput>(response);
    const result = await listCategories(input);
    sendPage(
      response,
      result.rows.map(serializeRecord),
      result.total,
      result.page,
      result.limit,
    );
  },
);

export const listManagedCategoriesController: RequestHandler = asyncHandler(
  async (_request, response) => {
    const input = getValidatedInput<CategoryListInput>(response);
    const result = await listCategories(input, true);
    sendPage(
      response,
      result.rows.map(serializeRecord),
      result.total,
      result.page,
      result.limit,
    );
  },
);

export const getCategoryController: RequestHandler = asyncHandler(
  async (request, response) => {
    const category = await getCategory(
      getRouteParam(request, "id"),
      request.authUser?.role === "ADMIN",
    );
    response.status(200).json({ data: serializeRecord(category) });
  },
);

export const createCategoryController: RequestHandler = asyncHandler(
  async (_request, response) => {
    const input = getValidatedInput<z.infer<typeof createCategorySchema>>(response);
    const category = await createCategory(input);
    response.status(201).json({ data: serializeRecord(category.toObject()) });
  },
);

export const updateCategoryController: RequestHandler = asyncHandler(
  async (request, response) => {
    const input = getValidatedInput<z.infer<typeof updateCategorySchema>>(response);
    const category = await updateCategory(getRouteParam(request, "id"), input);
    response.status(200).json({ data: serializeRecord(category) });
  },
);

export const deleteCategoryController: RequestHandler = asyncHandler(
  async (request, response) => {
    await deleteCategory(getRouteParam(request, "id"));
    response.status(204).end();
  },
);
