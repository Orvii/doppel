import hero from "./scenes/hero"
import actionCache from "./scenes/action-cache"
import textOnly from "./scenes/text-only"
import perception from "./scenes/perception"
import agentHarness from "./scenes/agent-harness"
import promptDemo from "./scenes/prompt-demo"
import workflowReplay from "./scenes/workflow-replay"
import safety from "./scenes/safety"
import parallelDesktops from "./scenes/parallel-desktops"
import installation from "./scenes/installation"
import footer from "./scenes/footer"
import { logo, logoDark, logoLight, favicon, wordmark, logoAnimated } from "./scenes/brand"

/** Output path (relative to the repository root) → builder. */
export const assets: Record<string, () => string> = {
  "assets/animations/hero.svg": hero,
  "assets/animations/action-cache.svg": actionCache,
  "assets/animations/text-only.svg": textOnly,
  "assets/animations/perception.svg": perception,
  "assets/animations/agent-harness.svg": agentHarness,
  "assets/animations/prompt-demo.svg": promptDemo,
  "assets/animations/workflow-replay.svg": workflowReplay,
  "assets/animations/safety.svg": safety,
  "assets/animations/parallel-desktops.svg": parallelDesktops,
  "assets/animations/installation.svg": installation,
  "assets/animations/footer.svg": footer,
  "assets/brand/logo.svg": logo,
  "assets/brand/logo-dark.svg": logoDark,
  "assets/brand/logo-light.svg": logoLight,
  "assets/brand/favicon.svg": favicon,
  "assets/brand/wordmark.svg": wordmark,
  "assets/brand/logo-animated.svg": logoAnimated,
}
