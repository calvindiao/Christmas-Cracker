# Christmas Cracker

圣诞互动小礼物的素材和网页：三款可以捏碎的捏捏乐，加上签文、邮票、扭蛋机、拉炮和背景图。

## 目录

```
public/              可以放上网站的东西
  squishy/           三款捏捏乐的成品网页，打开就能玩
  images/            图片素材
    fortunes/        签文 8 张
    toys/            捏捏乐参考图 3 张
    stamps/          邮票 3 张
    props/           扭蛋机、英式拉炮
    backgrounds/     竖版背景 2 张
squishy-source/      捏捏乐的制作源文件（Blender 模型、脚本、引擎、测试），不用放上网站
docs/                说明文档
```

## 在自己电脑上看

直接双击 `index.html` 打不开捏捏乐，要在仓库根目录运行：

```sh
python3 -m http.server 8000 -d public
```

然后打开 http://localhost:8000/squishy/

## 圣诞贺卡

- `public/index.html` 是四页互动贺卡，`public/send.html`（网址 `/send`）是写署名的页面。
- 寄的人打开 `/send` 填自己的名字，得到自己的链接 `/c/…`。名字只写在链接里，几个人用都行。
- 「发给一个人」的链接只认第一个拉响拉炮的人，转发给别人会看到一页「拉炮已经响过啦」；「发到群里」和旧链接谁都能看。规则和认人的办法写在 `api/seat.js` 开头，记录放在 Vercel Blob 私有仓库 `christmas-card-seats`，只存加密摘要。
- 链接发到聊天里会显示成带图的小卡片，标题是「某某给你寄来一份圣诞惊喜」。这一步要在服务器上改网页标题，由 `api/card.js` 完成，放在 Vercel 上直接能用（配置在 `vercel.json`）。
- 改了文案跑 `python3 tools/fonts.py`，换了背景或拉炮跑 `node tools/share.cjs` 重做分享图。首页的手写标题是 `tools/title.svg`，换颜色跑 `node tools/title.cjs`。

## 图片对照表

文件名用英文，方便在网页里引用。除两张背景外都是透明底。

| 原名 | 现在的位置（`public/images/` 下） | 尺寸 |
|---|---|---|
| 上上签 | `fortunes/best-luck.webp` | 864×1152 |
| 健康签 | `fortunes/health.webp` | 864×1152 |
| 彩蛋签 | `fortunes/easter-egg.webp` | 864×1152 |
| 破局签 | `fortunes/breakthrough.webp` | 864×1152 |
| 自在签 | `fortunes/freedom.webp` | 864×1152 |
| 财气签 | `fortunes/wealth.webp` | 864×1152 |
| 远行签 | `fortunes/travel.webp` | 864×1152 |
| 锦鲤签 | `fortunes/koi.webp` | 864×1152 |
| 姜饼人捏捏乐 | `toys/gingerbread.webp` | 864×1152 |
| 袜子捏捏乐 | `toys/sock.webp` | 864×1152 |
| 雪人捏捏乐 | `toys/snowman.webp` | 864×1152 |
| 邮票1（圣诞老人） | `stamps/santa.webp` | 864×1152 |
| 邮票2（姜饼人） | `stamps/gingerbread.webp` | 864×1152 |
| 邮票3（雪人） | `stamps/snowman.webp` | 864×1152 |
| 扭蛋机 | `props/gumball-machine.webp` | 1024×1024 |
| 英式拉炮 | `props/christmas-cracker.webp` | 1152×864 |
| 背景1（雪景） | `backgrounds/snowy-forest.webp` | 756×1344 |
| 背景2（星空） | `backgrounds/starry-sky.webp` | 756×1344 |

## 文档

- [使用教程](docs/使用教程.md)：怎么放进网站、怎么玩、出问题怎么办
- [技术文档](docs/技术文档.md)：代码结构，改文字和颜色
- [做新款说明](docs/做新款说明.md)：做第四款捏捏乐时看
- [手感与外观要求](docs/手感与外观要求.md)：改手感之前先看

## 圣诞互动贺卡

`public/index.html` 是四页的互动贺卡，代码在 `public/card/`，素材在 `public/assets/`。约定见 [贺卡开发约定](docs/贺卡开发约定.md)，改文案后跑 `python3 tools/fonts.py`。
