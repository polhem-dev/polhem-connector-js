# @polhem/connector

[English](README.md)

[![CI](https://github.com/polhem-dev/polhem-connector-js/actions/workflows/ci.yml/badge.svg)](https://github.com/polhem-dev/polhem-connector-js/actions/workflows/ci.yml)

[Polhem](https://github.com/polhem-dev/polhem) JSON-RPC API 的 JavaScript／TypeScript connector，
包含**加密**的 payload 管線。

## 狀態

**可用，尚未到 1.0。** 每一層都已實作，並以 .NET 伺服端驗證過：密碼學管線對照伺服端產生的 payload，
codec 對照伺服端公開的 wire fixtures，整個堆疊則對執行中的 host 做端到端驗證。1.0 之前 API 仍可能變動。

| 層 | 狀態 |
|----|------|
| AES-CBC-HMAC、gzip、位元組工具 | ✅ 已實作，與 .NET 的輸出交叉驗證 |
| RSA 交握 | ✅ 已實作，雙向交叉驗證 |
| JSON body codec（wire value 封套） | ✅ 以框架的 wire fixtures 驗證 |
| JSON-RPC transport（封套、管線、HTTP） | ✅ |
| 具型別的 connector（`login`、`getList`…） | ✅ |
| DataTable／DataSet（解碼、修改、存檔） | ✅ 以框架的 wire fixtures 驗證 |
| API 合約型別，由框架產生 | ✅ 已同步，CI 檢查 |

## 為什麼有這個套件

框架預設的 body codec 是 MessagePack，由逐型別手寫的 formatter 組成。在另一種語言裡照抄一份，
等於替同一份合約建立第二個權威來源，而且沒有任何機制能發現兩者分歧。因此伺服端接受 **JSON body codec**，
瀏覽器端只用平台 API 就能產生——本套件就是那個客戶端。

這裡所有密碼學都是 Web Crypto：AES-256-CBC、HMAC-SHA256、RSA-OAEP（SHA-256），加上平台內建的 gzip stream。
沒有重新實作任何密碼學演算法。

> 如果你的部署可以接受以 HTTPS 作為信任界線，可能根本不需要這個套件——伺服端也接受走 HTTPS 的純 JSON，
> 不需要任何客戶端函式庫。見框架 repo 的
> [ADR-014](https://github.com/polhem-dev/polhem/blob/main/docs/adr/adr-014-jsonrpc-plain-public-default.zh-TW.md)。

## 需求

任何具備 Web Crypto 與 `CompressionStream` 的執行環境：現行瀏覽器，或 Node 18 以上。

## 安裝

**本套件尚未發佈到 npm。** 請從原始碼建置：

```sh
git clone https://github.com/polhem-dev/polhem-connector-js.git
cd polhem-connector-js
npm ci
npm run build
npm pack   # 印出 tarball 名稱 polhem-connector-<version>.tgz
```

再把這個 tarball 安裝到你的專案：

```sh
npm install /path/to/polhem-connector-js/polhem-connector-<version>.tgz
```

目前無法以 Git 網址安裝：建置產物不入版控，也沒有 `prepare` script，裝好的套件會沒有 `dist`。

tarball 內的套件名稱是 `@polhem/connector`，所以下面的 import 會解析到它。

## 使用方式

```ts
import { PolhemClient } from '@polhem/connector';

const client = new PolhemClient({ endpoint: 'https://host/api', apiKey: '…' });

// Signs in to a company, completes the RSA handshake, and installs the session key.
// Every call after this encrypts without being asked.
const { company, programCapabilities } = await client.system.login('DEMO', 'demo', 'secret');

const employees = await client.form('Employee').getList({ selectFields: 'sys_id,sys_name' });

await client.system.logout();
```

### 升級到框架 1.17.0

**破壞性變更。** 這一版套件需要框架 1.17.0 以上，框架 1.17.0 也需要這一版套件：登入的 wire 格式改了，
客戶端與伺服端要一起升級。

| 之前 | 現在 |
|------|------|
| `login(userId, password)`，再呼叫 `enterCompany(companyId)` | `login(companyId, userId, password)` |
| `enterCompany` 的回應 | `login` 的回應，帶有 `company`、`capabilities`、`programCapabilities`、`userRowId` 與 `employeeRowId` |
| 以 `enterCompany(otherCompanyId)` 換公司 | 先 `logout()`，再 `login(otherCompanyId, userId, password)` |
| `leaveCompany()` | `logout()` |

`programCapabilities` 將每個 ProgId 對應到使用者在該表單上可用的動作，請依它決定要顯示哪些命令；沒有列出的表單
就是不允許任何動作。`capabilities` 則是以權限模型為鍵的對應內容。值是把所有動作寫在一起的一個字串，例如
`'Read, Update'`，但它的型別只列出單一名稱，所以請這樣判斷：

```ts
const canUpdate = programCapabilities?.['Employee']?.split(', ').includes('Update') ?? false;
```

session 從頭到尾只屬於一間公司，所以登入畫面要同時詢問公司、使用者帳號與密碼。
登入另一間公司之前請先登出：只呼叫 `login` 會換掉這個客戶端的 session，但前一個 session 在伺服端到期之前仍然有效。
session 已經過期時，`logout` 一樣會成功。

公司不存在或已停用時，錯誤與密碼錯誤相同，這是刻意的：呼叫端無法藉此得知有哪些公司。除了大小寫以外，伺服端只接受與儲存內容相同的
公司代碼與使用者帳號，所以呼叫 `login` 之前，請先移除使用者輸入前後的空白。

框架 1.17.0 也會拒絕帶有明細列、卻沒有其主檔列的存檔。請送出 `getData` 回傳的整個資料集，未變更的主檔也要包含在內，
並在 `addRow` 傳入 `master`。

框架的維運帳號不屬於任何公司；本套件沒有提供相關的呼叫。

### 框架 1.18.0

框架 1.18.0 的 wire 只有新增，所以這一版套件可以搭配 1.17.0 與 1.18.0 的伺服端。連到 1.18.0 的伺服端時，`login` 回應的
`company` 還會帶有 `isInGroup` 與 `isHeadCompany`，表示這間公司是否屬於公司集團，以及是否為集團的總公司。
管理公司、租戶與集團帳號存取權的訊息只有合約型別，本套件沒有提供相關的呼叫。

### 過濾條件與查詢

filter 是由 `FilterGroup` 與 `FilterCondition` 節點組成的樹，以 `kind` 區分。condition 裡的值在伺服端是
`object` 型別，所以沒標記的 decimal 在伺服端是字串；`wire` 輔助函式用來標記 JavaScript 分辨不出來的型別：

```ts
import { wire } from '@polhem/connector';

await client.form('Employee').getList({
  filter: {
    kind: 'Group',
    operator: 'And',
    nodes: [{ kind: 'Condition', fieldName: 'amount', operator: 'GreaterThan', value: wire.decimal('100') }],
  },
});
```

加上標記的值以 JSON body codec 的區分式封套傳送，因此必須是 Encoded 或 Encrypted 的呼叫——`login` 之後的每個呼叫
都是。Plain 呼叫會拒絕它們：伺服端只依 JSON 種類綁定 Plain 的值，所以 Guid 或日期在那裡仍是字串，數字會成為整數或
decimal，沒有辦法另外指定。

從框架 1.13.0 起，不論呼叫採用哪種格式，表單清單的過濾條件都會依所比對欄位的型別讀取字串值，因此日期（`yyyy-MM-dd`）、
時刻（`HH:mm`）、Guid 或加了引號的數字不加標記也能過濾有型別的欄位。欄位型別讀不懂的文字會以 `-32602` 拒絕，
數字、日期、Guid 或 Boolean 欄位收到空字串也一樣，訊息會指出欄位：不要送空字串，請省略該條件，或送 `null` 並設定
`ignoreIfNull`。`Date` 欄位請送文字或 `wire.dateOnly(...)`，不要傳 JavaScript 的 `Date`：它會以 `toISOString()` 送出，
換算成 UTC 後可能變成前一天。`DateTime` 欄位把不帶時差的文字當成 UTC，所以在那裡 `2026-11-13` 指的是 UTC 的午夜。

所有訊息型別都以 `Contracts` 匯出（`Contracts.GetListRequest`…），由框架產生。選填成員在 wire 上可能不出現，
不出現即代表 .NET 的預設值（`0`、`false`、列舉的第一個成員、空 Guid）。

自框架 1.16.0 起，表單也能保存查詢：`getUserQueries`、`saveUserQuery`、`deleteUserQuery` 與
`setDefaultUserQuery`。每個都需要該表單的 Read 權限，且只有查詢的建立者可以覆寫、改名或刪除它。伺服器照原樣儲存
`criteria` 文字；框架自己的清單查詢窗格以它們自己的格式讀寫，所以用其他格式儲存的查詢會被保留，但這些窗格無法套用。
`login` 會回傳 `userRowId` 與 `employeeRowId`，供查詢條件中的「我」使用；使用者沒有對應的員工時，不會有
`employeeRowId`。

### 資料表與資料集

`getList` 與 `getLookup` 回傳 `table`；`getData`、`getNewData` 與 `save` 回傳 `dataSet`。兩者抵達時都已解碼：
形狀與伺服端相同（`columns`、`primaryKeys`、`rows`，以及每列的 `state`、`current`、`original`），每一格都已是
其欄位型別對應的值：

| 欄位型別 | 儲存格 |
|----------|--------|
| `Decimal`、`Currency` | `string`，逐字保留。轉成 JS number 會失去精度 |
| `Long` | `bigint` |
| `Short`、`Integer`、`AutoIncrement` | `number` |
| `Boolean` | `boolean` |
| `DateTime` | `Date`，以 UTC 解析 |
| `Date` | `'YYYY-MM-DD'`。日曆日不是時間點，轉成 `Date` 會在某些時區偏移一天 |
| `Time` | `string`，`HH:mm`。從框架 1.13.0 起，存檔會以這個格式儲存，不是時刻的值以 `-32602` 拒絕 |
| `Guid`、`String`、`Text` | `string` |
| `Binary` | `Uint8Array` |

儲存格的 `null` 就是伺服端的 `DBNull`；設定儲存格的函式也接受以 `DB_NULL` 表示它。每列都帶齊所有欄位，
所以儲存格不會是 `undefined`。

資料是唯讀的一般物件。以 `setCell`、`addRow`、`deleteRow` 修改，它們回傳新的資料表，並依 `save` 的需要維護每列的
`state` 與 `original`：

```ts
import { addRow, deleteRow, hasChanges, setCell } from '@polhem/connector';

const orders = client.form('Order');
const { dataSet } = await orders.getData({ rowId });
let [master, detail] = dataSet!.tables;

master = setCell(master!, master!.rows[0]!, 'amount', '100.50'); // Unchanged → Modified
detail = addRow(detail!, { item_no: 'A-01', qty: 2 },           // Added, linked to the master
  { master: master.rows[0]!, timeZone: client.timeZone });
detail = deleteRow(detail, detail.rows[0]!);                    // Deleted

const changed = { ...dataSet!, tables: [master, detail] };
if (hasChanges(changed)) await orders.save({ dataSet: changed });
```

| 列狀態 | `setCell` | `deleteRow` |
|--------|-----------|-------------|
| `Unchanged` | 變成 `Modified`；`original` 保留讀進來時的值 | 變成 `Deleted`，只保留 `original` |
| `Modified` | 維持 `Modified`；`original` 不變 | 變成 `Deleted`，保留讀進來時的值，而不是改過的值 |
| `Added` | 維持 `Added` | 直接移除：伺服端從沒見過這一列 |
| `Deleted` | 擲錯 | 擲錯 |

`addRow` 依框架的方式為新列填值。`sys_rowid` 給一個新的 Guid：伺服端以 unique 索引依 `sys_rowid` 識別每一列，這是必要的。
有指定 `master` 時，`sys_master_rowid` 設成該列的 `sys_rowid`；明細列的主檔不在同一次存檔裡，伺服端會拒收。
`values` 沒有指定的欄位取資料表的預設值；資料表沒有預設值時（`getData` 讀回的資料表就沒有），取該型別的空值：
`''`、`0`、`'0'`、`0n`、`false` 或空 Guid，`Date` 取 `timeZone` 的今天（未指定時為 UTC），`DateTime` 取現在。
`AutoIncrement` 欄維持 `null`，由資料庫編號。

以列物件本身指定哪一列，不用 index。每次修改都會產生新的列物件，所以要從上一次修改回傳的資料表取列：
修改之前的列已不在表裡，傳進去會擲錯，而不是改到別列。在 React 裡，同一個事件對同一張表更新兩次時要注意：
第二次 `setT(prev => setCell(prev, row, …))` 拿到的 `prev` 裡已經沒有 `row`。欄位不存在、值不符欄位型別
（`Decimal` 要字串、`Long` 要 bigint），以及修改伺服端已有的列的 `sys_rowid`（伺服端會拒絕）時，這些函式也會擲錯。

`DateTime` 要以登入使用者的時區顯示（`login` 會記下），不是裝置的時區。`toLocaleString()` 與 `getHours()`
用的是裝置時區：帳號設成東京、人在台北用筆電，看到的會是台北時間：

```ts
client.formatDateTime(hiredAt);                         // 使用者的時區與文化特性
client.formatDateTime(hiredAt, { dateStyle: 'short' }); // Intl 選項，時區固定
client.timeZone;                                        // 'Asia/Tokyo'，給需要時區的元件
```

`DateTime` 儲存格請當成唯讀：伺服端存檔時自己設定這些值，不採用用戶端送來的值。

#### UI 專案裡的 `DataTable` 名稱

PrimeReact（`import { DataTable } from 'primereact/datatable'`）與 PrimeVue
（`import DataTable from 'primevue/datatable'`）的表格元件都叫 `DataTable`。在用到它們的檔案裡，
以別的名稱匯入本套件的型別：

```ts
import type { DataTable as PolhemDataTable } from '@polhem/connector';
```

wire 形狀留在 `Contracts`（`Contracts.DataTable`、`Contracts.DataSet`），connector 的方法不接收也不回傳它們。
自行處理 wire 形狀的程式碼可用 `decodeDataTable`、`encodeDataTable`、`decodeDataSet`、`encodeDataSet`；
`object` 型別成員裡的 DataTable，`decodeWireValue` 會解成同樣的解碼後形式。

#### 從 .NET 的 `System.Data` 過來

名稱與 .NET 用戶端一致，API 不一致：這裡的資料表是資料，修改透過函式。

| `System.Data` | `@polhem/connector` |
|---------------|---------------------|
| `table.Rows[0]["amount"] = 100.5m;` | `t = setCell(t, t.rows[0]!, 'amount', '100.5');` |
| `table.Rows.Add(row)` | `t = addRow(t, { … })` |
| `row.Delete()` | `t = deleteRow(t, row)` |
| `row.RowState` | `row.state` |
| `row["amount", DataRowVersion.Original]` | `row.original?.['amount']` |
| `dataSet.HasChanges()` | `hasChanges(dataSet)` |
| `DBNull.Value` | `null` |
| `AcceptChanges()` | 沒有對應；存檔後以 `getData` 重新讀取 |

### Session 與錯誤

`login` 之前，客戶端不送 `Authorization` header，伺服端將其視為匿名呼叫；是否足夠由該方法自身的存取宣告決定。
`login` 之後每個呼叫都帶 `Bearer <access token>`，`logout` 會清除 token 與 session 金鑰。

伺服端的錯誤以帶有 JSON-RPC `code` 的 `JsonRpcError` 擲出（各值見 `JsonRpcErrorCode`）。當需要登入的呼叫在伺服端
找不到可用的 session（客戶端從未登入，或 token 已過期或被撤銷）時，錯誤是 `AuthenticationRequiredError`
（code `-32001`）。重試沒有用，請重新登入：

```ts
import { AuthenticationRequiredError } from '@polhem/connector';

try {
  await client.form('Employee').getList();
} catch (error) {
  if (error instanceof AuthenticationRequiredError) {
    await client.system.login(companyId, userId, password); // replaces the token and the session key
  } else {
    throw error;
  }
}
```

`client.system.changePassword(currentPassword, newPassword)` 變更登入者本人的密碼。發出呼叫的 session 繼續有效，
伺服端會結束該帳號的其他 session。目前的密碼錯誤，或伺服端不接受新密碼時，會得到 code 為 `UserMessage` 的
`JsonRpcError`，其訊息可直接顯示給使用者。

在伺服端 HTTP 閘門被拒絕（API key 缺少或無效、`Authorization` header 格式錯誤）也是 `JsonRpcError`，
其 `httpStatus` 為回應的 HTTP 狀態碼。它不是 `AuthenticationRequiredError`：重新登入也會以同樣方式被拒絕。

### 加密 payload 綁定所屬的呼叫

加密 payload 的 HMAC 也涵蓋它的傳送方向與該呼叫的 JSON-RPC method
（polhem-jsonrpc 的 [ADR-003](https://github.com/polhem-dev/polhem-jsonrpc/blob/main/maintainers/adr/adr-003-bind-method-into-payload-hmac.md)），
因此截取到的 payload 無法改送給其他 method 重放，結果也無法被當成呼叫的參數送回。這需要伺服端使用 Polhem.JsonRpc 1.1.0
以上，也就是 Polhem 1.3.0 以上；舊版伺服端讀不了本客戶端的加密呼叫，本客戶端也讀不了舊版伺服端的加密結果。不提供退回未綁定格式的機制，
因為同時接受兩種格式的客戶端可能被降級。

`PolhemClient` 與 `JsonRpcTransport` 會自行為每個呼叫加上綁定。使用較底層 export 的程式碼必須明確傳入綁定，
沒有綁定的加密 payload 會被拒絕：

```ts
import { PayloadDirection, PayloadFormat, buildPayload, restorePayload } from '@polhem/connector';

const params = await buildPayload(request, PayloadFormat.Encrypted, typeName, sessionKey, {
  direction: PayloadDirection.Request,
  method: 'Employee.GetList',
});
// A result is bound to the method of the request it answers.
const result = await restorePayload(response.result, PayloadFormat.Encrypted, sessionKey, {
  direction: PayloadDirection.Response,
  method: 'Employee.GetList',
});
```

`encrypt` 與 `decrypt` 的第三個參數 `associatedData` 即為綁定：方向位元組（請求為 `1`、結果為 `2`），
後接 method 的 UTF-8。

結果也必須與請求送出時的格式相同（同一份 ADR 的決策 6）。加密呼叫會在解碼任何內容之前，拒絕 plain 或 encoded 的結果，
因為傳輸路徑上的任何人都可能寫出這種結果；因此 `restorePayload` 的第二個參數是它預期的格式。null 結果同樣以請求的格式
回傳：不標示 type、本文為空；加密的 null 結果要先通過 HMAC 驗證，才會讀成 `null`。

以 gzip 標頭開頭的本文解壓縮時有上限 `MAX_DECOMPRESSED_LENGTH`（與 Polhem.JsonRpc.Payload 的 `GzipPayloadCompressor` 預設值相同），
輸出一超過就拒絕。其他本文視為未壓縮，照原樣讀取，與框架的讀法相同；本套件寫出的內容仍一律壓縮。

### 尚未支援：防重放 frame

部署可以要求每個 Encoded 與 Encrypted payload 內都帶防重放 frame（Polhem.JsonRpc.Payload 的 `PayloadOptions.RequireFrame`，
框架以 `AddPolhemPayload` 設定，預設關閉）。本客戶端目前既不寫入也不讀取這個 frame，因此在這類部署上，它的 Encoded 與
Encrypted 呼叫（包括 `login`）會以 `-32005`（`JsonRpcErrorCode.ReplayRejected`）被拒絕，直到支援 frame 為止。
已登入的工作階段以 Plain 呼叫宣告為 `ApiReplayProtection.UniqueSequence` 的方法時，也會被拒絕（`-32602`）。
與本客戶端連線的部署請保持這個開關關閉。

## 範例

[`examples/`](examples/README.zh-TW.md) 有一支 Node 程式與一個瀏覽器頁面，登入框架的 QuickStart.Server、列出表單，
並新增、修改、刪除一筆含主檔與明細的資料。框架 1.17.0 的伺服端都沒有它們使用的表單，所以目前只能閱讀，無法執行。

## 開發

```sh
npm install
npm test          # vitest，離線
npm run typecheck # tsc --noEmit
npm run build     # tsup（JS）+ tsc（宣告檔）
npm run test:wire # 下載框架的 wire fixtures，再以它們驗證 codec
npm run contracts:check  # 同步進來的 API 合約仍與框架一致
```

變更如何進入 `main`、框架合約變動時該怎麼做，見 [CONTRIBUTING.zh-TW.md](CONTRIBUTING.zh-TW.md)。

`npm test` 完全不連網：wire 相容性以 .NET 實作產生的固定向量檢查。`npm run test:wire` 是範圍更廣的檢查——
它下載框架公開的 wire fixtures，所有 value 樣本以及頂層的 `datatable`、`dataset` 樣本逐一做 round-trip，並比對重新編碼後的 JSON 文字與原文。這些 fixtures **不入本 repo 的版控**；
複製一份就成了 wire 格式的第二個權威來源，而且會漂移。

### 對真實後端測試

本 repo 不含伺服端。要端到端驗證 connector，請啟動 [polhem](https://github.com/polhem-dev/polhem)
repo 的 Northwind host：

```sh
# 終端機 1 — 在 polhem 的 checkout 裡
dotnet run --project apps/Polhem.Northwind/Polhem.Northwind.Server

# 終端機 2 — 在這裡
npm run smoke
```

`npm run smoke` 先呼叫 `System.Ping`：以 Plain payload、經 JSON codec 編碼、以及透過具型別的
`client.system.ping()`。接著確認登入前的需驗證呼叫會以 `AuthenticationRequiredError` 失敗，
以及不存在的公司會和帳密錯誤一樣被拒絕，以 Northwind 的 `demo` / `demo` 使用者登入公司 `northwind`（RSA 交握），
透過**加密**呼叫讀取表單 schema 與清單，確認讀取不存在的 progId
會收到指名該 progId 的 `UserMessage` 錯誤，登出，並確認舊 token 會被拒絕。
指向其他 host 的環境變數列在 `scripts/smoke.mjs` 開頭。

注意單元測試**不**需要伺服端：wire 相容性以 .NET 實作產生的固定向量驗證，所以 `npm test` 可離線執行。

## 授權

MIT
