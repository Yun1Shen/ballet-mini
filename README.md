# Lexique 微信小程序

当前版本展示有真人视频或实拍照片的词条，也展示首批清单指定的文字词条，支持搜索、中英文、术语解释和发音。清单与网页共用素材映射。照片和视频支持微信云存储或 HTTPS 素材站。当前开放词条的常速和慢速发音随词条详情分包分发。

## 构建和体验

网页或素材清单更新后，在本项目执行：

```sh
node tools/sync-catalog.cjs /Users/sy/ballet-app
npm run build:weapp
```

在微信开发者工具导入本项目目录（包含 `project.config.json`）。`miniprogramRoot` 指向 `dist/`。接入云存储时使用关联云环境的正式 AppID。打开词条页，检查 piqué 视频、temps lié 视频版本、arabesque 照片、常速和慢速发音。

## 微信云存储

按照 `src/data/public-catalog.json` 上传实拍照片、视频和封面到已关联的云环境，保留 `photos/` 和 `videos/` 子目录。例如 `lexique-media/v1/videos/pique-step.mp4`。云存储保留私有权限。词条详情调用 `lexiqueMediaUrls` 获得临时 HTTPS 链接，云函数校验小程序 AppID 和素材清单。

在 `.env.local` 设置云环境 ID：

```dotenv
TARO_APP_CLOUDBASE_ENV=your-env-id
```

运行 `npm run build:weapp`。没有配置云环境时使用 HTTPS 素材站，默认是 Lexique 的 Sites 地址，可用 `LEXIQUE_MEDIA_ORIGIN` 覆盖。

云函数使用 `cloudbaserc.local.json` 的 `envId`、`region` 和 `functions` 配置。函数环境变量 `LEXIQUE_APP_ID` 是小程序的正式 AppID，`LEXIQUE_FILE_PREFIX` 是素材目录的 `cloud://` File ID 前缀。同步素材清单时 `tools/sync-catalog.cjs` 会同时更新云函数的允许列表。上传新素材后，使用已登录的腾讯云 CloudBase CLI 重新部署：

```sh
tcb --config-file cloudbaserc.local.json fn deploy lexiqueMediaUrls --dir cloudfunctions/lexiqueMediaUrls --install-dependency true --force
```

## 正式发布

1. 登录[微信公众平台](https://mp.weixin.qq.com/)，用小程序账号取得正式 AppID。填写名称、简介与服务类目，完成后台要求的小程序备案与其他资料。
2. 在开发者工具导入项目时选正式 AppID，或者替换根目录 `project.config.json` 里的 `touristappid`。保留域名校验。
3. 用正式 AppID 在开启域名校验的真机环境验证照片和视频。使用自有 HTTPS 素材站时，在微信后台配置对应的服务器合法域名。
4. 微信开发者工具点击「上传」，填写版本号和备注。微信公众平台「版本管理」找到开发版，设为体验版并扫码，在手机上验证检索、详情、音频、视频和大图。
5. 在「版本管理」提交审核，按实际功能填写类目与审核说明。审核通过后点击「发布」。

参考：[微信小程序开发文档](https://developers.weixin.qq.com/miniprogram/dev/framework/) · [工信部备案通知](https://shxca.miit.gov.cn/xxgk/zcwj/wjfb/art/2023/art_cb5cdde298da4e13ba16363292533345.html)
