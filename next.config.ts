import type { NextConfig } from "next";

// Força webpack em dev para evitar problemas do Turbopack em caminhos com acento (Windows)
process.env.TURBOPACK = "0";
process.env.NEXT_DISABLE_TURBOPACK = "1";

const nextConfig: NextConfig = {
  // Sem config especial aqui; deixamos webpack padrão
};

export default nextConfig;
