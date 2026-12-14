# お知らせ配信

LINK BASEの専用管理者メニュー（`https://linkbase-admin-message.onrender.com/?mode=admin`）の「お知らせ配信」から、エロハブの既存の管理者ログインを経由して開く。管理APIは既存の署名付き管理者セッションを検証する。4サイトに公開するデータは既存の `link-library-admin` サービスが共有する。

| 配信先 | GitHub | ブランチ | Render公開フォルダ |
| --- | --- | --- | --- |
| ミニゲーム集 | Hibiki2026/Mini-games | main | `.` |
| 工場ゲーム集 | Hibiki2026/Mini-games | render/workshop-03 | `factory-hub-dist`（`factory-collection/build.sh` で生成） |
| ゲームハブ（Unity GAME HUB） | Hibiki2026/Unitywebglplayer | main | `.` |
| エロハブ | Hibiki2026/Mini-games | link-library | `link-library` |

## 本番の共有保存先

初期コミットのある専用の非公開GitHubリポジトリを用意する。Renderの既存サービス `link-library-admin` に次の環境変数を追加する。

- `ANNOUNCEMENTS_REPO` は非公開リポジトリの `所有者/名前`。
- `ANNOUNCEMENTS_BRANCH` は保存先ブランチ。省略時は `main`。
- `ANNOUNCEMENTS_TOKEN` は当該リポジトリのみに限定したGitHubのfine-grained token。Contentsの読み取り・書き込みと、GitHubが付与するMetadataの読み取りが必要。値はRenderの環境変数に保存する。

既存の `ADMIN_PASSWORD` と `FRONTEND_ORIGIN` を維持する。最初の公開時に共有の `announcements.json` を作成する。保存にはGitHubのファイルSHAを使用し、競合時は読み直す。保存先を設定しない状態では公開APIは空の一覧を返し、管理画面では保存先未設定を表示する。既存の `/health` の `announcementsConfigured` は環境変数がそろったことを示す。保存先のアクセス可否は管理画面で履歴が取得できることを確認する。

## 試験環境

`link-library-server/announcements.browser.cjs` は4サイトのトップ、既存のログイン処理、実際の配信APIを起動する。GitHubへの接続だけを一時ファイルで動く試験用サービスに置き換える。試験告知はこの一時ファイルに保存する。

1. 3つの別チェックアウトを用意し、工場側は `bash factory-collection/build.sh` を実行する。
2. Playwrightを利用できる環境で、`MINI_TEST_ROOT`、`WORKSHOP_TEST_ROOT`（ビルド出力）、`UNITY_TEST_ROOT` に3サイトのフォルダを指定する。
3. `node link-library-server/announcements.browser.cjs` を実行する。WebKitでは `TEST_WEBKIT=1` を指定する。

公開APIは `GET /announcements?site=<mini|workshop|unity|library>`。公開中で対象サイトに含まれる記事の表示用フィールドを返す。履歴と書き込みは `/admin/announcements` で管理者セッションが必要。
