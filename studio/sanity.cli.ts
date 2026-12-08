import { defineCliConfig } from "sanity/cli";

export default defineCliConfig({
  api: { projectId: "qdobji4t", dataset: "production" },
  /* `npm run deploy` publishes the Studio to https://prescera.sanity.studio */
  studioHost: "prescera",
  deployment: { appId: "xo36awi0f076a9a71t23lyx7" },
});
