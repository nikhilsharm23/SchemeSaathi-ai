const backend = (process.env.API_INTERNAL_URL || process.env.NEXT_PUBLIC_API_BASE_URL || 'http://127.0.0.1:8000').replace(/\/$/, '');
const { PHASE_DEVELOPMENT_SERVER } = require('next/constants');
module.exports = phase => ({
  outputFileTracingRoot: __dirname,
  distDir: phase === PHASE_DEVELOPMENT_SERVER ? '.next' : '.next-production',
  async rewrites() {
    return [{ source: '/backend-api/:path*', destination: backend + '/api/:path*' }];
  }
});
