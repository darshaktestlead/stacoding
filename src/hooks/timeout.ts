import { setDefaultTimeout } from "@cucumber/cucumber";

// Public websites are slow + have overlays. 60s is realistic and professional.
setDefaultTimeout(120 * 1000);
