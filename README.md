# zmk-adv-recovery

接続待ちの合図（アドバタイジング）が止まったときに自動で再開させる仕組みと、その記録をPCのブラウザ画面で読む仕組みをまとめた、ZMK用モジュールだよ。

作成: 2026-12-27。むーん決定「リポジトリ名 `zmk-adv-recovery`、公開でよい」への準備だね。**GitHubへの作成、実ビルド、実機確認はまだ**だよ。

## これは何か

症状はこうだね。左右どちらも有線で動き、左右の接続も生きているのに、PCとのBluetooth接続だけ切れて、接続待ちの合図（アドバタイジング）が再開しない。電源オフオンかUSBの抜き差しでしか戻らない形だよ（torabo-tsuki LPで2026-12-24に確認）。

このモジュールは、中央側（toraboでは右）で次をするよ。

- アクティブなプロファイルが10秒以上未接続なら、ZMK本体と同じ接続待ちの合図（アドバタイジング）の開始を試す
- 既に出ていれば何もしない。再開できた場合だけ「合図が本当に止まっていた」証拠として記録する
- 記録はsettingsに残る（キー `central_adv_recovery/state`）。電源オフオンや通常の焼き直しでは消えず、settings_resetで消える
- 再接続できたらLEDで印を出す（速く5回×2セット）。電源オン時の読み出しもあるけれど、LEDはサブ機能だね
- 記録は、Studio RPC＋Web画面で読める（読み取り専用）。日時と1回ごとの履歴は無く、累計と最後の1回分だけだよ

切断そのものの原因は分からないままだね。自動復帰で原因を隠さないため、印と記録を付けている形だよ。

## ファイル構成

| ファイル | 役割 |
|---|---|
| `zephyr/module.yml` | Zephyrモジュール宣言（名前 `zmk-adv-recovery`） |
| `CMakeLists.txt` / `Kconfig` | 設定で有効化する形（cormoranモジュールと同じ） |
| `src/central_adv_recovery.c` | 復帰本体＋記録＋LED印 |
| `include/central_adv_recovery.h` | 記録getterの宣言 |
| `src/studio/adv_recovery_rpc_handler.c` | 記録を返す読み出し口（登録名 `moonfox__adv_recovery`） |
| `proto/zmk/adv_recovery/record.proto` / `.options` | 記録の形の定義 |
| `web/` 一式 | 記録を読むWeb画面（日本語表示） |
| `.github/workflows/deploy-record-pages.yml` | Web画面をGitHub Pagesへ公開するワークフロー |

ウォッチドッグ本体は入れていないよ。あれはcormoranのモジュールで、torabo側で参照する形だね（後述）。

## GitHubリポジトリの作り方（公開）

1. GitHubで `zmk-adv-recovery` という名前の公開リポジトリを作る。
2. このフォルダの中身をそのまま入れる（`main` ブランチ）。
3. リポジトリ設定でPagesを有効にする（Settings → Pages → Source: GitHub Actions）。ワークフローが動くと `https://moonfox036.github.io/zmk-adv-recovery/` でWeb画面が開ける形だね。

公開されるのはコードとWeb画面だけだよ。パスワードやトークンは入っていないね。記録の値は公開されず、読めるのはUSBでつないだ本人のキーボードだけだよ。

注意点として、読み出し口は `ZMK_STUDIO_RPC_HANDLER_UNSECURED` だよ。物理的に接続できる人（USBケーブルをつなげる人、BluetoothでStudio接続できる人）なら、ロック解除なしで記録6項目（回数と秒数）を読めるね。書き換えや削除の要求は無いよ。

## torabo側の変更手順（`_v4` ブランチ）

本体への修正は、参照1件と設定数行と、旧本体の取り除きだけだよ。**旧本体を取り除かないと、同じ処理が二重に入ってビルドで衝突する**から注意してね。

1. 別ブランチ `v0.3+dya-dial-gesture_v4` を作る。
2. `config/west.yml` に参照を足す。`remotes:` に次を足し、`projects:` にモジュールを足す形だね。

```yaml
  remotes:
    - name: moonfox036
      url-base: https://github.com/moonfox036
  projects:
    - name: zmk-adv-recovery
      remote: moonfox036
      revision: main
```

3. 右conf（`boards/shields/torabo_tsuki_lp/torabo_tsuki_lp_right.conf`）の末尾に2行足す。左confは変更なしだよ。

```
CONFIG_ZMK_ADV_RECOVERY=y
CONFIG_ZMK_ADV_RECOVERY_STUDIO_RPC=y
```

4. 旧本体を取り除く。`src/central_adv_recovery.c` を削除し、ルート `CMakeLists.txt` の右セントラル用3行を削除する形だね。

```cmake
  if(CONFIG_SHIELD_TORABO_TSUKI_LP_RIGHT AND CONFIG_ZMK_SPLIT_ROLE_CENTRAL)
    zephyr_library_sources(src/central_adv_recovery.c)
  endif()
```

