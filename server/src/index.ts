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
    let initialized: Promise<Express>;
    initialized = pending.catch((error: unknown) => {
      if (appPromise === initialized) appPromise = undefined;
      throw error;
    });
    appPromise = initialized;
  }
  return appPromise;
}

const app = express();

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
