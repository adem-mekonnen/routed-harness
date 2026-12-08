import fs from "node:fs";
import esbuild from "esbuild";
import yaml from "js-yaml";

const policy = yaml.load(fs.readFileSync("config/policy.yaml", "utf8"));
const pricing = JSON.parse(fs.readFileSync("config/pricing.json", "utf8")).models;
const weights = JSON.parse(fs.readFileSync("config/weights.json", "utf8"));

await esbuild.build({
  entryPoints: ["src/index.ts"],
  bundle: true,
  platform: "node",
  format: "esm",
  outfile: "dist/extension.js",
  external: [
    "@earendil-works/pi-coding-agent",
    "@mariozechner/pi-coding-agent",
  ],
  define: {
    __EMBEDDED_POLICY__: JSON.stringify(policy),
    __EMBEDDED_PRICING__: JSON.stringify(pricing),
    __EMBEDDED_WEIGHTS__: JSON.stringify(weights),
  },
});

console.log("Built standalone dist/extension.js with embedded config files.");