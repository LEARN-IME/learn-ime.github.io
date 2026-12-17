// @ts-check
import { defineConfig } from "astro/config";

// SITE_URL e BASE_PATH vêm do workflow de deploy (.github/workflows/deploy.yml).
// Com domínio próprio (ex.: www.learn.com.br), BASE_PATH fica "/".
export default defineConfig({
  site: process.env.SITE_URL || "https://example.github.io",
  base: process.env.BASE_PATH || "/",
  // a página Estudos virou Reuniões: o endereço antigo continua funcionando
  redirects: { "/estudos": "/reunioes" },
});
