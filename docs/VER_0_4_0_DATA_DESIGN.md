# MY STUDY ver.0.4.0 データ構造詳細設計

作成日：2026-12-11  
対象ブランチ：develop/v0.4.0  
状態：実装照合済み。実機での受け入れテストは別途必要。

## 1. 現行データ構造の確認

IndexedDB：
- DB名：myStudyDB
- 現行バージョン：6（2026-12-12時点）

Object Store：
| Store | Key | 現在の役割 |
|---|---|---|
| questions | id | CSV由来の問題データ |
| history | id | 問題単位の正解数・解答回数・最終解答日時 |
| sessions | autoIncrement | 演習セッションと問題ごとの結果 |
| synonyms | id | 記述式の類義語判定 |
| materials | id | 教材メタデータ |
| reviewItems | id | 手動・自動の復習ブックマーク |
| reviewSchedules | id | 問題ごとの反復学習スケジュール |
| dailyReviewSets | date | 日付ごとに固定する今日の復習セット |
| questionBankV2 | id（questionKey） | 教材別に一意な問題本体 |
| questionProgressV2 | id（questionKey） | 教材・問題ごとの学習進捗 |

### 現在の主なレコード形式

教材（materials）：
```js
{
  id: "material-...",
  title: "教材タイトル",
  subject: "英語",
  category: "教材分類",
  classificationName: "UNIT"
}
```

問題（questions）：
```js
{
  id: "A01001",
  word: "example",
  meaning: "例",
  partOfSpeech: "名詞",
  unit: "1",
  material: "教材タイトル",
  materialId: "material-...",
  subject: "英語"
}
```

問題単位の履歴（history）：
```js
{
  id: "A01001",
  attempts: 5,
  correct: 4,
  lastAnsweredAt: "ISO日時"
}
```

学習セッション（sessions）：
```js
{
  startedAt: "ISO日時",
  endedAt: "ISO日時",
  material: "教材タイトル",
  materialId: "material-...",
  subject: "英語",
  category: "教材分類",
  units: ["1", "2"],
  answeringDurationSeconds: 300,
  durationSeconds: 300,
  status: "completed",
  sessionType: "practice",
  excludeFromAccuracy: false,
  questionCount: 2,
  correctCount: 1,
  incorrectCount: 1,
  timeoutCount: 0,
  questions: [
    {
      id: "A01001",
      unit: "1",
      result: "correct",
      answerDurationSeconds: 4
    }
  ]
}
```

※上記はコードから確認できたフィールドを示す代表例。全レコードが必ず全フィールドを持つという意味ではない。

## 2. 設計上の課題

### 2.1 問題IDの一意性

現行のquestionsとhistoryは問題ID単独をキーとしている。異なる教材で同じIDが使われると、問題データや履歴が衝突する可能性がある。

今後は論理上の問題識別子を「教材ID＋問題ID」とする。

例：
- materialId = material-red
- questionId = A01001
- 論理キー = material-red::A01001

ただし、現行ストアのkeyPathは変更しない。IndexedDBの既存ストアのkeyPathを安全に変更するには新ストアへの段階的移行が必要なため、既存データを保持したまま新しい複合キー対応ストアを追加する方式を採用候補とする。

### 2.2 教材の削除と履歴の保持

教材削除時に削除してよいのは教材メタデータと、その教材に属する問題データ。学習履歴・学習セッション・復習履歴は削除しない。

教材削除後も分析画面で過去の学習記録を表示できるように、セッションには当時の教材名・教科・分類をスナップショットとして保持する。

### 2.3 再登録時の履歴引き継ぎ

同じ教材を再登録したときに履歴を引き継ぐため、教材IDは教材タイトルだけでなく、教材の安定した識別情報に基づいて扱う必要がある。

初期段階では既存の教材ID生成規則を変更せず、タイトル一致・ID一致・問題ID一致を確認する。曖昧な一致を自動統合しない。将来的にはユーザーが教材を同一教材として再登録するか選択できる照合手順を用意する。

### 2.4 現行historyの限界

