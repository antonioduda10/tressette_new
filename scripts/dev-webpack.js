#!/usr/bin/env node
// Força uso de webpack em dev, evitando Turbopack (que está travando em caminhos com acentos no Windows)
process.env.NEXT_DISABLE_TURBOPACK = "1";
process.env.NEXT_PRIVATE_USE_TURBOPACK = "0";
process.env.NEXT_FORCE_WEBPACK = "1";
process.env.TURBOPACK = "0";
process.env.NEXT_PRIVATE_BUILD_WORKER = "";
process.env.NEXT_PRIVATE_MINIMAL_MODE = "";

const argv = process.argv.slice(2);
let hostname = process.env.HOST || "0.0.0.0";
let port = parseInt(process.env.PORT || "3000", 10);

for (let i = 0; i < argv.length; i += 1) {
  const arg = argv[i];
  if ((arg === "--hostname" || arg === "--host") && argv[i + 1]) {
    hostname = argv[i + 1];
    i += 1;
  }
  if (arg === "--port" && argv[i + 1]) {
    const parsed = parseInt(argv[i + 1], 10);
    if (!Number.isNaN(parsed)) {
      port = parsed;
    }
    i += 1;
  }
}

require("next/dist/cli/next-dev").nextDev({
  turbo: false,
  hostname,
  port,
});
