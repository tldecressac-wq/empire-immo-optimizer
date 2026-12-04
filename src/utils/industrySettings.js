import { loadLocal, saveLocal } from "./api";

export const DEFAULT_INDUSTRY_SETTINGS = {
  productivity: "100",
  soldPercent: "100",
  saleFee: "0",
  costMultiplier: "1",
  extraCost: "0"
};

export function loadIndustrySettings() {
  return {
    ...DEFAULT_INDUSTRY_SETTINGS,
    ...loadLocal("industry_settings", {})
  };
}

export function saveIndustrySettings(settings) {
  saveLocal("industry_settings", {
    ...DEFAULT_INDUSTRY_SETTINGS,
    ...settings
  });
}