現行historyにはmaterialIdがなく、idだけで保存される。既存レコードを教材へ確実に割り当てられないケースがある。

移行時は次の優先順位で紐付ける：
1. 現行questionsに存在する問題IDが1教材だけに属する場合、その教材IDを付与する。
2. 同じ問題IDが複数教材に存在する場合、推測で割り当てず「要確認」として旧historyを保持する。
3. 対応する問題が見つからない場合も旧historyを削除しない。

## 3. 目標データモデル

### 3.1 教材（materials）

教材の基本情報を保持する。
- id
- title
- subject
- category
- classificationName
- createdAt / updatedAt（追加候補）
- status（active / archived 等、必要に応じて）

削除時は原則として論理削除または教材メタデータ削除とし、学習履歴は維持する。教材を削除した事実を履歴分析で扱う必要がある場合は、教材のスナップショットまたはアーカイブ状態を保持する。

### 3.2 問題（questions）

問題本文・選択肢・解答に関する教材データを保持する。
- materialId
- questionId（CSV上のID）
- 内容・解答データ
- unit
- subject
- schemaVersion（将来の形式変更用、追加候補）

複合識別子を導入する場合は新ストア（例：questionBankV2）を作成し、現行questionsを移行元として保持する。移行完了・検証前に旧ストアを削除しない。

### 3.3 学習履歴（questionProgress）

問題ごとの累積成績・復習用状態を保持する。
- key：materialId::questionId
- materialId
- questionId
- attempts
- correct
- lastAnsweredAt
- lastResult
- nextReviewAt（反復学習導入時）
- intervalDays / repetitionLevel（アルゴリズム採用時）

現行historyは互換性確保のため移行期間中保持する。既存コードが参照する履歴形式を一度に変更しない。

### 3.4 学習セッション（sessions）

セッション単位の集計と各問題の結果を保持する。
- startedAt / endedAt
- materialId
- materialTitleSnapshot
- subjectSnapshot
- categorySnapshot
- sessionType
- answeringDurationSeconds
- status
- questions（各問題の識別子・結果・解答時間）

既存フィールドは削除・改名しない。新フィールドを追加して段階的に利用する。

### 3.5 復習データ

現行reviewItemsはブックマークとして維持する。計画的反復学習の状態はブックマークと役割が異なるため、別ストア（例：reviewSchedule）に分ける。

reviewSchedule候補フィールド：
- key：materialId::questionId または単元キー
- materialId
- questionId（単元復習の場合はunitKey）
- lastReviewedAt
- nextReviewAt
- intervalDays
- repetitionLevel
- lastResult
- updatedAt

ブックマーク削除で反復学習の進捗が消えない設計にする。

### 3.6 類義語データ

現行synonymsのレコード形式と用途を維持する。問題ID衝突の可能性があるため、将来は教材IDまたは問題の複合キーとの関係を確認する。

## 4. IndexedDB移行方針

- DB_VERSIONは実際に新ストア・インデックスを導入する段階でのみ増やす。
- onupgradeneededでは既存ストアを削除・再作成しない。
- 新ストアは存在確認後に追加する。
- 大量データの変換が必要な場合は、スキーマ更新と通常データ移行を分け、移行状態を記録して再実行可能にする。
- 移行前にバックアップを推奨し、移行完了・件数照合・代表レコード照合を行う。
- 移行に失敗しても旧ストアが残るようにする。
- 複数タブでDBを開いている場合のversionchange / blockedを適切に扱う。

## 5. バックアップ設計

現行バックアップ形式：
- format：MY-STUDY-BACKUP
- version：1（現行実装。後方互換性を保ったまま改訂が必要）
- data：questions、history、sessions、synonyms、materials、reviewItems、reviewSchedules、dailyReviewSets

改善方針：
- 新ストアを追加したらバックアップ対象にも含める。
- バックアップ形式のversionを更新し、旧version 1も復元できるようにする。
- 復元前に現在のDBを自動的に別バックアップとして書き出す、または復元前確認を強化する。
- 復元データは全件検証してから単一readwrite transactionで置換する。
- 自動バックアップは端末内の保持数・保存先・実行タイミングを設計する。ブラウザ/PWAのバックグラウンド実行には制約があるため、アプリ起動時・データ更新後など確実に実行できるタイミングを中心に検討する。
- 端末内自動バックアップは端末故障への対策にはならない。手動JSON書き出しを残す。

