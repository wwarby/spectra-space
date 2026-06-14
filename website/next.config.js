/** @type {import('next').NextConfig} */
const nextConfig = {
  transpilePackages: ['lucide-react'],
  outputFileTracingRoot: __dirname,
  webpack: (config, { isServer }) => {
    if (!isServer) {
      config.resolve.alias[
        require.resolve('next/dist/build/polyfills/polyfill-module')
      ] = false;
    }
    return config;
  },
};

module.exports = nextConfig;
