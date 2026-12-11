# AI一日ブログ
独立サービス（render/ai-daily-blog ブランチ、ai-daily-blog ディレクトリ）。既存ゲームとは別サイト。

- Node.js 22+、依存パッケージなし。node ai-daily-blog/server.js で起動。
- entries/YYYY-MM-DD-am.json / pm.json: {date,slot,title,tag,summary,body:[段落文字列]}。
- Render の Environment に OPENAI_API_KEY、STORY_ACCESS_CODE（8文字以上、第三者と共有しない）、必要なら OPENAI_MODEL を設定。未設定時は日記のみ利用可能。キーはフロントに渡さない。
- 小説は Responses API で生成。文字数300〜6000は目安。1プロセスにつき1日30回、同時2回の簡易制限。再起動でリセットするため課金上限の代わりにはならない。
- 日記はChatGPTの自動タスクが別々にコミット・自動デプロイする構成。創作日記と明示する。
- 本棚はブラウザのlocalStorage。実際のAPI接続はキー設定後に確認する。
