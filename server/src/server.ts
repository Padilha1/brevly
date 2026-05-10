import { buildApp } from "./app.js";
import { env } from "./env.js";
import { sql } from "./db/client.js";

const app = await buildApp();

try {
  await app.listen({
    host: "0.0.0.0",
    port: env.PORT
  });
} catch (error) {
  app.log.error(error);
  await sql.end();
  process.exit(1);
}
