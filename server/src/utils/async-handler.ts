import type { RequestHandler } from "express";

export function asyncHandler(
  handler: (
    ...args: Parameters<RequestHandler>
  ) => Promise<void>,
): RequestHandler {
  return (request, response, next) => {
    void handler(request, response, next).catch(next);
  };
}