## 6. 実装前に必要なテスト

1. DB v4から新バージョンへアップグレードして全ストアのデータが残る。
2. 問題IDが異なる教材間で重複しても新方式では衝突しない。
3. 既存historyを一意に紐付けできるものだけ移行し、曖昧な履歴は保持される。
4. 教材削除後も過去の学習時間・正答率・セッションが分析に残る。
5. 同じ教材を再登録したときに既存履歴を引き継げる。
6. CSV再インポートで既存の正解数・学習履歴・セッションが失われない。
7. 空の教材一覧でもホーム・問題集・復習・分析が正常表示される。
8. バックアップversion 1を復元できる。
9. 新形式バックアップの作成・復元ができる。
10. 復元失敗時に既存データが中途半端に消えない。

## 7. 実装順序

1. 既存データの代表レコードと全保存箇所を確認する。
2. 空状態でも動作する画面構成と教材メニューを先に設計する。
3. 複合キー対応ストアと移行処理を追加する。
4. CSVインポートを新データモデルに対応させる。
5. 学習履歴・セッション保存と分析処理を順次対応させる。
6. 復習スケジュールをブックマークから分離して追加する。
7. バックアップversion管理と自動バックアップを追加する。

## 8. 未確定事項

次の点はコード全体・実データを確認してから決める：
- 同じ教材を再登録したときの同一教材判定方法
- 教材削除を論理削除にするか、メタデータのみ削除するか
- questionProgress導入後の既存history互換期間
- 自動バックアップの保存先と保持数
- 復習スケジュールの初期間隔と調整ルール


## 9. 2026-12-12 現行実装との照合

- 現在の `js/db.js` は DB_VERSION 5。既存6ストアに `reviewSchedules` と `dailyReviewSets` を追加済み。
- 現行の手動バックアップは上記8ストアをすべて出力・復元する。
- バックアップ形式のversionは依然として1。version 1の旧バックアップでは反復学習用2ストアが存在しないため、復元時に空配列として扱う互換処理が実装されている。
- 復元は8ストアを単一readwrite transactionでclear後にputする置換方式。トランザクションの原子性はあるが、ユーザーが誤ったバックアップを選んだ場合に備え、復元前退避・確認UI・復元後照合を追加する。
- 現行DBの `questions` と `history` のkeyPathは引き続き `id`。複合キー対応はまだ実装していない。
- 既存の反復学習スケジュールは `reviewSchedules`、日次固定セットは `dailyReviewSets` を使用。旧案の `reviewSchedule` 単数形ではないため、今後は実装名に合わせる。
- ユーザー端末の実レコードは未確認。GitHub上のコードと設計書だけで実データ移行の安全性を断定しない。

## 10. 次の検証項目

1. DB_VERSION 5の8ストアについて、ユーザー端末で件数だけを表示する読み取り専用診断を行う。
2. 個人情報・問題本文を含めず、ストアごとの件数と代表的なキー形式のみ確認する。
3. 現在のJSONバックアップを別途保存してから、コピーした検証用データで移行テストを行う。
4. 教材間で問題IDが重複するケースと、履歴の割当先が一意でないケースを検証する。
5. 旧version 1バックアップ（反復学習ストアなし）と現行version 1バックアップ（反復学習ストアあり）の両方を復元テストする。


## 11. 2026-12-12 問題本体・学習履歴の衝突箇所調査

### 11.1 コード上で確認した衝突箇所

