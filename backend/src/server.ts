import { createServer } from "node:http";
import { env } from "@/config/env";
import { createApp } from "./app";

const server = createServer(createApp());

// A failed start (for example, the port already taken) arrives here, never in
// the listen callback, so the success message cannot print for it.
server.once("error", (error: NodeJS.ErrnoException) => {
  if (error.code === "EADDRINUSE") {
    console.error(
      `RASAM API did not start: port ${env.port} is already in use. ` +
        "Another backend is probably running; stop it or set a different PORT.",
    );
  } else {
    console.error("RASAM API did not start:", error);
  }
  process.exit(1);
});

server.listen(env.port, () => {
  console.log(`RASAM API listening on http://localhost:${env.port}`);
});
