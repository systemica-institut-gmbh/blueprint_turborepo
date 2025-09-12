import path from "path";

export const configs: Record<string, any> = {
  default: {
    templateFolderPath: path.resolve(__dirname, "..", "..", "templates", "pdf"),
    headerVariables: {
      formData: {
        senderCompanyNameOfficial: "Systemica Institut",
        documentType: "Document Type",
        documentReference: "Document Reference",
      },
    },
    footerVariables: {
      formData: {
        senderCompanyNameOfficial: "Systemica Institut ",
        senderStreetAddress: "Systemica Institut GmbH",
        senderPlace: "Einsteinstraße 35",
        senderPostCode: "89077 Ulm",
        senderVATorTaxID: "DE328932264",
      },
    },
    cssVariables: {
      "--font-family": "Inter",
      "--font-size": "16px",
      "--letter-spacing": "0",
      "--text-align": "left",
      "--text-color": "#707070",
      "--background-color": "#FFFFFF",
      "--primary-color": "#ea4343",
    },
    MAX_BROWSER_AGE_MS: 60 * 60 * 1000, // 1 hour
    MAX_BROWSER_USAGE: 1000, // e.g., recycle after 1000 PDFs
  },
  incidentManagement: {},
};

let currentConfig = configs.default;

export function setConfig(configKey: keyof typeof configs): void {
  if (configs[configKey]) {
    currentConfig = configs[configKey];
  } else {
    throw new Error(`Config "${configKey}" not found`);
  }
}

export function getConfig() {
  return currentConfig;
}

export function addConfig(configKey: string): void {
  // add config to configs
  configs[configKey] = {};
}

export function updateConfig(
  configKey: string,
  config: Record<string, any>,
): void {
  // update config in configs
  configs[configKey] = config;
}
