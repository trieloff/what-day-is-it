// Static site, no Worker code. The account comes from the environment, so that nothing
// lands in the wrong one: CLOUDFLARE_ACCOUNT_ID=… npx cf@latest deploy ./public
export default {
  accountId: process.env.CLOUDFLARE_ACCOUNT_ID,
  worker: {
    name: 'twenty-six-dates',
    compatibilityDate: '2026-12-22',
    assets: { notFoundHandling: '404-page' },
  },
};
