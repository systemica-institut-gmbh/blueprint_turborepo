import type { emailTemplateConfig, emailModuleOptions, emailConfigOptions } from '../types/config';
import type { brandingData } from '../interfaces/branding';


export {
  configs,
  setConfig,
  setCustomBranding,
  clearCustomBranding,
  getConfig,
  addConfig,
  updateConfig,
  resolveBranding
} from './config';

// Types
export type {
  emailTemplateConfig,
  emailConfigOptions,
  emailModuleOptions,
  brandingData
};
