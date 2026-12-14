# お知らせ配信

LINK BASEの専用管理者メニュー（`https://linkbase-admin-message.onrender.com/?mode=admin`）からApps Scriptにログインし、「お知らせ配信」を同じ画面内で開く。現行のApps Script画面では、配信APIの操作ごとに管理者セッションをサーバーで検証し、60秒の使い切り認可コードを発行する。配信APIは元のApps Scriptデプロイで認可コードを照合する。配信のためのパスワード入力は不要。認可コードは作品編集や既存カタログの更新には使えない。 管理者パスワードはApps Scriptのスクリプト プロパティに `ADMIN_PASSWORD`（12〜200文字）を設定して変更する。設定中は旧パスワードと既存セッションが無効になる。新しい値で最初にログインするとハッシュへ切り替わり、平文のプロパティを削除する。4サイトに公開するデータは既存の `link-library-admin` サービスが共有する。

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

既存の `ADMIN_PASSWORD` と `FRONTEND_ORIGIN` を維持する。 配信の管理操作は既存のApps Scriptデプロイの画面オリジンを許可する。Google側の画面オリジンが変わった場合は `ANNOUNCEMENTS_ADMIN_ORIGIN` に実際のHTTPSオリジンを指定する。最初の公開時に共有の `announcements.json` を作成する。保存にはGitHubのファイルSHAを使用し、競合時は読み直す。保存先を設定しない状態では公開APIは空の一覧を返し、管理画面では保存先未設定を表示する。既存の `/health` の `announcementsConfigured` は環境変数がそろったことを示す。保存先のアクセス可否は管理画面で履歴が取得できることを確認する。

## 試験環境

`link-library-server/announcements.browser.cjs` は4サイトのトップ、Apps Scriptの管理者HTML、実際の配信APIを起動する。Apps Scriptのログインは試験用の応答を使用し、使い切り認可コードは実際のApps Script用コードと配信サーバーで検証する。GitHubへの接続だけを一時ファイルで動く試験用サービスに置き換える。試験告知はこの一時ファイルに保存する。

1. 3つの別チェックアウトを用意し、工場側は `bash factory-collection/build.sh` を実行する。
2. Playwrightを利用できる環境で、`MINI_TEST_ROOT`、`WORKSHOP_TEST_ROOT`（ビルド出力）、`UNITY_TEST_ROOT` に3サイトのフォルダを指定する。
3. `GAS_TEST_TEMPLATE` に管理者用の `message-gas/Index.html` を指定し、`node link-library-server/announcements.browser.cjs` を実行する。WebKitでは `TEST_WEBKIT=1` を指定する。

公開APIは `GET /announcements?site=<mini|workshop|unity|library>`。公開中で対象サイトに含まれる記事の表示用フィールドを返す。履歴と書き込みは `/admin/announcements` で管理者セッションが必要。