```text
js/problem.js
- loadCSVFile() がCSV上のIDをそのまま問題レコードのidに設定する。
- questionsストアはkeyPath=idのため、別教材で同じIDを使うと同じレコードを上書きする。
- CSV再取り込み後のstudyDatabase統合も new Map(... [item.id, item]) を使うため、同じIDの別教材を同時に保持できない。
- loadStudyHistory() はhistoryのidをキーに履歴オブジェクトを構築する。
- saveStudyHistory() はそのidをhistoryストアへ保存する。
- 出題優先度の計算と回答後の更新もstudyHistory[question.id]を参照・更新する。
- したがって、問題本体と学習履歴の双方で教材横断のID衝突が起こる。

js/db.js
- questionsとhistoryのkeyPathはどちらもid。
- 既存ストアのkeyPathは変更できないため、既存ストアの削除・再作成は行わない。

js/problem.js / js/review.js
- 復習IDは教材IDと問題IDの複合形式に変更を開始した。
- 新方式ではCSV上の元ID（sourceId）と内部識別子を混同しないようにする必要がある。
```

### 11.2 新しい内部識別子

新方式では次の2つを明確に分ける。

- sourceId：CSVに記載された元の問題ID。教材内での識別・表示・外部データとの照合に使う。
- questionKey：教材IDとsourceIdから生成するアプリ内部の一意キー。

生成形式：
`q:${encodeURIComponent(materialId)}:${encodeURIComponent(sourceId)}`

新しい問題レコード例：
```js
{
  id: "q:material-red:A01001",
  sourceId: "A01001",
  materialId: "material-red",
  word: "example",
  meaning: "例",
  unit: "1"
}
```

内部キーは必ず共通ヘルパーで生成する。文字列を個別に連結する実装を各所へ散らさない。
復習IDもsourceIdを使い、内部キーを二重に埋め込まない。

### 11.3 IndexedDBの段階的移行案

既存のquestions/historyストアは残す。次のストアをDB_VERSION更新時に追加する。

| Store | Key | 役割 |
|---|---|---|
| questionBankV2 | id（questionKey） | 教材IDを含む一意な問題本体 |
| questionProgressV2 | id（questionKey） | 教材別の正解数・解答回数・最終解答日時 |

- 旧questionsは移行元として保持し、移行成功・件数照合まで削除しない。
- 旧historyも移行元として保持し、移行成功・件数照合まで削除しない。
- 新規CSV取り込みはquestionBankV2へ保存する。
- 問題一覧は旧questionsとquestionBankV2を単純にIDだけでMap化せず、questionKeyで統合する。
- 新しい学習履歴はquestionProgressV2へ保存する。
- バックアップ・復元にも2ストアを追加し、旧バックアップの欠落ストアは空配列として扱う。

### 11.4 旧データの移行ルール

問題本体：
1. 旧questionsの各レコードからmaterialIdとsourceId（旧id）を取得する。
2. 両方が確認できるレコードだけquestionBankV2へ複製する。
3. materialIdが欠落する場合は教材メタデータ・既存の教材タイトルとの一意な照合を試す。
4. 複数候補・候補なしの場合は旧questionsに残し、自動割当しない。
5. 移行先に同じquestionKeyが既に存在する場合は上書きせず、内容一致を検証する。

学習履歴：
1. 旧historyのidを旧questionsのsourceIdと照合する。
2. 対応する問題が1件だけの場合に限り、そのmaterialIdのquestionKeyへ移行する。
3. 同じsourceIdが複数教材に存在する場合、既存historyは教材を特定できないため旧historyに保持し、いずれの教材にも複製しない。
4. 問題が見つからない履歴も旧historyに保持する。
5. 旧履歴と新履歴のattempts/correct/lastAnsweredAtを照合する。曖昧な履歴を複数教材へ複製して成績を水増ししない。

過去に旧questionsストアで上書きされた問題本体や、旧historyで混ざった履歴は、現在残っているデータだけでは完全復元できない場合がある。

### 11.5 参照先の一括対応が必要な領域

questionKey導入時は以下を同じ変更単位で対応する。

- CSV取り込み、教材別問題一覧、問題検索、出題候補抽出
- 4択の選択肢IDと正誤判定
- studyHistory相当の読み書きと出題優先度
- reviewItems / reviewSchedules / dailyReviewSets の問題参照
- sessions.questions内の問題参照（sourceIdとmaterialIdを併記）
- synonyms内の問題参照と類義語候補のグルーピング
- 分析画面でのセッション集計・問題別参照
- バックアップ・復元・データ診断

