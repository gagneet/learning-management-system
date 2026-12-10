/**
 * PM2 Ecosystem Configuration for LMS Application
 *
 * This configuration follows the healthapp pattern with cluster mode
 * for optimal performance and reliability.
 *
 * Start: pm2 start ecosystem.config.cjs --env production
 * Stop: pm2 stop lms-nextjs
 * Restart: pm2 restart lms-nextjs
 * Logs: pm2 logs lms-nextjs
 * Monitoring: pm2 monit
 */

const path = require('path');
const prodEnv = require('dotenv').config({ path: path.join(__dirname, '.env.production'), quiet: true }).parsed || {};
for (const key of ['DATABASE_URL', 'NEXTAUTH_URL', 'NEXTAUTH_SECRET']) {
  if (!prodEnv[key]) throw new Error(`ecosystem.config.cjs: ${key} missing from .env.production`);
}

const optional = (...keys) => Object.fromEntries(keys.filter((k) => prodEnv[k]).map((k) => [k, prodEnv[k]]));

module.exports = {
  apps: [
    {
      name: 'lms-nextjs',
      script: 'node_modules/next/dist/bin/next',
      args: 'start -p 3001',
      instances: 'max',
      exec_mode: 'cluster',
      watch: false,
      max_memory_restart: '1G',
      // Secrets come from the gitignored .env.production (loaded below), never from this file.
      env_production: {
        NODE_ENV: 'production',
        PORT: 3001,
        NEXT_TELEMETRY_DISABLED: 1,
        DATABASE_URL: prodEnv.DATABASE_URL,
        NEXTAUTH_URL: prodEnv.NEXTAUTH_URL,
        NEXTAUTH_SECRET: prodEnv.NEXTAUTH_SECRET,
        AUTH_TRUST_HOST: 'true',
        // Demo accounts on /login (lib/demo-accounts.ts): on for this pre-launch server; set 'false' before a real launch.
        DEMO_LOGINS: 'true',
        // Optional overrides from .env.production, left out when unset (pm2 would otherwise pass the string "undefined").
        // DEMO_LOGINS there wins over the default above; CLIENT_IP_HEADER names the proxy-set client IP header
        // (lib/request-ip.ts; default x-real-ip). EMAIL_* send session reports to parents (lib/email.ts; no host = no email); ENQUIRY_NOTIFY_TO gets demo requests (WEB-1).
        ...optional('DEMO_LOGINS', 'CLIENT_IP_HEADER', 'EMAIL_SERVER_HOST', 'EMAIL_SERVER_PORT', 'EMAIL_SERVER_USER', 'EMAIL_SERVER_PASSWORD', 'EMAIL_FROM', 'ENQUIRY_NOTIFY_TO'),
      },
      error_file: './logs/pm2-error.log',
      out_file: './logs/pm2-out.log',
      log_date_format: 'YYYY-MM-DD HH:mm:ss Z',
      merge_logs: true,
      autorestart: true,
      max_restarts: 10,
      min_uptime: '10s',
      listen_timeout: 10000,
      kill_timeout: 5000,
      // Health check (optional - requires PM2 Plus or custom implementation)
      // health_check: {
      //   enabled: true,
      //   endpoint: '/api/health',
      //   interval: 30000, // 30 seconds
      //   timeout: 5000
      // }
    }
  ],

  /**
   * Deployment Configuration (Optional)
   *
   * This can be used for automated deployments with PM2 deploy.
   * Uncomment and configure if needed.
   */
  // deploy: {
  //   production: {
  //     user: 'gagneet',
  //     host: 'lms.gagneet.com',
  //     ref: 'origin/master',
  //     repo: 'git@github.com:username/lms.git',
  //     path: '/home/gagneet/lms',
  //     'post-deploy': './scripts/build-and-deploy.sh'
  //   }
  // }
};
