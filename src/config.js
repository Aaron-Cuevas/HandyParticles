export const CONFIG = {
  PARTICLE_COUNT: 7000,
  POINT_SIZE: 0.032,
  ANIMATION_SCALE: 1.25,
  TEMPLATE_INDEX: 0,
  EFFECT_KEY: "calma",
  BRAND_KEY: "technical_arts",
  CAMERA_Z: 6.2
};

export const BRAND_PRESETS = {
  technical_arts: { label: "Technical Arts", hueOffset: 0.10, text: "TECHNICAL ARTS" },
  redspot:        { label: "Redspot",       hueOffset: 0.58, text: "REDSPOT" },
  neutral:        { label: "Neutral",       hueOffset: 0.35, text: "PARTÍCULAS" }
};

export function cycleBrand(currentKey) {
  const keys = Object.keys(BRAND_PRESETS);
  const i = Math.max(0, keys.indexOf(currentKey));
  return keys[(i + 1) % keys.length];
}
