import { useCallback, useContext, useEffect, useMemo, useState } from "react";
import {
  ZMKCustomSubsystem,
  ZMKAppContext,
} from "@cormoran/zmk-studio-react-hook";
import { Request, Response } from "./proto/zmk/adv_recovery/record";
import type { Record as AdvRecord } from "./proto/zmk/adv_recovery/record";

// ファームウェア側の登録名と一致させること
export const SUBSYSTEM_IDENTIFIER = "moonfox__adv_recovery";

export function RecordView() {
  const zmkApp = useContext(ZMKAppContext);
  const [record, setRecord] = useState<AdvRecord | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [readAt, setReadAt] = useState<string | null>(null);

  const subsystem = useMemo(
    () => zmkApp?.findSubsystem(SUBSYSTEM_IDENTIFIER),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [zmkApp?.state.customSubsystems]
  );

  const fetchRecord = useCallback(async () => {
    if (!zmkApp?.state.connection || !subsystem) return;
    setIsLoading(true);
    setError(null);
    try {
      const service = new ZMKCustomSubsystem(
        zmkApp.state.connection,
        subsystem.index
      );
      const payload = Request.encode(
        Request.create({ getRecord: {} })
      ).finish();
      const responsePayload = await service.callRPC(payload);
      if (!responsePayload) {
        setError("応答が返らなかったよ。");
        return;
      }
      const resp = Response.decode(responsePayload);
      if (resp.error) {
        setError(`エラー: ${resp.error.message}`);
      } else if (resp.getRecord?.record) {
        setRecord(resp.getRecord.record);
        setReadAt(new Date().toLocaleString("ja-JP"));
      } else {
        setError("記録が含まれていない応答だったよ。");
      }
    } catch (err) {
      setError(
        `読み取り失敗: ${err instanceof Error ? err.message : "不明なエラー"}`
      );
    } finally {
      setIsLoading(false);
    }
  }, [zmkApp, subsystem]);

  useEffect(() => {
    if (subsystem && zmkApp?.state.connection) {
      fetchRecord();
    }
  }, [subsystem, zmkApp?.state.connection, fetchRecord]);

  if (!zmkApp) return null;

  if (!subsystem) {
    return (
      <section className="card">
        <div className="warning-message">
          <p>
            記録読み出し（{SUBSYSTEM_IDENTIFIER}）が見つからないよ。
            右側に記録読み出し入りのファームウェアが焼かれているか確認してね。
          </p>
        </div>
      </section>
    );
  }

  const fresh = record ? record.totalRestarts - record.reportedRestarts : 0;

  return (
    <section className="card">
      <h2>復帰記録</h2>
      {record ? (
        <table className="record-table">
          <tbody>
            <tr>
              <th>合図を再開した累計</th>
              <td>{record.totalRestarts} 回</td>
            </tr>
            <tr>
              <th>再開後に再接続できた累計</th>
              <td>{record.totalReconnects} 回</td>
            </tr>
            <tr>
              <th>LEDで報告済みの累計</th>
              <td>{record.reportedRestarts} 回</td>
            </tr>
            <tr>
              <th>前回報告以降の増加</th>
              <td>{fresh} 回</td>
            </tr>
            <tr>
              <th>最後に再開したプロファイル</th>
              <td>BT{record.lastProfile}</td>
            </tr>
            <tr>
              <th>最後の再開時、未接続だった時間</th>
              <td>{record.lastUnconnectedSec} 秒</td>
            </tr>
            <tr>
              <th>最後の再開時、電源オンからの経過</th>
              <td>{record.lastUptimeSec} 秒</td>
            </tr>
          </tbody>
        </table>
      ) : (
        <p>まだ読み取れていないよ。</p>
      )}
      {readAt && <p className="read-at">読み取り時刻: {readAt}</p>}
      <div className="button-group">
        <button
          className="btn btn-primary"
          disabled={isLoading}
          onClick={fetchRecord}
        >
          {isLoading ? "読み取り中…" : "再読み込み"}
        </button>
      </div>
      {error && (
        <div className="error-message">
          <p>{error}</p>
        </div>
      )}
      <p className="note">
        日時と1回ごとの履歴は記録されていないよ。累計と最後の1回分だけだね。
      </p>
    </section>
  );
}
