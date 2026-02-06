/**
 * URL 截图服务 - 增强版
 * 支持等待时间、多设备模拟、更好的错误处理
 */

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const targetUrl = url.searchParams.get('url');
    
    if (!targetUrl) {
      return new Response(HTML_PAGE, {
        headers: { 'Content-Type': 'text/html; charset=utf-8' }
      });
    }
    
    return await captureScreenshot(url, env);
  }
};

const HTML_PAGE = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>URL 截图工具</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { 
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      max-width: 1000px; 
      margin: 40px auto; 
      padding: 20px;
      background: #f5f7fa;
    }
    .container {
      background: white;
      padding: 30px;
      border-radius: 12px;
      box-shadow: 0 2px 8px rgba(0,0,0,0.1);
    }
    h1 { color: #333; margin-bottom: 10px; }
    .subtitle { color: #666; margin-bottom: 20px; font-size: 14px; }
    .input-group {
      display: flex;
      gap: 10px;
      flex-wrap: wrap;
      margin-bottom: 15px;
      align-items: center;
    }
    input[type="text"] { 
      flex: 1;
      min-width: 300px;
      padding: 12px; 
      font-size: 16px;
      border: 2px solid #ddd;
      border-radius: 6px;
    }
    input[type="number"] { 
      width: 90px;
      padding: 12px;
      font-size: 16px;
      border: 2px solid #ddd;
      border-radius: 6px;
    }
    select {
      padding: 12px;
      font-size: 16px;
      border: 2px solid #ddd;
      border-radius: 6px;
      background: white;
    }
    .options-row {
      display: flex;
      gap: 20px;
      flex-wrap: wrap;
      margin-bottom: 15px;
      align-items: center;
    }
    .option-item {
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .option-item input[type="checkbox"] {
      width: 18px;
      height: 18px;
      cursor: pointer;
    }
    .option-item label {
      font-size: 15px;
      cursor: pointer;
      color: #555;
    }
    button { 
      padding: 12px 30px;
      font-size: 16px;
      cursor: pointer;
      background: #4CAF50;
      color: white;
      border: none;
      border-radius: 6px;
      transition: background 0.3s;
    }
    button:hover { background: #45a049; }
    button:disabled { background: #ccc; cursor: not-allowed; }
    .loading { 
      padding: 40px; 
      text-align: center;
      color: #666;
    }
    .spinner {
      display: inline-block;
      width: 40px;
      height: 40px;
      border: 4px solid #ddd;
      border-top-color: #4CAF50;
      border-radius: 50%;
      animation: spin 1s linear infinite;
      margin-right: 10px;
      vertical-align: middle;
    }
    @keyframes spin { to { transform: rotate(360deg); } }
    .result { margin-top: 20px; }
    .result img { 
      max-width: 100%; 
      border: 1px solid #ddd; 
      margin-top: 10px;
      border-radius: 4px;
    }
    .url-box { 
      background: #f0f4f8; 
      padding: 12px; 
      margin: 10px 0; 
      word-break: break-all; 
      font-size: 13px;
      border-radius: 4px;
      font-family: monospace;
      border-left: 4px solid #4CAF50;
    }
    .success { 
      background: #d4edda; 
      padding: 15px; 
      border-radius: 4px;
      margin-bottom: 10px;
      border-left: 4px solid #28a745;
    }
    .error { 
      color: #721c24;
      padding: 15px;
      background: #f8d7da;
      border-radius: 4px;
      border-left: 4px solid #dc3545;
    }
    .warning {
      background: #fff3cd;
      padding: 12px;
      border-radius: 4px;
      margin-bottom: 15px;
      border-left: 4px solid #ffc107;
      font-size: 14px;
    }
    .meta { 
      color: #666; 
      font-size: 13px; 
      margin-top: 10px;
    }
    a { color: #4CAF50; }
    .tips {
      background: #e7f3ff;
      padding: 15px;
      border-radius: 6px;
      margin-top: 20px;
      font-size: 14px;
    }
    .tips h3 { margin-bottom: 10px; color: #333; }
    .tips ul { margin-left: 20px; }
    .tips li { margin: 5px 0; }
  </style>
</head>
<body>
  <div class="container">
    <h1>URL 截图工具</h1>
    <p class="subtitle">支持微信、SPA、动态加载页面</p>
    
    <div class="input-group">
      <input type="text" id="url" placeholder="https://example.com">
      <select id="device">
        <option value="desktop">桌面端</option>
        <option value="mobile">移动端</option>
        <option value="tablet">平板</option>
      </select>
      <button onclick="go()" id="btn">截图</button>
    </div>
    
    <div class="options-row">
      <div class="option-item">
        <input type="checkbox" id="fullpage" checked>
        <label for="fullpage">完整页面</label>
      </div>
      <div class="option-item">
        <input type="checkbox" id="wait">
        <label for="wait">等待动态加载 (3秒)</label>
      </div>
      <div class="option-item">
        <label>质量:</label>
        <select id="quality">
          <option value="high">高清</option>
          <option value="medium" selected>标准</option>
          <option value="low">快速</option>
        </select>
      </div>
    </div>
    
    <div class="warning">
      <strong>提示：</strong>微信等复杂页面建议使用"等待动态加载"选项，或尝试多次截图。
    </div>
    
    <div class="result" id="result"></div>
    
    <div class="tips">
      <h3>使用技巧</h3>
      <ul>
        <li><strong>微信文章：</strong>勾选"等待动态加载"，选择"桌面端"</li>
        <li><strong>SPA应用：</strong>等待动态加载，让 JavaScript 完全执行</li>
        <li><strong>长页面：</strong>勾选"完整页面"捕获全部内容</li>
        <li><strong>失败重试：</strong>如果截图不完整，请多试几次</li>
      </ul>
    </div>
  </div>
  
  <script>
    const deviceSizes = {
      desktop: { w: 1280, h: 800 },
      mobile: { w: 375, h: 812 },
      tablet: { w: 768, h: 1024 }
    };
    
    async function go() {
      const url = document.getElementById('url').value.trim();
      const device = document.getElementById('device').value;
      const fullpage = document.getElementById('fullpage').checked;
      const wait = document.getElementById('wait').checked;
      const quality = document.getElementById('quality').value;
      const btn = document.getElementById('btn');
      
      if (!url) return alert('请输入URL');
      
      const size = deviceSizes[device];
      btn.disabled = true;
      document.getElementById('result').innerHTML = 
        '<div class="loading"><span class="spinner"></span>正在截图' + 
        (wait ? '（等待页面加载）' : '') + '...</div>';
      
      let fullUrl = location.origin + '/?url=' + encodeURIComponent(url) + 
                   '&w=' + size.w + '&h=' + size.h +
                   '&device=' + device + '&quality=' + quality;
      if (fullpage) fullUrl += '&fullpage=1';
      if (wait) fullUrl += '&wait=1';
      
      try {
        const response = await fetch(fullUrl);
        const contentType = response.headers.get('content-type');
        const service = response.headers.get('x-screenshot-service') || 'unknown';
        
        if (!response.ok || !contentType.includes('image')) {
          throw new Error('截图失败: ' + response.status);
        }
        
        const blob = await response.blob();
        const imgUrl = URL.createObjectURL(blob);
        
        document.getElementById('result').innerHTML = 
          '<div class="success">截图成功！' + 
          '<span class="meta">（服务: ' + service + '，大小: ' + (blob.size/1024).toFixed(1) + 'KB）</span></div>' +
          '<div class="url-box">' + fullUrl + '</div>' +
          '<p><a href="' + fullUrl + '" download="screenshot.png">下载图片</a></p>' +
          '<img src="' + imgUrl + '">';
          
      } catch(e) {
        document.getElementById('result').innerHTML = 
          '<div class="error"><strong>截图失败</strong><br>' + 
          '可能原因：网站有反爬机制、需要登录、或页面加载超时<br>' +
          '<span class="meta">建议：切换"桌面端/移动端"、勾选"等待动态加载"、或稍后重试</span></div>';
      } finally {
        btn.disabled = false;
      }
    }
    
    document.getElementById('url').addEventListener('keypress', e => {
      if (e.key === 'Enter') go();
    });
  </script>
</body>
</html>`;

// 截图服务配置 - 按优先级排序
const SCREENSHOT_SERVICES = [
  {
    name: 'microlink',
    type: 'json',
    buildUrl: (url, w, h, fullpage, wait) => {
      let apiUrl = `https://api.microlink.io?url=${encodeURIComponent(url)}&screenshot=true&meta=false&viewport.width=${w}&viewport.height=${h}&viewport.deviceScaleFactor=${w > 1000 ? 1 : 2}`;
      if (fullpage) {
        apiUrl += '&screenshot.fullPage=true';
      }
      // microlink 支持等待
      if (wait) {
        apiUrl += '&waitForTimeout=3000';
      }
      return apiUrl;
    },
    timeout: 45000,
    extractImageUrl: (data) => data.data?.screenshot?.url,
    priority: 1
  },
  {
    name: 'thum.io',
    type: 'direct',
    buildUrl: (url, w, h, fullpage, wait) => {
      let thumUrl = 'https://image.thum.io/get';
      // 添加等待时间
      if (wait) {
        thumUrl += '/wait/3';
      }
      thumUrl += `/width/${w}`;
      if (fullpage) {
        thumUrl += `/fullpage`;
      } else {
        thumUrl += `/crop/${h}`;
      }
      thumUrl += `/${url}`;
      return thumUrl;
    },
    timeout: 35000,
    priority: 2
  },
  {
    name: 'screenshotone',
    type: 'direct',
    buildUrl: (url, w, h, fullpage, wait) => {
      // ScreenshotOne 免费版
      let apiUrl = `https://api.screenshotone.com/take?url=${encodeURIComponent(url)}&width=${w}&height=${h}&format=png&response_type=by_format`;
      if (fullpage) {
        apiUrl += '&full_page=true';
      }
      if (wait) {
        apiUrl += '&delay=3';
      }
      return apiUrl;
    },
    timeout: 30000,
    priority: 3
  },
  {
    name: 'shot-scraper',
    type: 'direct',
    buildUrl: (url, w, h, fullpage, wait) => {
      // 使用 scraper 服务
      return `https://r.jina.ai/http://cc.bingj.com/cache.aspx?d=504-3817-1236&w=${url}`;
    },
    timeout: 20000,
    priority: 4
  }
];

// 截图处理
async function captureScreenshot(urlObj, env) {
  try {
    const params = urlObj.searchParams;
    let targetUrl = params.get('url');
    const fullpage = params.get('fullpage') === '1';
    const wait = params.get('wait') === '1';
    const device = params.get('device') || 'desktop';
    const quality = params.get('quality') || 'medium';
    
    // URL 解码
    try { 
      targetUrl = decodeURIComponent(targetUrl); 
    } catch(e) {}
    
    // 验证 URL
    try {
      const u = new URL(targetUrl);
      if (!['http:','https:'].includes(u.protocol)) {
        return errorResponse('仅支持 http:// 或 https:// 协议');
      }
    } catch(e) {
      return errorResponse('无效的 URL: ' + targetUrl);
    }
    
    // 解析尺寸
    let width = parseInt(params.get('w')) || 1280;
    let height = parseInt(params.get('h')) || 800;
    
    // 根据质量调整
    if (quality === 'high') {
      width = Math.min(width * 1.5, 1920);
      height = Math.min(height * 1.5, 2000);
    } else if (quality === 'low') {
      width = Math.max(width * 0.7, 800);
      height = Math.max(height * 0.7, 600);
    }
    
    // 依次尝试每个服务
    const errors = [];
    
    for (const service of SCREENSHOT_SERVICES) {
      try {
        console.log(`[${service.name}] Trying... fullpage=${fullpage}, wait=${wait}`);
        const imageData = await tryService(service, targetUrl, width, height, fullpage, wait);
        
        if (imageData && imageData.byteLength > 2000) {
          console.log(`[${service.name}] Success! Size: ${imageData.byteLength}`);
          return new Response(imageData, {
            headers: {
              'Content-Type': 'image/png',
              'Cache-Control': 'public, max-age=1800',
              'Access-Control-Allow-Origin': '*',
              'X-Screenshot-Service': service.name,
              'X-Screenshot-Device': device,
              'X-Screenshot-Quality': quality
            }
          });
        } else {
          errors.push(`${service.name}: Image too small (${imageData?.byteLength || 0} bytes)`);
        }
      } catch(e) {
        console.log(`[${service.name}] Failed:`, e.message);
        errors.push(`${service.name}: ${e.message}`);
      }
    }
    
    // 所有服务都失败
    console.error('All services failed:', errors);
    return errorResponse('所有截图服务均不可用。可能原因：网站拒绝访问、需要登录、或服务器繁忙。');
    
  } catch(e) {
    console.error('Error:', e);
    return errorResponse('系统错误: ' + e.message);
  }
}

// 尝试单个服务
async function tryService(service, targetUrl, width, height, fullpage, wait) {
  const url = service.buildUrl(targetUrl, width, height, fullpage, wait);
  
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), service.timeout);
  
  try {
    const resp = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept': 'image/*,application/json,*/*',
        'Accept-Language': 'zh-CN,zh;q=0.9,en;q=0.8'
      }
    });
    
    clearTimeout(timeoutId);
    
    if (!resp.ok) {
      throw new Error(`HTTP ${resp.status}`);
    }
    
    const contentType = resp.headers.get('content-type') || '';
    
    if (service.type === 'json') {
      const data = await resp.json();
      
      if (data.status === 'fail' || data.error) {
        throw new Error(data.message || data.error || 'API error');
      }
      
      const imageUrl = service.extractImageUrl(data);
      
      if (!imageUrl) {
        throw new Error('No image URL in response');
      }
      
      // 下载实际图片
      const imgResp = await fetch(imageUrl, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36',
          'Accept': 'image/*'
        }
      });
      
      if (!imgResp.ok) {
        throw new Error(`Image fetch failed: ${imgResp.status}`);
      }
      
      return await imgResp.arrayBuffer();
    } else {
      // 直接返回图片
      const buffer = await resp.arrayBuffer();
      return buffer;
    }
  } catch(e) {
    clearTimeout(timeoutId);
    throw e;
  }
}

function errorResponse(msg) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="400">
    <rect fill="#f8f9fa" width="600" height="400"/>
    <rect fill="#f8d7da" x="30" y="30" width="540" height="340" rx="8"/>
    <text x="300" y="150" text-anchor="middle" font-size="24" fill="#721c24" font-family="system-ui">❌ 截图失败</text>
    <text x="300" y="200" text-anchor="middle" font-size="16" fill="#856404" font-family="system-ui">${msg.substring(0, 100).replace(/[<>&"']/g, '')}</text>
    <text x="300" y="250" text-anchor="middle" font-size="14" fill="#666" font-family="system-ui">建议：切换设备类型、勾选"等待动态加载"、或稍后重试</text>
    <text x="300" y="290" text-anchor="middle" font-size="12" fill="#999" font-family="system-ui">某些网站（如微信）可能需要多次尝试才能成功</text>
  </svg>`;
  
  return new Response(svg, {
    status: 200,
    headers: { 
      'Content-Type': 'image/svg+xml',
      'Cache-Control': 'no-cache',
      'Access-Control-Allow-Origin': '*'
    }
  });
}
