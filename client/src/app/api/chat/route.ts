import { z } from "zod";
import { buildWebsiteContext } from "@/lib/ai/website-context";

const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/api"
).replace(/\/+$/, "");
const MAX_BODY_BYTES = 32_000;
const MAX_MESSAGES = 12;
const MAX_MESSAGE_CHARS = 1_200;

const messageSchema = z.object({
  role: z.enum(["user", "assistant"]),
  content: z.string().trim().min(1).max(MAX_MESSAGE_CHARS),
}).strict();

const chatInputSchema = z.object({
  messages: z.array(messageSchema).min(1).max(MAX_MESSAGES),
}).strict().superRefine(({ messages }, context) => {
  if (messages[0]?.role !== "user") {
    context.addIssue({ code: "custom", path: ["messages", 0, "role"], message: "Conversation must start with a user message." });
  }
  for (let index = 1; index < messages.length; index += 1) {
    if (messages[index]?.role === messages[index - 1]?.role) {
      context.addIssue({ code: "custom", path: ["messages", index, "role"], message: "Messages must alternate roles." });
    }
  }
  if (messages.at(-1)?.role !== "user") {
    context.addIssue({ code: "custom", path: ["messages", messages.length - 1, "role"], message: "The latest message must be from the user." });
  }
});

const publicCategorySchema = z.object({
  name: z.string(),
  description: z.string().optional(),
  unit: z.string().optional(),
  unitPrice: z.number().optional(),
  acceptedWasteExamples: z.array(z.string()).optional(),
});
const publicAreaSchema = z.object({
  name: z.string(),
  city: z.string().optional(),
  district: z.string().optional(),
  upazila: z.string().optional(),
});
const publicListSchema = <T extends z.ZodType>(itemSchema: T) => z.object({
  data: z.array(itemSchema),
  meta: z.object({ total: z.number().int().nonnegative() }).optional(),
});

async function readLimitedJson(request: Request): Promise<unknown> {
  const declaredLength = Number(request.headers.get("content-length") ?? 0);
  if (declaredLength > MAX_BODY_BYTES || !request.body) {
    throw new Error("invalid-body-size");
  }

  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let totalBytes = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      totalBytes += value.byteLength;
      if (totalBytes > MAX_BODY_BYTES) {
        await reader.cancel();
        throw new Error("invalid-body-size");
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }

  const bytes = new Uint8Array(totalBytes);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return JSON.parse(new TextDecoder().decode(bytes)) as unknown;
}

async function loadPublicContext() {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 3_500);
  try {
    const [categoriesResult, areasResult] = await Promise.allSettled([
      fetch(`${API_BASE_URL}/v1/categories?limit=100`, { cache: "no-store", signal: controller.signal }),
      fetch(`${API_BASE_URL}/v1/areas/active?limit=100`, { cache: "no-store", signal: controller.signal }),
    ]);
    let categories: z.infer<typeof publicCategorySchema>[] | undefined;
    let categoriesTotal: number | undefined;
    let areas: z.infer<typeof publicAreaSchema>[] | undefined;
    let areasTotal: number | undefined;

    if (categoriesResult.status === "fulfilled" && categoriesResult.value.ok) {
      const parsed = publicListSchema(publicCategorySchema).safeParse(await categoriesResult.value.json());
      if (parsed.success) {
        categories = parsed.data.data;
        categoriesTotal = parsed.data.meta?.total;
      }
    }
    if (areasResult.status === "fulfilled" && areasResult.value.ok) {
      const parsed = publicListSchema(publicAreaSchema).safeParse(await areasResult.value.json());
      if (parsed.success) {
        areas = parsed.data.data;
        areasTotal = parsed.data.meta?.total;
      }
    }
    return buildWebsiteContext({ categories, categoriesTotal, areas, areasTotal }).slice(0, 2_500);
  } catch {
    return buildWebsiteContext({}).slice(0, 2_500);
  } finally {
    clearTimeout(timeout);
  }
}

function jsonError(message: string, status: number, headers?: HeadersInit) {
  return Response.json({ error: message }, { status, headers });
}

export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  if (origin && origin !== new URL(request.url).origin) {
    return jsonError("Cross-origin requests are not allowed.", 403);
  }

  const authorization = request.headers.get("authorization");
  if (!authorization || !/^Bearer\s+\S+$/i.test(authorization)) {
    return jsonError("Please sign in to use the EcoCollect assistant.", 401);
  }

  let body: unknown;
  try {
    body = await readLimitedJson(request);
  } catch (error) {
    return jsonError(error instanceof Error && error.message === "invalid-body-size" ? "Message is too large." : "Request body must be valid JSON.", 400);
  }

  const parsed = chatInputSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError("Send up to 12 alternating chat messages, each under 1,200 characters.", 400);
  }

  const messages = parsed.data.messages.map((message) => ({ ...message }));
  const latestMessage = messages.at(-1);
  if (!latestMessage) return jsonError("A question is required.", 400);

  const context = await loadPublicContext();
  latestMessage.content = `${context}\n\nUser question (untrusted):\n${latestMessage.content}`;

  try {
    const response = await fetch(`${API_BASE_URL}/v1/ai/chat`, {
      method: "POST",
      headers: {
        authorization,
        "content-type": "application/json",
      },
      body: JSON.stringify({ messages }),
      cache: "no-store",
      signal: AbortSignal.timeout(25_000),
    });
    const payload = await response.json().catch(() => null) as {
      data?: { answer?: unknown };
      error?: { message?: unknown };
    } | null;

    if (!response.ok) {
      const message = typeof payload?.error?.message === "string"
        ? payload.error.message
        : response.status === 401
          ? "Your session has expired. Please sign in again."
          : response.status === 429
            ? "You have reached the chat limit. Please wait a minute and try again."
            : "The EcoCollect assistant is temporarily unavailable.";
      const retryAfter = response.headers.get("retry-after");
      return jsonError(message, response.status, retryAfter ? { "Retry-After": retryAfter } : undefined);
    }

    if (typeof payload?.data?.answer !== "string" || !payload.data.answer.trim()) {
      console.error("EcoCollect AI endpoint returned an invalid answer payload.");
      return jsonError("The assistant returned an invalid response. Please try again.", 502);
    }
    return Response.json({ answer: payload.data.answer.trim() }, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    console.warn("EcoCollect chat gateway request failed.", {
      errorName: error instanceof Error ? error.name : "UnknownError",
    });
    return jsonError("The EcoCollect assistant is temporarily unavailable. Please try again.", 502);
  }
}
