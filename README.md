# Lexique 微信小程序

当前版本展示有真人视频或实拍照片的词条，支持搜索、中英文、术语解释和发音。清单与网页共用素材映射。照片和视频从 HTTPS 素材站加载，发音文件放在小程序分包中。

## 构建和体验

网页或素材清单更新后，在本项目执行：

```sh
node tools/sync-catalog.cjs /Users/sy/ballet-app
npm run build:weapp
```

在微信开发者工具导入本项目目录（包含 `project.config.json`）。`miniprogramRoot` 指向 `dist/`。当前配置使用 `touristappid`，只用于本地开发。打开词条页，检查大踢腿视频、temps lié 视频版本、arabesque 照片、常速和慢速发音。

## 正式发布

1. 登录[微信公众平台](https://mp.weixin.qq.com/)，用小程序账号取得正式 AppID。填写名称、简介与服务类目，完成后台要求的小程序备案与其他资料。
2. 在开发者工具导入项目时选正式 AppID，或者替换根目录 `project.config.json` 里的 `touristappid`。保留域名校验。
3. 当前媒体地址是 Lexique 的 Sites 地址。用正式 AppID 在开启域名校验的真机环境验证照片和视频。如果微信后台无法接受该域名或真机无法加载，将网页的 `public/photos` 和 `public/videos` 放到微信可配置的 HTTPS 素材域名，保留 `/photos/`、`/videos/` 路径。配置后台所需的服务器合法域名，然后重新构建：

   ```sh
   LEXIQUE_MEDIA_ORIGIN=https://media.example.com npm run build:weapp
   ```

4. 微信开发者工具点击「上传」，填写版本号和备注。微信公众平台「版本管理」找到开发版，设为体验版并扫码，在手机上验证检索、详情、音频、视频和大图。
5. 在「版本管理」提交审核，按实际功能填写类目与审核说明。审核通过后点击「发布」。

参考：[微信小程序开发文档](https://developers.weixin.qq.com/miniprogram/dev/framework/) · [工信部备案通知](https://shxca.miit.gov.cn/xxgk/zcwj/wjfb/art/2023/art_cb5cdde298da4e13ba16363292533345.html)
