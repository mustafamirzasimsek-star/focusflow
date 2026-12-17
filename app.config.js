/**
 * Dynamic Expo config wrapper around app.json.
 * Sets experiments.baseUrl ONLY during GitHub Pages static web exports
 * so local development (Expo Go, tunnel, localhost web) remains unaffected.
 */
module.exports = ({ config }) => {
  const browserKey = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (browserKey && !/^sb_publishable_[A-Za-z0-9_-]+$/.test(browserKey)) {
    // Never include the supplied value in output: this can run in CI.
    throw new Error('EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY must contain a Supabase publishable key.');
  }

  const isGitHubPages = process.env.GITHUB_PAGES === 'true';

  if (!isGitHubPages) {
    return config;
  }

  return {
    ...config,
    experiments: {
      ...config.experiments,
      baseUrl: '/focusflow',
    },
  };
};
