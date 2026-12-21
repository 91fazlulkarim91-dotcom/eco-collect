import "dotenv/config";

const port = Number(process.env.PORT);

if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error("PORT must be an integer between 1 and 65535.");
}

const clientOrigin = process.env.CLIENT_ORIGIN;

if (!clientOrigin) {
  throw new Error("CLIENT_ORIGIN must be set.");
}

export const env = {
  clientOrigin,
  port,
};
