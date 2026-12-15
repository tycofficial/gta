# 沪上夜行 · Shanghai Nightshift

[打开游戏](https://tycofficial.github.io/gta/)

一款以上海为背景的原创单人 3D 浏览器游戏。阿禾在外滩接到一通电话，要为一卷老磁带找回这座城市的声音。主线共有九个任务阶段和两个结局。也可以跳过剧情，自由探索、拜访店主、参加夜班急送。

## 游玩

使用支持 WebGL 2、ES 模块和 DecompressionStream 的浏览器。推荐开启硬件加速。页面从同一站点按需加载地图，首次载入需要网络。游戏不使用账号，剧情检查点只保存在本浏览器的 localStorage。完成结局后可重玩。

| 按键 | 操作 |
| --- | --- |
| WASD 或方向键 | 驾驶或步行。外滩剧情路段有辅助转向与到站减速，可自行转向 |
| 鼠标或触摸拖动 | 环顾，调整步行方向 |
| F / E | 上下车 / 进楼、交谈、离开、乘渡船 |
| Shift / 空格 | 加速、奔跑 / 手刹、跳跃 |
| M / R | 地图与快速旅行 / 回到附近公路并召车 |
| J | 自由探索时接夜班急送 |
| C / N / V / H | 视角 / 黄昏与夜景 / 声音 / 鸣笛 |
| Esc | 暂停、换车漆、画质、返回菜单 |

手机推荐横屏。左手转向，右手按住油门，点「下车」可自动刹停。靠近楼房可依次点「进店」「去柜台」「交谈」。手机点左上角小地图可单指拖动、双指缩放、搜索路名或楼名并选点传送。「地点」列表包含实拍建筑和可旋转的 360° 全景。右上角暂停可切换光照和画质。

手机可直接从[蓬莱路校门](https://tycofficial.github.io/gta/?area=penglai)或[河南南路蓬莱路车站](https://tycofficial.github.io/gta/?area=bus)进入。点击封面的地点按钮。校门前点「下车」「进校」，公交站旁停车点「驾驶公交」，用相机按钮切换驾驶位。在地图上点「附近实拍」可按距离浏览不同年代的街景，联网图片会按需请求 Wikimedia Commons。校门、服务大厅和驾驶舱为近似建模。行人和车辆使用分步碰撞检测。

## 地图与边界

市域数据来自 [Geofabrik 上海提取数据](https://download.geofabrik.de/asia/china/shanghai.html)（2026-12-14）。道路与建筑位置取自 [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright)。游戏使用近似局部平面投影、简化道路宽度与交通层级。部分隧道、桥梁和水岸做了游玩适配，地图不用于实际导航。

本版本的市域图包含 215,228 条道路和路径记录、155,530 个建筑轮廓、5,637 个水域与 7,147 个绿地多边形。原始地图存在缺漏和重复轮廓。部分建筑取自标注高度或层数，18 座建筑的部分立面使用对应地点的照片，原汇丰银行大楼、上海海关、上海总会大楼、和平饭店和杏花楼还使用了大厅或顶饰实拍。其余高度与外观为近似模拟。路牌取自路段名称，摆放和样式为示意。见[实拍素材、许可与地图来源](credits.html)。人物、店主、室内布局、任务及对话为虚构。没有逐楼逐层还原真实上海。

另有 1,428,520 条经过筛选的卫星识别轮廓，来自 [Qian Shi 等的东亚建筑数据](https://doi.org/10.5281/zenodo.8174931)。957,741 条轮廓记录结合 [Wanben Wu 的 CNBH-10m 高度图](https://doi.org/10.5281/zenodo.7923866)估算高度。两者原始许可均为 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)。这些是游戏数据条数，不能视为独立建筑物的普查数字。另有 29,318 条公交站记录及 3,308 个教育地点。蓬莱路宽度按路段做了约 5.5–5.8 米的近似处理。

目录 [city](city) 是公开提供的衍生地图数据库，按 [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/) 授权。文件是 gzip 压缩的 UTF-8 JSON。atlas.bin 储存总览与索引。names.bin 储存搜索记录，每条依次为名称、x 和 z 米坐标、地点类别及路宽或线路。lens.bin 是实拍图集的坐标索引，照片及许可见 [album.html](album.html)。其余文件按 4096 米方格命名，分区内的坐标对为以东经 121.49°、北纬 31.24° 为原点的半米整数，x 向东，z 向南。各分区的 r、b、w、g 依次表示道路、建筑、水域和绿地。跨格要素在所涉及的分区中各有一份。f 为补充楼体，记录楼高、首点和半米坐标增量。s、p 是以米为坐标的站点和场所，p 中的校园外圈仍按半米整数编码。

渲染使用 [Three.js](https://github.com/mrdoob/three.js) r180 的本地构建，见 [MIT 许可](THREE-LICENSE.txt)。音频是 Web Audio 实时合成的原创音乐与环境声。

<details>
<summary>封面制作信息</summary>

内置 imagegen 生成，[cover.webp](cover.webp) 储存在仓库根目录。标题为独立绘制的 SVG。

Use case: stylized-concept. A stunning cinematic widescreen 16:9 full bleed key art illustration for an original contemporary open world Shanghai night driving game. Art only, absolutely no titles, no typography, no logos. Composed for an interface overlay ON THE LEFT, keep LEFT 40% moody, atmospheric, deep midnight ink blue shadows with silhouetted architecture details in faint haze, distant neon. On the RIGHT around x=73% a striking adult Chinese woman in her late twenties, fierce short black windblown bob, confident, cool expression looking back at viewer over shoulder in three-quarter profile, wearing a racing red cropped motorsport jacket with a broad ivory stripe and black detailing, dark jeans, casually leaning on the rear flank of her beautiful low, modified silvery ice-blue late-90s Japanese sports coupe with lit red circular taillights, black spoiler, glossy bodywork and wheels. She is a prominent hero from head to upper thigh, head roughly 17% below top of frame. Dynamic low camera angle. Behind them from center to right, iconic unmistakable Shanghai skyline with Oriental Pearl Tower, Shanghai Tower, the Bund, warm apricot sun setting over the river, blazing tangerine coral pink clouds fading to dark blue, birds, glowing street lights, wet pavement reflections. Exquisite and bold premium hand painted graphic novel illustration, razor sharp ink outlines, rich expressive screen print details, dramatic cyan and vermilion rim lights on hair and car, atmospheric depth, stylized realism, very polished, masterpiece. No collage, no borders, no text, no interface.
</details>
