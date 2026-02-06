# URL 截图服务

基于 Cloudflare Workers 的网页截图工具，支持微信、SPA、动态加载页面。

## 功能特性

- ✅ 支持完整网页截图（滚动区域）
- ✅ 多设备模拟（桌面端/移动端/平板）
- ✅ 等待动态加载（JavaScript 执行）
- ✅ 多服务备份（microlink、thum.io 等）
- ✅ 自动故障转移

## 快速开始

### 1. 部署到 Cloudflare Workers

1. 登录 [Cloudflare Dashboard](https://dash.cloudflare.com)
2. 进入 **Workers & Pages**
3. 点击 **Create Worker**
4. 将 `worker.js` 内容粘贴到编辑器
5. 点击 **Deploy**

### 2. 使用方法

部署后访问你的 Worker 地址：

```
https://你的域名.workers.dev/
```

在网页中输入 URL，点击截图即可。

### 3. 直接调用 API

```bash
# 基本截图
curl "https://你的域名.workers.dev/?url=https://example.com"

# 完整页面
curl "https://你的域名.workers.dev/?url=https://example.com&fullpage=1"

# 等待加载
curl "https://你的域名.workers.dev/?url=https://example.com&wait=1"

# 指定尺寸
curl "https://你的域名.workers.dev/?url=https://example.com&w=1920&h=1080"
```

## 参数说明

| 参数 | 说明 | 默认值 |
|------|------|--------|
| `url` | 目标网页 URL | 必填 |
| `w` | 视口宽度 | 1280 |
| `h` | 视口高度 | 800 |
| `fullpage` | 完整页面（1=是） | 0 |
| `wait` | 等待动态加载（1=是） | 0 |
| `device` | 设备类型（desktop/mobile/tablet） | desktop |
| `quality` | 质量（high/medium/low） | medium |

## 截图服务

本项目使用以下免费截图服务（按优先级排序）：

1. **microlink.io** - 首选，支持等待加载，对微信页面友好
2. **thum.io** - 稳定可靠，支持全页截图
3. **screenshotone.com** - 备选服务
4. **pagepeeker.com** - 最后的备选

## 微信截图技巧

由于微信有反爬机制，截图可能需要多次尝试：

1. 选择 **桌面端**
2. 勾选 **完整页面**
3. 勾选 **等待动态加载**（等待 3 秒）
4. 如果失败，多试几次

## 注意事项

- 某些网站可能拒绝访问或需要登录
- 免费服务有速率限制，高频使用可能被限流
- 截图质量取决于第三方服务的可用性

## 许可证

MIT
