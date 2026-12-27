import "./App.css";
import { connect as serial_connect } from "@zmkfirmware/zmk-studio-ts-client/transport/serial";
import { ZMKConnection } from "@cormoran/zmk-studio-react-hook";
import { RecordView } from "./RecordView";

function App() {
  return (
    <div className="app">
      <header className="app-header">
        <h1>復帰記録</h1>
        <p>
          接続待ちの合図（アドバタイジング）自動復帰の記録を読み取る画面だよ。
          PCのChrome／Edgeで、右側を電源オンのままUSB接続して使うね。
        </p>
      </header>

      <ZMKConnection
        renderDisconnected={({ connect, isLoading, error }) => (
          <section className="card">
            <h2>接続</h2>
            {isLoading && <p>接続中…</p>}
            {error && (
              <div className="error-message">
                <p>{error}</p>
              </div>
            )}
            {!isLoading && (
              <button
                className="btn btn-primary"
                onClick={() => connect(serial_connect)}
              >
                USBで接続
              </button>
            )}
          </section>
        )}
        renderConnected={({ disconnect, deviceName }) => (
          <>
            <section className="card">
              <h2>接続</h2>
              <p>接続中: {deviceName}</p>
              <button className="btn btn-secondary" onClick={disconnect}>
                切断
              </button>
            </section>
            <RecordView />
          </>
        )}
      />
    </div>
  );
}

export default App;
