// 监控配置示例
const client = require('prom-client');

// 创建默认注册表
const register = new client.Registry();

// 启用默认指标收集
client.collectDefaultMetrics({ register });

// 创建自定义指标
const httpRequestDurationMicroseconds = new client.Histogram({
  name: 'http_request_duration_seconds',
  help: 'HTTP请求耗时（秒）',
  labelNames: ['method', 'route', 'status_code'],
  buckets: [0.1, 0.3, 0.5, 0.7, 1, 3, 5, 7, 10]
});

const activeUsersGauge = new client.Gauge({
  name: 'active_users_total',
  help: '当前活跃用户数'
});

const apiCallsCounter = new client.Counter({
  name: 'api_calls_total',
  help: 'API调用总数',
  labelNames: ['method', 'route']
});

// 注册自定义指标
register.registerMetric(httpRequestDurationMicroseconds);
register.registerMetric(activeUsersGauge);
register.registerMetric(apiCallsCounter);

// Express中间件 - 请求计时
const requestTimerMiddleware = (req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    const duration = (Date.now() - start) / 1000; // 转换为秒
    httpRequestDurationMicroseconds
      .labels(req.method, req.path, res.statusCode)
      .observe(duration);
    
    apiCallsCounter
      .labels(req.method, req.path)
      .inc();
  });
  next();
};

// 获取指标的端点处理函数
const getMetricsHandler = (req, res) => {
  res.set('Content-Type', register.contentType);
  register.metrics().then(data => res.end(data));
};

module.exports = {
  register,
  httpRequestDurationMicroseconds,
  activeUsersGauge,
  apiCallsCounter,
  requestTimerMiddleware,
  getMetricsHandler
};