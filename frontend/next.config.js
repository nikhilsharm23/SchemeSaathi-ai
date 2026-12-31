const backend = (process.env.API_INTERNAL_URL || process.env.NEXT_PUBLIC_API_BASE_URL || 'http://127.0.0.1:8000').replace(/\/$/, '');
module.exports = () => ({
  outputFileTracingRoot: __dirname,
  async rewrites() {
    return [{ source: '/backend-api/:path*', destination: backend + '/api/:path*' }];
  }
});
