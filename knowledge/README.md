# a3 AI共通CSV資料集（現行入口・架空デモ）
- 保存位置: sawa-roreki / se-light / a3Knowledge / 表ID。1表1文書、rowsはcellsを持つmapの配列。
- a2 CSV・bbs・a3Clicksとは独立。初期は所有者の瀬専用ログインだけ、AIごとの書込権限は増やさない。
- 一覧、UTF-8 CSV貼付/ファイル、確認、別ID新規保存、CSV出力。内容はGitHubに保存しない。
- 500行、30列、200KBまでの試作。既存表上書き不可。
- 本番側のFirestore Rulesを変更する場合は、所有者・テナント条件と既存ルールを保持し、エミュレータで拒否/許可/重複/他コレクションの退行を試験する。
- 通常入口: a3トップの knowledge/（index.html）。demo.html は通常入口から分離した架空データの見本。
- demo.htmlは架空データのみ。ネットワーク/DB接続なし。
