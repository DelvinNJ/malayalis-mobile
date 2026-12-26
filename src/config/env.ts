export type AppEnvironment = 'local' | 'uat' | 'production';

/**
 * Switch the active backend environment in one place.
 */
export const ACTIVE_ENV: AppEnvironment = 'uat';

interface EnvironmentConfig {
  label: string;
  apiBaseUrl: string;
  reverb: {
    host: string;
    port: number;
    scheme: 'http' | 'https';
  };
}

const ENVIRONMENTS: Record<AppEnvironment, EnvironmentConfig> = {
  local: {
    label: 'LOCAL',
    apiBaseUrl: 'http://127.0.0.1:8000/api/v1',
    reverb: {
      host: '127.0.0.1',
      port: 9000,
      scheme: 'http',
    },
  },
  uat: {
    label: 'UAT',
    apiBaseUrl: 'https://uat.iumami.com/api/v1',
    reverb: {
      host: 'uat.iumami.com',
      port: 443,
      scheme: 'https',
    },
  },
  production: {
    label: 'PROD',
    apiBaseUrl: 'https://iumami.com/api/v1',
    reverb: {
      host: 'iumami.com',
      port: 443,
      scheme: 'https',
    },
  },
};

export const ENV_CONFIG = ENVIRONMENTS[ACTIVE_ENV];
