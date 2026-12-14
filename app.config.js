/**
 * Dynamic Expo config wrapper around app.json.
 * Sets experiments.baseUrl ONLY during GitHub Pages static web exports
 * so local development (Expo Go, tunnel, localhost web) remains unaffected.
 */
module.exports = ({ config }) => {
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
