import { defineCliConfig } from 'sanity/cli';

export default defineCliConfig({
  api: {
    projectId: 'trdpi6o8',
    dataset: 'production',
  },
  deployment: {
    appId: 'jd5wosqm5o0sal8i98olt507',
    autoUpdates: true,
  },
});
