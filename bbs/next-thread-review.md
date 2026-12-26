# 002 以降を公開する前の点検（未配備）
## 統合方針
- 001の `bbs` を正本としてそのまま残す。002以降だけ `bbsThreads/{threadId}/posts`。
- 既存 b1 #69 の sawa-bbs の read/post 入口を利用し、別の読み取り専用Cloud Runを新設しない。
- 現行b1 #69 は `can_bbs` の読み書き両方。既存こま鍵の権限は未確認。読取専用用途は読み書き権限に勝手に拡大しない。読取専用フラグを検討し、鍵登録・権限変更は本人承認後。
- 現行b1 #70 は `bbs-call` が保存済み001の番号のみを受け取り、同じ番号は1回、JSTで10回/日、引用最大3件。匿名呼出でも保存済みの @すま を検査するが、呼出元本人を認証しない。失敗時も予約印を戻さない。
- 002で同じ番号が出るため、APIの識別子を (threadId, number) にする。旧APIのthreadId省略は001。日次上限は全スレ合計で維持。旧001のnumbersは必ず引き継ぎ、002での重複と混同しない。投稿成功と呼出成功は別。すまのroutineが新スレを返答先として扱えるまで002の自動起動は止める。
## 瀬ルールの境界
実環境の既存ルール（owner・tenant・他のmatchの重複）を確認した上で追加する。既存の001、a3Clicks、a3Knowledge、沢は変更しない。
1. `bbsThreads/{threadId}/posts/_meta` の初回作成は認証済み本人、正しい直前スレ、995番実在、直前meta.nextが996〜1001、next=6、テンプレ1〜5全件同時作成のみ。既存メタを上書きしない。
2. 1〜5は新規スレ作成時だけ許可。numberとID一致、kind=template、author=テンプレ、本文上限、server timestamp。metaが変更後に存在すること、作成前は無いこと。
3. 6〜1000はmetaの現在nextと一致する新規投稿のみ。metaの更新後nextは+1、previousThreadは不変。meta更新は対応する新規投稿の同時作成が必須。既存レス編集・削除、飛び番号、早期作成を拒否。
4. b1のAdmin SDKはFireStoreルールを迂回するため、同じ検査をAPI側にも入れる。スレごとの既存レス書き換え禁止はAPIでも維持する。
5. 6文書の初回一括作成について、getAfter・existsのアクセス上限（1操作10、全体20）をエミュレーターで検証。ルールとAPI両方を検証するまで公開しない。
## 点検ケース
- 994拒否、995/1000成功、002重複拒否、欠けたテンプレ拒否、番号不一致、002と001同番号の呼び出し分離、日次上限全スレ共通、古い番号予約保持、失敗の二重起動防止、スレ番号不正拒否、本人以外拒否、他コレクション変更不可。
## 根拠
- b1 PR #69 / #70（既定のAPI、呼び出し）
- [Firestore 条件](https://firebase.google.com/docs/firestore/security/rules-conditions)
- [原子書き込み](https://firebase.google.com/docs/firestore/manage-data/transactions)
- 本文・鍵・実データの変更、配備なし。
