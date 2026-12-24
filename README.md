# 圣诞绽放 · Christmas Bloom

在这个目录运行本地服务。浏览器里打开 [localhost:4173](http://localhost:4173/)。在礼物封面选择「打开摄像头」并授权，即可进入手势舞台。所有入口共用同一地址，选择「直接拆礼物」会先要求填写六位密码。选择「进入雪夜」可以直接玩圣诞树。

```powershell
python -m http.server 4173 --bind 127.0.0.1
```

握拳让圣诞树加速旋转，张开手掌让粒子变成花朵。保持张掌，移动食指光点到礼盒，停留约半秒即可显示密码框。摄像头预览里的按钮可开关关键点连线。用手机远程访问时，浏览器要求用 HTTPS 提供摄像头权限。摄像头画面在设备上处理。

## 张开度

MediaPipe 每帧输出 21 个关键点。对食指、中指、无名指、小指各算两项，距离优先使用模型输出的三维坐标。

- 伸展比例 `R = d(手腕, 指尖) / d(手腕, 掌指关节)`，得分为 `clamp((R - 0.98) / 0.70, 0, 1)`。
- 伸直比例 `S = d(掌指关节, 指尖) / 指骨各段长度之和`，得分为 `clamp((S - 0.52) / 0.39, 0, 1)`。
- 每指得分是伸展得分的 65% 加伸直得分的 35%。四指取平均后做指数平滑，使用时间常数 95 ms。

Three.js 以 `smoothstep(0.32, 0.66, tension)` 为目标绽放程度。每帧用 `currentSpread += (targetSpread - currentSpread) * 0.1` 的 60 FPS 等效缓动，顶点着色器用这个值在树形与极坐标花瓣之间插值。默认桌面 15000 个粒子，窄屏 10000 个。查询参数 `?particles=12000` 可设为 5000–20000 范围内的任意整数。

粒子光晕、顶星和地面光圈使用预生成纹理。连续掉帧时，渲染器会调低绘制分辨率和可见粒子密度，帧率稳定后再逐步恢复。

新版浏览器在 Web Worker 中识别手部，每次只处理最新的摄像头画面，优先使用支持 SIMD 的 WebAssembly 运行库。浏览器缺少 Worker、OffscreenCanvas 或 ImageBitmap 时会回退到低频识别。打开照片或切出标签页会暂停粒子绘制和识别，回来后恢复。

礼物的照片和祝福一起保存在加密的 `assets/winter-gifts.bin`。公开地址可以玩圣诞树。照片礼物需要密码解锁。关闭相册或刷新页面会重新上锁。

Three.js 0.160.1 和 MediaPipe Tasks Vision 0.10.21 的许可文本在 `vendor/`。内置 Hand Landmarker 模型来自 Google 的 [Gesture Recognizer float16/1 模型包](https://ai.google.dev/edge/mediapipe/solutions/vision/gesture_recognizer)。
