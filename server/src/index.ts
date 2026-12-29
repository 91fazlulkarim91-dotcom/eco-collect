import cors from "cors";
import express, { type Express, type RequestHandler } from "express";

let appPromise: Promise<Express> | undefined;

async function initializeApp(): Promise<Express> {
  const [{ connectDatabase }, { createApp }, { createAuth }, mongooseModule] =
    await Promise.all([
      import("./config/database.js"),
      import("./app.js"),
      import("./modules/auth/auth.js"),
      import("mongoose"),
    ]);

  const database = await connectDatabase();
  const auth = createAuth(database, mongooseModule.default.connection.getClient());
  return createApp(auth);
}

function getApp(): Promise<Express> {
  if (!appPromise) {
    const pending = initializeApp();
    const initialized = pending.catch((error: unknown) => {
      if (appPromise === initialized) appPromise = undefined;
      throw error;
    });
    appPromise = initialized;
  }
  return appPromise;
}

const app = express();

// This is the outermost middleware for the Vercel function. Keep it ahead of
// lazy database/auth initialization so preflight and initialization failures
// receive the same CORS headers as responses from the fully initialized app.
app.use(
  cors({
    origin(origin, callback) {
      if (
        origin === "https://eco-collect-odby.vercel.app" ||
        (origin !== undefined &&
          /^http:\/\/(?:localhost|127\.0\.0\.1)(?::\d+)?$/.test(origin))
      ) {
        callback(null, origin);
        return;
      }

      callback(null, false);
    },
    credentials: true,
    methods: ["GET", "POST", "PATCH", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization", "X-XSRF-Token", "Accept"],
    optionsSuccessStatus: 204,
  }),
);

app.get("/", (_request, response) => {
  response.json({
    service: "EcoCollect API",
    status: "running",
    health: "/api/health",
  });
});

const dispatch: RequestHandler = async (request, response, next) => {
  try {
    const initializedApp = await getApp();
    initializedApp(request, response, next);
  } catch (error) {
    console.error(
      "EcoCollect serverless initialization failed:",
      error instanceof Error ? error.name : "UnknownError",
    );
    if (!response.headersSent) {
      response.status(503).json({
        error: {
          code: "SERVICE_UNAVAILABLE",
          message: "The API is temporarily unavailable.",
        },
      });
    }
  }
};

app.use(dispatch);

export default app;
