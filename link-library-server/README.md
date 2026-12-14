# お知らせ配信

LINK BASEの専用管理者メニュー（`https://linkbase-admin-message.onrender.com/?mode=admin`）からApps Scriptにログインし、「お知らせ配信」を同じ画面内で開く。現行のApps Script画面では、配信APIの操作ごとに管理者セッションをサーバーで検証し、60秒の使い切り認可コードを発行する。配信APIは元のApps Scriptデプロイで認可コードを照合する。配信のためのパスワード入力は不要。認可コードは作品編集や既存カタログの更新には使えない。 管理者パスワードはApps Scriptのスクリプト プロパティに `ADMIN_PASSWORD`（12〜200文字）を設定して変更する。設定中は旧パスワードと既存セッションが無効になる。新しい値で最初にログインするとハッシュへ切り替わり、平文のプロパティを削除する。4サイトに公開するデータは既存の `link-library-admin` サービスが共有する。

| 配信先 | GitHub | ブランチ | Render公開フォルダ |
| --- | --- | --- | --- |
| ミニゲーム集 | Hibiki2026/Mini-games | main | `.` |
| 工場ゲーム集 | Hibiki2026/Mini-games | render/workshop-03 | `factory-hub-dist`（`factory-collection/build.sh` で生成） |
| ゲームハブ（Unity GAME HUB） | Hibiki2026/Unitywebglplayer | main | `.` |
| エロハブ | Hibiki2026/Mini-games | link-library | `link-library` |

## 本番の共有保存先

Apps Scriptで配布版の `Code.gs.txt` を `Code.gs` に貼り替え、既存のWebアプリのデプロイを新しいバージョンに更新する。初回公開時に、メッセージ保存用の既存非公開スプレッドシートへお知らせ専用シート `SiteAnnouncements_v1` を追加する。既存の `Messages` シートには書き込まない。保存先の追加設定は不要。

配信の履歴・更新はApps Scriptが既存の管理者セッションを確認して処理する。公開APIは同じApps Scriptから、サイトごとに絞った公開中の記事を取得する。Apps Scriptが新版を提供するまでは、従来の保存先を設定していた構成のみその公開データを使う。本番では従来の保存先は未設定だったため、移行するお知らせデータは確認されていない。

## 試験環境

`link-library-server/announcements.browser.cjs` は4サイトのトップ、Apps Scriptの管理者HTML、実際の配信APIを起動する。Apps Scriptのログインとスプレッドシートの入出力は試験用の応答を使用し、保存・配信のコードと利用者向け配信サーバーを実行する。試験告知は試験環境でのみ保存する。

1. 3つの別チェックアウトを用意し、工場側は `bash factory-collection/build.sh` を実行する。
2. Playwrightを利用できる環境で、`MINI_TEST_ROOT`、`WORKSHOP_TEST_ROOT`（ビルド出力）、`UNITY_TEST_ROOT` に3サイトのフォルダを指定する。
3. `GAS_TEST_TEMPLATE` に管理者用の `message-gas/Index.html` を指定し、`node link-library-server/announcements.browser.cjs` を実行する。WebKitでは `TEST_WEBKIT=1` を指定する。

公開APIは `GET /announcements?site=<mini|workshop|unity|library>`。公開中で対象サイトに含まれる記事の表示用フィールドを返す。現行の履歴と書き込みは Apps Script 内の管理者操作で行う。
