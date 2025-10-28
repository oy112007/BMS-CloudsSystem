// 身份认证配置示例
const jwt = require('jsonwebtoken');
const bcrypt = require('bcrypt');
const passport = require('passport');
const JwtStrategy = require('passport-jwt').Strategy;
const ExtractJwt = require('passport-jwt').ExtractJwt;
const GoogleStrategy = require('passport-google-oauth20').Strategy;

// JWT配置
const jwtOptions = {
  jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
  secretOrKey: 'your-secret-key', // 在生产环境中使用环境变量
};

// 配置JWT策略
passport.use(new JwtStrategy(jwtOptions, (jwt_payload, done) => {
  // 根据jwt_payload中的信息查找用户
  // 这里应该连接数据库查询用户
  const user = { id: jwt_payload.id, email: jwt_payload.email };
  if (user) {
    return done(null, user);
  } else {
    return done(null, false);
  }
}));

// 配置Google OAuth策略
passport.use(new GoogleStrategy({
    clientID: 'your-google-client-id',
    clientSecret: 'your-google-client-secret',
    callbackURL: "http://localhost:3000/auth/google/callback"
  },
  function(accessToken, refreshToken, profile, cb) {
    // 这里应该保存或更新用户信息到数据库
    return cb(null, profile);
  }
));

// 哈希密码函数
const hashPassword = async (password) => {
  const saltRounds = 10;
  return await bcrypt.hash(password, saltRounds);
};

// 验证密码函数
const verifyPassword = async (password, hashedPassword) => {
  return await bcrypt.compare(password, hashedPassword);
};

// 生成JWT令牌
const generateToken = (user) => {
  return jwt.sign({ id: user.id, email: user.email }, 'your-secret-key', { expiresIn: '1h' });
};

module.exports = {
  passport,
  hashPassword,
  verifyPassword,
  generateToken,
};