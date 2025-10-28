// API服务器配置示例
console.log('开始启动服务器...');

// 将所有代码包装在try-catch中以捕获可能的错误
try {
  console.log('正在导入依赖模块...');
  
  // 导入核心依赖
  const express = require('express');
  const rateLimit = require('express-rate-limit');
  const cors = require('cors');
  const swaggerJsDoc = require('swagger-jsdoc');
  const swaggerUi = require('swagger-ui-express');
  require('dotenv').config();
  
  console.log('核心依赖导入完成，正在导入服务模块...');
  
  // 导入服务模块
  const { getHelmetConfig, createRateLimiter, getCorsConfig } = require('./services/securityService');
  
  console.log('服务模块导入完成，正在导入配置模块...');
  
  // 导入配置模块
  const { connectDB } = require('./config/db');
  const { logger, createLoggerMiddleware } = require('./config/logger');
  
  console.log('配置模块导入完成，正在导入业务模块...');
  
  // 导入业务模块
  const serviceIntegrator = require('./services/serviceIntegrator');
  const systemManager = require('./services/systemManager');
  
  console.log('业务模块导入完成，正在创建Express应用...');
  
  // 创建Express应用
  const app = express();
const PORT = process.env.PORT || 3000;

// 配置安全中间件
// 注意：安全服务将在服务集成器中初始化，这里暂时使用默认配置
app.use(cors());

// 配置数据解析
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// 配置结构化日志中间件
app.use(createLoggerMiddleware('api'));

// 配置请求限制
const apiLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 100,
  message: { error: '请求过于频繁，请稍后再试' }
})

// Swagger文档配置
const swaggerOptions = {
  swaggerDefinition: {
    openapi: '3.0.0',
    info: {
      title: 'Cloud SaaS/PaaS API',
      description: 'API文档示例',
      version: '1.0.0',
    },
    servers: [
      {
        url: 'http://localhost:3000/api',
        description: '开发环境',
      },
    ],
  },
  apis: ['./routes/*.js'],
};

const swaggerDocs = swaggerJsDoc(swaggerOptions);
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerDocs));

// 基础路由
app.get('/', (req, res) => {
  res.json({ message: 'Cloud SaaS/PaaS API 服务正在运行' });
});

// 导入统一的API路由模块
const apiRoutes = require('./routes/apiRoutes');

// API路由组
const apiRouter = express.Router();

// 对所有API应用速率限制
apiRouter.use(apiLimiter);

// 挂载统一API路由
apiRouter.use('/', apiRoutes);

// 将API路由挂载到主应用
app.use('/api', apiRouter);

// 根路径健康检查端点
app.get('/', (req, res) => {
  res.json({ 
    message: 'Cloud SaaS/PaaS API 服务正在运行',
    status: 'healthy',
    timestamp: new Date().toISOString(),
    uptime: process.uptime()
  });
});

// 直接健康检查端点 - 使用系统管理器
app.get('/health', async (req, res) => {
  try {
    // 使用系统管理器进行健康检查
    const healthStatus = await systemManager.performHealthCheck();
    const systemStatus = await systemManager.getSystemStatus();
    
    res.status(200).json({
      status: healthStatus.overallHealthy ? 'healthy' : 'degraded',
      timestamp: new Date().toISOString(),
      uptime: systemStatus.metrics.uptime,
      checks: healthStatus.checks,
      metrics: {
        memory: systemStatus.metrics.memory,
        cpu: systemStatus.metrics.cpu
      }
    });
  } catch (error) {
    logger.error('健康检查失败', { error: error.message });
    res.status(200).json({
      status: 'degraded',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      error: error.message
    });
  }
});

// 错误处理中间件
app.use((err, req, res, next) => {
  logger.error('未处理的错误', {
    error: err.message,
    stack: err.stack,
    path: req.path,
    method: req.method
  });
  res.status(500).json({ message: '服务器内部错误', error: process.env.NODE_ENV === 'production' ? undefined : err.message });
});

