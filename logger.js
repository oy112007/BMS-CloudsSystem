// 日志配置示例
const winston = require('winston');
const { createLogger, format, transports } = winston;
const { combine, timestamp, printf, colorize, align } = format;

// 自定义日志格式
const logFormat = printf(({ level, message, timestamp, ...metadata }) => {
  let metaString = '';
  if (metadata && Object.keys(metadata).length > 0) {
    metaString = JSON.stringify(metadata);
  }
  return `${timestamp} [${level}] ${message} ${metaString}`;
});

// 创建日志记录器
const logger = createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: combine(
    timestamp({
      format: 'YYYY-MM-DD HH:mm:ss.SSS'
    }),
    align(),
    logFormat
  ),
  defaultMeta: { service: 'cloud-saas-paas' },
  transports: [
    // 控制台输出，带颜色
    new transports.Console({
      format: combine(
        colorize(),
        timestamp({
          format: 'YYYY-MM-DD HH:mm:ss.SSS'
        }),
        align(),
        logFormat
      )
    }),
    // 错误日志文件
    new transports.File({
      filename: 'logs/error.log',
      level: 'error',
      maxsize: 5242880, // 5MB
      maxFiles: 5,
    }),
    // 所有日志文件
    new transports.File({
      filename: 'logs/combined.log',
      maxsize: 5242880, // 5MB
      maxFiles: 10,
    })
  ]
});

// 创建日志目录（如果不存在）
const fs = require('fs');
const path = require('path');
const logDir = path.join(__dirname, 'logs');
if (!fs.existsSync(logDir)) {
  fs.mkdirSync(logDir);
}

// 使用示例:
// logger.info('应用启动');
// logger.error('发生错误', { error: '错误详情', stack: err.stack });
// logger.warn('警告信息');
// logger.debug('调试信息');

module.exports = logger;