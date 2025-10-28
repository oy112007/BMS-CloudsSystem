# 企业移动应用开发文档

## 项目概述

本项目是一个基于React Native和Expo构建的企业级移动应用，提供完整的用户认证、数据管理和云端集成功能。应用支持iOS和Android平台，采用现代化的开发架构和最佳实践。

## 技术栈

- **前端框架**: React Native, Expo
- **状态管理**: Redux Toolkit
- **导航**: React Navigation
- **API请求**: Axios
- **本地存储**: AsyncStorage
- **UI组件**: React Native内置组件
- **CI/CD**: GitHub Actions, Expo EAS

## 环境设置

### 前置条件

- Node.js 16.x 或更高版本
- npm 或 Yarn
- Expo CLI
- iOS Simulator (Mac) 或 Android Studio (Windows/Mac)

### 安装步骤

1. 克隆项目代码
   ```bash
   git clone <repository-url>
   cd enterprise-mobile-app
   ```

2. 安装依赖
   ```bash
   npm install
   # 或使用 Yarn
   yarn install
   ```

3. 启动开发服务器
   ```bash
   npx expo start
   ```

4. 运行应用
   - 使用Expo Go应用扫描终端中的二维码
   - 或按 `i` 在iOS模拟器中运行
   - 或按 `a` 在Android模拟器中运行

## 项目结构

```
├── src/
│   ├── api/            # API接口相关
│   │   ├── api.js      # API基础配置
│   │   └── services/   # 业务API服务
│   ├── redux/          # Redux状态管理
│   │   ├── store.js    # Redux存储配置
│   │   └── slices/     # Redux切片
│   ├── screens/        # 页面组件
│   ├── components/     # 可复用组件
│   ├── utils/          # 工具函数
│   └── hooks/          # 自定义Hooks
├── assets/             # 静态资源
├── app.json            # Expo配置
├── eas.json            # EAS构建配置
└── package.json        # 项目依赖
```

## 开发流程

### 创建新页面

1. 在 `src/screens/` 目录下创建新的屏幕组件
2. 在 `App.js` 中添加路由配置
3. 如需状态管理，在 `src/redux/slices/` 中创建对应的切片

### API集成

1. 在 `src/api/services/` 中创建新的服务文件
2. 导出API调用函数
3. 在组件或Redux thunk中使用这些服务

### 状态管理

使用Redux Toolkit管理全局状态：

```javascript
// 示例：创建一个新的Redux切片
import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';

// 异步操作
export const fetchData = createAsyncThunk(
  'feature/fetchData',
  async (_, { rejectWithValue }) => {
    try {
      const response = await api.get('/data');
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response.data);
    }
  }
);

const featureSlice = createSlice({
  name: 'feature',
  initialState: {
    data: [],
    loading: false,
    error: null
  },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchData.pending, (state) => {
        state.loading = true;
      })
      .addCase(fetchData.fulfilled, (state, action) => {
        state.loading = false;
        state.data = action.payload;
      })
      .addCase(fetchData.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });
  }
});

export default featureSlice.reducer;
```

## 构建和发布

### 开发构建

```bash
npx expo build:android --dev-client
npx expo build:ios --dev-client
```

### 生产构建

使用Expo Application Services (EAS)进行生产构建：

```bash
# 配置EAS
npx eas build:configure

# 构建Android
npx eas build --platform android --profile production

# 构建iOS
npx eas build --platform ios --profile production
```

## CI/CD流程

项目配置了GitHub Actions工作流，实现以下自动化流程：

1. 代码推送或PR创建时自动运行测试和代码检查
2. 推送到main或develop分支时自动构建测试版本
3. 推送到main分支时自动部署更新

## API文档

### 认证相关API

- **登录**: `POST /auth/login`
  - 参数: `{ username, password }`
  - 返回: `{ token, user }`

- **注册**: `POST /auth/register`
  - 参数: `{ username, email, password }`
  - 返回: `{ user }`

- **登出**: `POST /auth/logout`
  - 返回: `{ success: true }`

### 用户相关API

- **获取用户资料**: `GET /user/profile`
  - 返回: `{ id, username, email, ... }`

- **更新用户资料**: `PUT /user/profile`
  - 参数: `{ username, email, ... }`
  - 返回: `{ id, username, email, ... }`

- **获取用户统计**: `GET /user/statistics`
  - 返回: `{ stats }`

## 最佳实践

1. **组件设计**
   - 使用函数组件和Hooks
   - 组件拆分为小而专注的单元
   - 避免不必要的重渲染

2. **性能优化**
   - 使用`React.memo`优化组件
   - 列表使用`FlatList`
   - 避免在render中进行复杂计算

3. **错误处理**
   - 使用try/catch捕获异步操作错误
   - 实现全局错误边界
   - 友好的用户错误提示

4. **安全措施**
   - 安全存储敏感信息
   - API请求使用HTTPS
   - 实现适当的权限检查

## 常见问题

### 如何处理网络错误？

使用API拦截器统一处理网络错误：

```javascript
// 在src/api/api.js中配置
api.interceptors.response.use(
  (response) => response,
  (error) => {
    // 统一错误处理逻辑
    if (error.response) {
      // 服务器返回错误
      console.error('API Error:', error.response.data);
    } else if (error.request) {
      // 请求发送失败
      Alert.alert('网络错误', '请检查您的网络连接');
    }
    return Promise.reject(error);
  }
);
```

### 如何调试Redux状态？

可以使用Redux DevTools Extension进行调试：

```javascript
// 在src/redux/store.js中添加
const store = configureStore({
  reducer: rootReducer,
  devTools: process.env.NODE_ENV !== 'production',
});
```

## 贡献指南

1. Fork项目仓库
2. 创建功能分支: `git checkout -b feature/amazing-feature`
3. 提交更改: `git commit -m 'Add some amazing feature'`
4. 推送到分支: `git push origin feature/amazing-feature`
5. 创建Pull Request

## 许可证

[MIT](https://choosealicense.com/licenses/mit/)