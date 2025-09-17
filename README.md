# 智能商品测评与推荐助手后端

该项目实现了跨平台的商品评论分析与推荐服务，聚焦于“真伪评论识别 + 情绪主题拆解 + 跨平台差异洞察”。后端基于 Node.js 原生 `http` 服务构建，支持部署到 Render，并与 Supabase、Langfuse 等基础设施解耦对接。

## 功能亮点

- **跨平台评论聚合**：统一封装京东、天猫、小红书等平台的评论抓取接口，提供缺省的 Mock 数据以便本地调试。
- **评论真伪评估**：基于启发式的文本特征与交互信号（是否验真、点赞数等）计算评论可信度，并输出风险原因。
- **情绪与维度分析**：对评论进行情绪粗分类，并围绕性能、噪音、售后等维度提取要点，形成结构化洞察。
- **推荐解释生成**：整合可信度、情绪和平台差异，生成带理由的推荐结果与平台优选排序。
- **可观测性与存储接口**：可选地向 Supabase 持久化分析快照，同时向 Langfuse 打点，方便后续链路监控与 A/B 评估。

## 快速开始

```bash
# 启动服务（默认端口 8080）
npm start

# 开发模式（支持自动重启）
npm run dev

# 运行内置测试
npm test
```

服务启动后可通过健康检查确认运行状态：

```bash
curl http://localhost:8080/healthz
```

## API 说明

### `POST /api/reviews/analyze`

请求体示例：

```json
{
  "productId": "air-conditioner-123",
  "productName": "舒适家 1.5P 变频空调",
  "platforms": ["jd", "tmall", "xiaohongshu"],
  "searchQuery": "空调 省电 静音",
  "preferences": {
    "budget": "5000 内",
    "priority": ["noise", "energy"]
  }
}
```

响应关键字段：

- `highlights`：跨平台汇总后的整体评分、可信度、情绪平衡指标。
- `platformComparisons`：各平台的评论数、均分、可信度、情绪拆解等指标。
- `aspectHighlights`：围绕核心关心维度（性能/噪音/耗电/售后/物流/质量/价格）的情绪总结与示例语句。
- `recommendedPlatforms`：根据可信度与评分加权排序，附带推广链接（若配置）。
- `flaggedReviews`：可信度低的可疑评论清单，便于产品前端提示。

## 配置项

通过环境变量定制各项能力：

| 变量 | 说明 |
| --- | --- |
| `PORT` | 服务监听端口，默认 `8080` |
| `MOCK_DATA_ENABLED` | 是否启用内置 Mock 评论，默认 `true` |
| `JD_API_URL` / `TMALL_API_URL` / `XHS_API_URL` | 对接各平台评论 API 的基础地址 |
| `JD_AFFILIATE_URL` 等 | 推荐结果中展示的跳转链接 |
| `SUPABASE_URL` | Supabase 实例地址（示例：`https://xxx.supabase.co`） |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase Service Role Key，用于写入 Restful 接口 |
| `SUPABASE_TABLE` | 保存分析快照的表名，默认 `product_snapshots` |
| `LANGFUSE_HOST` | Langfuse Ingest 服务地址，默认官方云端 |
| `LANGFUSE_PUBLIC_KEY` / `LANGFUSE_SECRET_KEY` | Langfuse 公私钥，用于事件上报 |

> **提示**：未配置 Supabase / Langfuse 时，代码会自动跳过持久化或打点逻辑，并记录日志告知。

## 项目结构

```
src/
  config.js               # 环境变量与平台配置
  server.js               # HTTP 服务入口
  controllers/
    reviewController.js   # API 处理与流程编排
  integrations/
    supabaseClient.js     # Supabase 持久化封装
    langfuseClient.js     # Langfuse 事件上报
  services/
    reviewFetcher.js      # 跨平台评论聚合
    authenticityService.js# 真伪评论打分
    sentimentService.js   # 情绪与维度分析
    aggregationService.js # 统计与对比汇总
    recommendationService.js # 推荐结果构建
  utils/
    http.js               # HTTP 辅助（CORS、JSON 解析）
    logger.js             # 结构化日志
```

## 测试

项目使用 Node.js 原生 `node:test` 进行单元测试覆盖核心算法，确保真伪识别与情绪分析逻辑的正确性：

```bash
npm test
```

## 部署建议

1. **Render**：部署为 Web Service，设置必要的环境变量（Supabase/Langfuse/API 地址等），勾选自动重启策略。
2. **Supabase**：提前创建 `product_snapshots` 表，字段推荐 `jsonb` 用于保存结构化分析结果。
3. **Langfuse**：在项目仪表盘中创建 Public/Secret Key，将 API Host 配置到环境变量，便于链路追踪。
4. **前端对接**：前端可直接调用 `/api/reviews/analyze`，展示平台对比、推荐理由、风险提示等模块。

## 许可协议

MIT License