5. 保存のたびにビルドが走るから、判定は最後の保存後のビルドだけだね。ビルド成功を確認したら、**焼く前に** `torabo_tsuki_lp_dial_right_central.uf2` のサイズを確認する。**約700KB未満**であること（通常592KB、増分は数KB〜十数KBの見込み）。700KB以上なら焼かずに知らせてね（bootloader 1.3.5では書けず、右が起動しなくなる。書き込み用ドライブからは戻せるけれど、手間だね）。今の正常なUF2も手元に残しておいてね。
6. 右だけに焼く。左はそのまま。settings_resetや再ペアリングは不要で、記録も消えないよ（保存キーと記録の形は旧本体と同じだね）。
7. 記録を読むときは、PCのChrome／Edgeで `https://moonfox036.github.io/zmk-adv-recovery/` を開き、右側を電源オンのままUSB接続して「USBで接続」を押す。ポート選択ではStudio用のCOMポートを選ぶ形だね。ロック解除は要らないよ。DYA Studioとは同時につなげないね。

表示項目の意味はこうだよ。

- 合図を再開した累計: 接続待ちの合図（アドバタイジング）が止まっていて、自動で再開した回数
- 再開後に再接続できた累計: 再開のあとPCにつながり直した回数
- LEDで報告済みの累計: 電源オン時のLED読み出しで知らせ済みの分
- 前回報告以降の増加: 上2つの差。0でなければ、まだLEDで知らせていない復帰がある形だね
- 最後に再開したプロファイル: BT0〜BT4のどれか
- 最後の再開時、未接続だった時間／電源オンからの経過: 秒数

## 戻し方

1. 右confの2行を削除する。
2. `config/west.yml` の参照（remoteとproject）を削除する。
3. 旧本体を戻す。`src/central_adv_recovery.c` と、ルート `CMakeLists.txt` の右セントラル用3行だね（記録getter無しの版でよいよ）。
4. ビルドして、焼く前にUF2サイズ（約700KB未満）を確認し、右だけ焼き直す。記録は消えないね。

モジュール参照を消すだけでも復帰機能は止まるけれど、その場合は旧本体を戻さないと復帰自体が無くなる形だよ。

## ウォッチドッグ追加手順（分けて実施）

ウォッチドッグはcormoranの `zmk-feature-watchdog` をtorabo側で参照する形だよ。**このモジュールとは分けて、1つずつ入れて確認する**形が安全だね。先にこのモジュール（adv recovery＋読み出し）を確認し、次にウォッチドッグを足す順序だよ。

1. `config/west.yml` の `projects:` に足す（`cormoran` remoteは既にあるね）。

```yaml
    - name: zmk-feature-watchdog
      remote: cormoran
      revision: main
```

2. 右confに足す。

```
CONFIG_ZMK_WATCHDOG=y
CONFIG_ZMK_WATCHDOG_STUDIO_RPC=y
CONFIG_ZMK_WATCHDOG_SPLIT_RELAY=n
```

3. 左confに足す。

```
CONFIG_ZMK_WATCHDOG=y
CONFIG_ZMK_WATCHDOG_SPLIT_RELAY=n
```

relay無効は、moNa2で左がフリーズした前例があるためだね。左の記録は左の中に残るけれど、Studioからは読めない形だよ。

4. ビルド成功を確認し、**焼く前に左右どちらのUF2も約700KB未満**を確認してから焼く。左UF2の現在サイズは未確認だから、左も必ず確認してね。
5. DYA Studioの安定性（ウォッチドッグ）タブで右の記録が読めるか確認する。

注意点として、ウォッチドッグはフリーズ検出で自動再起動する挙動変更を含むよ。記録は残るけれど、入れるかどうかは分けて判断してね。今回の「有線と左右は生きていて合図だけ止まる」形は捉えにくいから、adv recovery記録の代わりにはならないね。

## 未確認点（正直に）

- 実ビルドはまだ。モジュール形式はcormoranの `zmk-feature-watchdog`／`zmk-module-settings-rpc` の実ファイルに合わせ、nanopb生成も同じ形にしたけれど、torabo（v0.3）でビルドが通るかは判定が要るよ。
- UF2サイズ増は見込み（数KB〜十数KB）。焼く前のサイズ確認が判定だね。
- 実機で復帰・LED印・RPC応答・Web画面表示が動くかは未確認。復帰本体は実機確認済みの旧本体に記録getterを足した形で、復帰動作は無変更だね。
- LED印は、devicetreeに `status_led` という名前のノードがある前提だよ（toraboにはあるね）。無い場合は印だけ出ず、記録は残る形だよ。
- Bluetooth経由の読み取りは未確認。まずはUSBで使う形だね。Web SerialはPCのChrome／Edge前提で、iPhoneでは読めない見込みだよ。
- ウォッチドッグがv0.3でビルドできるか、UF2増分、安定性タブ表示は未確認だね。

## 根拠（実ファイルで確認したもの）

- モジュール形式: `watchdog-check/zephyr/module.yml`、`CMakeLists.txt`、`Kconfig`、`settings-rpc-check/` の同ファイル
- 登録マクロと応答バッファ: `zmk-v03-dya-check/app/include/zmk/studio/custom.h`
- ハンドラの骨格: `settings-rpc-check/src/studio/settings_rpc_handler.c`、`gesture-rpc-check/src/studio/mouse_gesture_handler.c`
- 記録の実体: 旧 `central_adv_recovery.c` の `struct central_adv_recovery_state`（6項目、保存キー `central_adv_recovery/state`）
- torabo現行の参照と設定: `torabo-v3-check/config/west.yml`、左右conf、ルート `CMakeLists.txt`
- ウォッチドッグ設定: `watchdog-check/Kconfig`、moNa2の実設定（`watchdog-readout-2026-12-27.md`）

## ライセンス

GPL-3.0（`LICENSE`）。復帰本体はtorabo-tsuki LPファームウェア由来だね。