セッションの過去データは削除・再計算せず、既存のsourceId・materialId・教材名スナップショットを維持する。新規セッションにはquestionKeyとsourceIdの両方を保存する。

### 11.6 実装順序と受け入れ条件

1. 共通のquestionKey生成・解析ヘルパーを追加。
2. DB_VERSIONを更新し、questionBankV2 / questionProgressV2を追加（既存ストアは保持）。
3. 読み込み処理を旧・新ストアの併用にする。
4. 旧データを一意に判定できるものだけ移行。
5. CSV取り込み・問題一覧・出題・履歴保存を新キーへ切り替える。
6. 復習・類義語・セッション・分析を新キー対応にする。
7. バックアップと診断を更新。
8. 件数・内容・成績を照合し、移行を再実行してもデータが増殖・上書きされないことを確認。

受け入れ条件：
- 異なる教材で同じsourceIdを持つ問題を両方保存・表示・出題できる。
- 各教材の正解数・解答回数が独立して更新される。
- 旧データは照合完了まで残る。
- 判定不能な旧履歴は旧ストアに保持され、推測で割り当てられない。
- 既存の復習予定・ブックマーク・分析用セッションが参照切れにならない。
- 旧バックアップと新バックアップの双方を復元できる。
- 既存データを削除・リセットせずに移行できる。


## 12. 2026-12-12 第1・第2段階の実装状況

- 共通関数 `createQuestionKey(materialId, sourceId)` と `parseQuestionKey(questionKey)` を `js/db.js` に追加。
- IndexedDBをDB_VERSION 6へ更新し、`questionBankV2` と `questionProgressV2` を追加。既存8ストアは削除・変更しない。
- 手動バックアップに新2ストアを含め、復元でも新2ストアを復元する。
- 旧バックアップに新2ストアの配列がない場合は空配列として扱い、version 1の旧形式を引き続き復元できるようにする。
- データ診断に新2ストアの件数を追加。
- Service Workerキャッシュ名を `my-study-v66` に更新。
- この段階では既存問題・履歴の移行、新規CSVの保存先切替、出題・採点処理の切替は行わない。新ストアは空のまま作成され、既存データは旧ストアに保持される。
- 次段階では、旧問題データの一意な移行とCSV取込先の切替を、読み込み互換レイヤーと合わせて実装する。学習履歴の移行は教材を一意に特定できる場合だけに限定する。


## 13. 2026-12-12 第3段階：旧問題データのV2移行

- 起動時に旧 `questions` を読み込み、従来どおり教材メタデータを補完した後、`questionBankV2` へ移行する。
- V2の主キーは `createQuestionKey(materialId, sourceId)`。元CSVのIDは `sourceId` として保持する。
- V2レコードの `id` は複合キー、`questionKey` も同じ値とする。
- 既に同じ複合キーのV2レコードがある場合は上書きしない。途中で処理が中断しても次回起動時に再実行できる。
- 旧 `questions` は削除・変更せず、移行元として保持する。
- 画面側には互換形式（`id=sourceId`、`questionKey` を追加）でV2レコードを渡す。V2へ移行できない旧レコードも画面利用のため残す。
- この段階ではCSV新規取り込み先、学習履歴、セッション、復習IDの全面切替は行わない。旧historyはそのまま保持し、教材を一意に特定する移行処理は次段階で行う。
- 既存の旧questionsとV2を二重に表示しないよう、V2へ移行済みの旧レコードは互換読み込み対象から除外する。
- 移行はレコード単位で保存し、失敗時も旧データを残す。件数・内容の実機照合は本番デプロイ前に必要。

## 14. 2026-12-12 第4段階：旧学習履歴のV2移行

