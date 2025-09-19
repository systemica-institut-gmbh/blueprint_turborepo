import type { EmailTemplateConfig, EmailModuleOptions, EmailConfigOptions } from './types';
import type { BrandingData } from '../interfaces/branding';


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
  EmailTemplateConfig,
  EmailConfigOptions,
  EmailModuleOptions,
  BrandingData
};
