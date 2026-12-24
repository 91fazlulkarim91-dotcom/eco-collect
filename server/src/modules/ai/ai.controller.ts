
import type { RequestHandler } from "express";
import { asyncHandler } from "../../utils/async-handler.js";
import { getValidatedInput } from "../../utils/validated-input.js";
import type { AssistantMessageInput } from "./ai.validation.js";
import { askEcoCollectAssistant } from "./ai.service.js";

export const assistantMessageController: RequestHandler = asyncHandler(
  async (_request, response) => {
    const input = getValidatedInput<AssistantMessageInput>(response);

    const answer = await askEcoCollectAssistant(input.messages);

    response.status(200).json({
      data: {
        answer,
      },
    });
  },
);