- 起動時に旧 `history` と旧 `questions` の対応を照合し、sourceIdがちょうど1つのmaterialIdに対応する履歴だけを `questionProgressV2` へ複製する。
- 同じsourceIdが複数教材に存在する場合は曖昧として移行しない。対応する問題がない履歴も移行しない。どちらも旧 `history` にそのまま保持する。
- V2レコードは `id=questionKey` とし、`questionKey`、`materialId`、`sourceId`、`attempts`、`correct`、`lastAnsweredAt` を保存する。
- 既存の `questionProgressV2` レコードは上書きしない。途中中断後の再実行でも既存進捗を保持する。
- この段階では既存UIの履歴読み書き・出題優先度は旧 `history` のまま。新旧履歴を二重計上しないよう、V2を分析や出題にまだ利用しない。
- 移行結果は件数のみコンソールに記録し、問題本文や学習内容は出力しない。
- 旧 `history` は削除・変更しない。実機の件数照合と新旧読み書きの切替が完了するまで保持する。

## 15. 2026-12-12 第5段階：V2学習履歴の読み書き切替

- 問題データの読み込みとV2移行を先に完了し、その後に学習履歴を読み込む初期化順へ変更。
- 履歴は旧 `history` と `questionProgressV2` の両方を読み込む。V2問題は `questionKey` を参照キーとし、旧形式問題のみ旧IDを使う。
- 出題優先度の比較も `questionKey` を優先する。教材間で同じsourceIdを持つ問題が同じ履歴を共有しない。
- 回答後はV2問題の進捗を `questionProgressV2` に保存し、questionKey・materialId・sourceIdを併記する。V2キーのない旧形式問題は旧 `history` に保存する。
- 旧 `history` は読み込み互換のため残し、V2問題の回答で旧レコードを更新・削除しない。
- 新規セッションの問題結果にもquestionKey・sourceId・materialIdを記録する。過去セッションは変更しない。
- 間違えた問題の再演習・復習ボタンで元問題を検索する際、materialIdも照合して教材間の同一ID衝突を避ける。
- この段階では分析画面の集計方法や復習ストアのキー形式は変更しない。実機での回答・再起動後の履歴確認は別途必要。

## 16. 2026-12-12 第6段階：復習データのquestionKey統一

- 英単語のブックマーク・復習スケジュール・日別復習セットに `questionKey`、`sourceId`、`materialId` を保持する。
- 既存の `vocab:<materialId>:<questionId>` IDは互換性のため維持し、内部参照キーとして `q:<materialId>:<sourceId>` 形式のquestionKeyを併記する。
- 旧ID移行では教材と問題の一致を確認したうえでquestionKeyを付与する。移行先が既に存在する場合は既存データを上書きせず旧レコードを保持する。
- 日別セットはquestionKeyを保存し、回答完了時はquestionKeyを優先して対象エントリだけを更新する。旧セットはID照合へフォールバックする。
- 復習開始時もquestionKeyを優先して問題を特定し、旧形式のquestionId/materialId照合を互換経路として残す。
- 数学の復習ID（`math:<hash>`）は現状の安定IDを維持し、英単語の教材別キーと混在させない。
- 既存のブックマーク・スケジュール・日別セットは削除しない。移行先の重複レコードがある場合の自動統合は行わず、データ損失を避ける。

## 17. 2026-12-12 第7段階：分析集計とセッション互換性

- 単元別分析では復習セッションも解答時間の平均に含めるが、`excludeFromAccuracy` がtrueの復習セッションは正答率・正解数・不正解数の集計から除外する。ホーム画面の集計と同様、正答率は正解・不正解が確定した通常回答のみを分母とする。
- 時間切れは回答数・正答率の分母に加えず、別件数として表示する。解答時間は復習・通常演習・時間切れを含め、実際に計測できた問題だけを平均へ反映する。
- 新規の単語セッションは各問題の `answerDurationSeconds` を保存し、セッション全体の `answeringDurationSeconds` との整合を保つ。過去セッションに問題別時間がない場合は推測値を作らず「計測データなし」とする。
- 新規セッションに `sessionSchemaVersion: 2` を付与する。過去セッションは変換・削除せず、既存の `materialId`、教材名、`sourceId`、`questionKey` の有無にかかわらず従来どおり読み込む。
- 分析画面は問題IDによる重複排除を行わず、セッション内の回答記録を1回答として集計する。同一問題の再回答も学習履歴として正しく数える。