// 启动服务器并连接数据库
async function startServer() {
  console.log('开始启动服务器...');
  let dbConnected = false;
  let servicesInitialized = false;
  let systemManagerInitialized = false;
  
  try {
    console.log('尝试连接数据库...');
    // 连接数据库 (使用更新后的连接方式，移除过时选项)
    await connectDB();
    dbConnected = true;
    console.log('数据库连接成功');
    logger.info('数据库连接成功');
  } catch (error) {
    console.error('数据库连接失败:', error);
    console.error('错误堆栈:', error.stack);
    logger.error('数据库连接失败', { error: error.message, stack: error.stack });
    // 不退出，继续启动服务器
  }
  
  // 初始化所有服务
  try {
    console.log('尝试初始化所有服务...');
    servicesInitialized = await serviceIntegrator.initializeAllServices();
    console.log('服务初始化成功');
  } catch (error) {
    console.error('服务初始化失败:', error);
    console.error('错误堆栈:', error.stack);
    logger.error('服务初始化失败', { error: error.message, stack: error.stack });
  }
  
  // 初始化系统管理器
  try {
    console.log('尝试初始化系统管理器...');
    systemManagerInitialized = await systemManager.initialize();
    console.log('系统管理器初始化成功');
    logger.info('系统管理器初始化完成');
  } catch (error) {
    console.error('系统管理器初始化失败:', error);
    console.error('错误堆栈:', error.stack);
    logger.error('系统管理器初始化失败', { error: error.message, stack: error.stack });
  }
  
  try {
    // 启动服务器
    const server = app.listen(PORT, () => {
      console.log(`服务器启动成功，监听端口: ${PORT}`);
      console.log(`API文档地址: http://localhost:${PORT}/api-docs`);
      logger.info('服务器启动成功', {
        port: PORT,
        apiDocs: `http://localhost:${PORT}/api-docs`,
       透传方案: '已启用'
      });
      
      if (!dbConnected) {
        console.warn('⚠️  数据库连接失败，但服务器已启动');
        console.warn('⚠️  部分功能可能无法正常使用');
        logger.warn('⚠️  数据库连接失败，但服务器已启动', {
          warning: '部分功能可能无法正常使用'
        });
      }
      
      if (!servicesInitialized) {
        console.warn('⚠️  部分服务初始化失败，请检查日志获取详细信息');
        logger.warn('⚠️  部分服务初始化失败，请检查日志获取详细信息');
      }
      
      if (!systemManagerInitialized) {
        console.warn('⚠️  系统管理器初始化失败，系统管理功能可能不可用');
        logger.warn('⚠️  系统管理器初始化失败，系统管理功能可能不可用');
      }
    });
    
    // 优雅关闭
    process.on('SIGINT', async () => {
      console.log('正在关闭服务器...');
      logger.info('正在关闭服务器...');
      
      try {
        // 关闭系统管理器
        await systemManager.shutdown();
        console.log('系统管理器已关闭');
        logger.info('系统管理器已关闭');
      } catch (err) {
        console.error('关闭系统管理器时发生错误:', err.message);
        logger.error('关闭系统管理器时发生错误', { error: err.message });
      }
      
      // 使用服务集成器关闭所有服务
      try {
        await serviceIntegrator.shutdownAllServices();
        console.log('所有服务已关闭');
        logger.info('所有服务已关闭');
        
        // 使用Promise处理server.close
        await new Promise((resolve, reject) => {
          server.close(err => {
            if (err) {
              console.error('关闭服务器时发生错误:', err.message);
              logger.error('关闭服务器时发生错误', { error: err.message });
              reject(err);
            } else {
              console.log('服务器已关闭');
              logger.info('服务器已关闭');
              resolve();
            }
          });
        });
        
        process.exit(0);
      } catch (err) {
        console.error('关闭服务时发生错误:', err.message);
        console.error('错误堆栈:', err.stack);
        logger.error('关闭服务时发生错误', { error: err.message, stack: err.stack });
        // 即使出错也要关闭服务器
        server.close(() => {
          console.log('服务器已关闭');
          logger.info('服务器已关闭');
          process.exit(0);
        });
      }
    });
  } catch (error) {
    console.error('启动服务器监听失败:', error);
    console.error('错误堆栈:', error.stack);
    logger.error('启动服务器监听失败', { error: error.message, stack: error.stack });
    process.exit(1);
  }
}

// 启动服务器
try {
  startServer();
} catch (error) {
  console.error('启动服务器时发生致命错误:', error);
  console.error('错误堆栈:', error.stack);
  process.exit(1);
}

module.exports = app;

} catch (error) {
  console.error('服务器初始化失败:', error);
  console.error('错误堆栈:', error.stack);
  process.exit(1);
}