const appName = process.env.PM2_APP_NAME || "hermeneus";
const appDir = process.env.APP_DIR || process.cwd();
const appPort = process.env.PORT || "3000";

module.exports = {
  apps: [
    {
      name: appName,
      cwd: appDir,
      script: "node_modules/next/dist/bin/next",
      args: `start -p ${appPort}`,
      instances: Number(process.env.PM2_INSTANCES || 1),
      autorestart: true,
      max_memory_restart: process.env.PM2_MAX_MEMORY || "400M",
      env: {
        NODE_ENV: "production",
        PORT: appPort,
      },
      error_file: process.env.PM2_ERROR_LOG || `${appDir}/logs/err.log`,
      out_file: process.env.PM2_OUT_LOG || `${appDir}/logs/out.log`,
      merge_logs: true,
      time: true,
    },
  ],
};
