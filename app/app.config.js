// Wraps app.json. EXPO_PUBLIC_BASE_PATH (for example /beta) sets the web sub-path for a test publish; unset means the site root.
const baseUrl = (process.env.EXPO_PUBLIC_BASE_PATH ?? '').trim();
module.exports = ({ config }) => ({
  ...config,
  experiments: { ...config.experiments, ...(baseUrl ? { baseUrl } : {}) },
});
