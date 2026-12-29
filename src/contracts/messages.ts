// Synced from polhem-dev/polhem/wire-contracts/messages.d.ts — do not edit by hand.
// Update with `npm run contracts:update`; CI fails if this file drifts from the source.

// Generated from the Polhem message types — do not edit by hand.
//
// These describe the JSON shape on the wire, not the CLR declarations: a Guid and a
// DateTime are both strings here, enums are string literal unions (the server writes
// them with JsonStringEnumConverter), and an object-typed member is the discriminated
// envelope this package calls a wire value.
//
// An optional member may be absent, and absent means the CLR default: the JSON wires
// leave out null and default values (0, false, the first member of an enum, an empty
// Guid, 0001-01-01T00:00:00). A value-typed member is required only where the server
// always writes it, because its initial value in .NET is not the CLR default.

/**
 * An object-typed member as it appears on the wire: `[code, value]`, or null when the
 * member is absent.
 *
 * Named for the envelope rather than the value on purpose — a client decodes this into
 * whatever the code says, and that decoded value is a different type with a different
 * name. Calling both `WireValue` would collide in any package that re-exports the two.
 */
export type WireValueEnvelope = [number, unknown] | null;

/** A column's shape inside a serialized DataTable. */
export interface DataColumnShape {
  name: string;
  type: string;
  allowNull: boolean;
  readOnly: boolean;
  maxLength: number;
  caption: string;
  defaultValue: unknown;
}

/**
 * A row, carrying its state and the versions that state implies.
 *
 * A cell carries no discriminator: its type comes from the matching `DataColumnShape.type`
 * in the same document. Two of those types do not arrive as JSON numbers —
 * **`Decimal` and `Int64` (and `UInt64`) are JSON strings**, for the same reason the
 * object envelope quotes them: a JSON number is a double to every JavaScript reader,
 * which holds neither a decimal's precision nor an integer past 2^53, and `JSON.parse`
 * has already lost it before your code runs. Read those cells by the column's `type`,
 * not by `typeof`.
 */
export interface DataRowShape {
  state: 'Unchanged' | 'Added' | 'Modified' | 'Deleted';
  current?: Record<string, unknown>;
  original?: Record<string, unknown>;
}

export interface DataTable {
  tableName: string;
  columns: DataColumnShape[];
  primaryKeys: string[];
  rows: DataRowShape[];
}

export interface DataRelationShape {
  name: string;
  parentTable: string;
  childTable: string;
  parentColumns: string[];
  childColumns: string[];
}

export interface DataSet {
  dataSetName: string;
  tables: DataTable[];
  relations: DataRelationShape[];
}

export type AnomalyKind = 'None' | 'Error' | 'Timeout' | 'Slow' | 'LargeAffected' | 'LargeResult' | 'Unauthorized' | 'Replay';

export type ApiKeyStatus = 'NotChecked' | 'NotConfigured' | 'NotProvided' | 'Invalid' | 'Valid';

export type ApiKeyType = 'None' | 'Internal' | 'ThirdParty';

export type ChangeKind = 'None' | 'Insert' | 'Update' | 'Delete';

export type ComparisonOperator = 'Equal' | 'NotEqual' | 'GreaterThan' | 'GreaterThanOrEqual' | 'LessThan' | 'LessThanOrEqual' | 'Like' | 'In' | 'Between' | 'StartsWith' | 'EndsWith' | 'Contains';

export type DefineType = 'SystemSettings' | 'DatabaseSettings' | 'DbCategorySettings' | 'ProgramSettings' | 'TableSchema' | 'FormSchema' | 'FormLayout' | 'Language' | 'PermissionModels' | 'CurrencySettings' | 'UnitSettings' | 'MenuSettings' | 'PluginSettings';

export type LogicalOperator = 'And' | 'Or';

export type LoginEvent = 'LoginSucceeded' | 'LoginFailed' | 'LockedOut' | 'Logout' | 'ServiceSessionCreated';

export type NumberKind = 'None' | 'Quantity' | 'Weight' | 'Amount' | 'Percent' | 'UnitPrice' | 'Cost' | 'ExchangeRate';

export type PermissionActions = 'None' | 'Create' | 'Read' | 'Update' | 'Delete' | 'Print' | 'Export';

export type SortDirection = 'Asc' | 'Desc';

export interface AccountCompanyAccess {
  companyId?: string;
  companyName?: string;
  enabled?: boolean;
  granted?: boolean;
  isHeadCompany?: boolean;
}

export interface AddCompanyRequest {
  administratorId?: string;
  administratorName?: string;
  administratorPassword?: string;
  companyDatabaseId?: string;
  companyId?: string;
  companyName?: string;
  parameters?: Parameter[];
  tenantId?: string;
}

export interface AddCompanyResponse {
  companyId?: string;
  parameters?: Parameter[];
}

export interface AddOperatorRequest {
  operatorId?: string;
  operatorName?: string;
  parameters?: Parameter[];
  password?: string;
}

export interface AddOperatorResponse {
  parameters?: Parameter[];
}

export interface AddTenantRequest {
  parameters?: Parameter[];
  tenantId?: string;
  tenantName?: string;
}

export interface AddTenantResponse {
  parameters?: Parameter[];
  tenantId?: string;
}

export interface AllowedCurrencyItem {
  code?: string;
}

export interface ApiKeySummary {
  contact?: string;
  enabled?: boolean;
  expiredAt?: string;
  issuedAt?: string;
  keyType: ApiKeyType;
  sysId?: string;
  sysName?: string;
}

export interface AuditLogAggregateResponse {
  parameters?: Parameter[];
  table?: DataTable;
}

export interface AuditLogListResponse {
  paging?: PagingInfo;
  parameters?: Parameter[];
  table?: DataTable;
}

export interface CashRoundingItem {
  currencyCode?: string;
  unit?: number;
}

export interface ChangeOperatorPasswordRequest {
  currentPassword?: string;
  newPassword?: string;
  parameters?: Parameter[];
}

export interface ChangeOperatorPasswordResponse {
  parameters?: Parameter[];
}

export interface ChangePasswordRequest {
  currentPassword?: string;
  newPassword?: string;
  parameters?: Parameter[];
}

export interface ChangePasswordResponse {
  parameters?: Parameter[];
}

export interface CompanyInfo {
  allowedCurrencies?: AllowedCurrencyItem[];
  cashRounding?: CashRoundingItem[];
  companyDatabaseId?: string;
  companyId?: string;
  companyName?: string;
  customizeId?: string;
  defaultCurrency?: string;
  isHeadCompany?: boolean;
  isInGroup?: boolean;
  numberFormats?: NumberFormatItem[];
}

export interface CompanyListItem {
  companyId?: string;
  companyName?: string;
}

export interface CompanySummary {
  companyDatabaseId?: string;
  companyId?: string;
  companyName?: string;
  enabled?: boolean;
  isHeadCompany?: boolean;
  tenantId?: string;
}

export interface CreateApiKeyRequest {
  contact?: string;
  expiredAt?: string;
  keyType: ApiKeyType;
  parameters?: Parameter[];
  sysId?: string;
  sysName?: string;
}

export interface CreateApiKeyResponse {
  apiKey?: string;
  parameters?: Parameter[];
  sysId?: string;
}

export interface CreateSessionRequest {
  companyId?: string;
  expiresIn: number;
  parameters?: Parameter[];
  userId?: string;
}

export interface CreateSessionResponse {
  accessToken?: string;
  expiredAt?: string;
  parameters?: Parameter[];
}

export interface DeleteRequest {
  parameters?: Parameter[];
  rowId?: string;
}

export interface DeleteResponse {
  parameters?: Parameter[];
  rowsAffected?: number;
}

export interface DeleteUserQueryRequest {
  parameters?: Parameter[];
  rowId?: string;
}

export interface DeleteUserQueryResponse {
  parameters?: Parameter[];
  rowsAffected?: number;
}

export interface DepartmentNode {
  children?: DepartmentNode[];
  deptId?: string;
  deptName?: string;
  managerRowId?: string;
  rowId?: string;
}

export interface DepartmentTree {
  companyId?: string;
  roots?: DepartmentNode[];
}

export interface DisableOperatorRequest {
  operatorId?: string;
  parameters?: Parameter[];
}

export interface DisableOperatorResponse {
  parameters?: Parameter[];
}

export interface ExecFuncRequest {
  funcId?: string;
  parameters?: Parameter[];
}

export interface ExecFuncResponse {
  parameters?: Parameter[];
}

export interface FieldValueChangeRequest {
  fieldName?: string;
  parameters?: Parameter[];
  row?: DataTable;
  tableName?: string;
  value?: string;
}

export interface FieldValueChangeResponse {
  errors?: Record<string, string>;
  parameters?: Parameter[];
  values?: DataTable;
  warnings?: Record<string, string>;
}

export interface FilterCondition {
  fieldName?: string;
  ignoreIfNull?: boolean;
  kind?: 'Condition';
  operator?: ComparisonOperator;
  secondValue?: WireValueEnvelope;
  value?: WireValueEnvelope;
}

export interface FilterGroup {
  kind: 'Group';
  nodes?: FilterNode[];
  operator?: LogicalOperator;
}

export type FilterNode = FilterCondition | FilterGroup;

export interface GetAccessLogRequest {
  fromUtc?: string;
  paging?: PagingOptions;
  parameters?: Parameter[];
  progId?: string;
  rowKey?: string;
  toUtc?: string;
  userId?: string;
}

export interface GetApiAnomalyLogRequest {
  fromUtc?: string;
  kind?: AnomalyKind;
  method?: string;
  paging?: PagingOptions;
  parameters?: Parameter[];
  toUtc?: string;
  userId?: string;
}

export interface GetApiAnomalySummaryRequest {
  fromUtc?: string;
  parameters?: Parameter[];
  toUtc?: string;
}

export interface GetAuditCompaniesRequest {
  parameters?: Parameter[];
}

export interface GetAuditCompaniesResponse {
  companies?: CompanyListItem[];
  parameters?: Parameter[];
}

export interface GetChangeDetailRequest {
  parameters?: Parameter[];
  sysRowId?: string;
}

export interface GetChangeDetailResponse {
  changeKind?: ChangeKind;
  dataSet?: DataSet;
  fields?: RecordFieldChange[];
  isSensitive?: boolean;
  logTime?: string;
  parameters?: Parameter[];
  progId?: string;
  rowKey?: string;
  source?: string;
  sysRowId?: string;
  userId?: string;
  userName?: string;
}

export interface GetChangeLogRequest {
  changeKind?: ChangeKind;
  fromUtc?: string;
  paging?: PagingOptions;
  parameters?: Parameter[];
  progId?: string;
  rowKey?: string;
  toUtc?: string;
  userId?: string;
}

export interface GetCommonConfigurationRequest {
  parameters?: Parameter[];
}

export interface GetCommonConfigurationResponse {
  commonConfiguration?: string;
  parameters?: Parameter[];
}

export interface GetCompanyAccessRequest {
  parameters?: Parameter[];
  rowId?: string;
}

export interface GetCompanyAccessResponse {
  companies?: AccountCompanyAccess[];
  parameters?: Parameter[];
}

export interface GetCrossCompanyApiAnomalyLogRequest {
  companyId?: string;
  fromUtc?: string;
  kind?: AnomalyKind;
  paging?: PagingOptions;
  parameters?: Parameter[];
  toUtc?: string;
  userId?: string;
}

export interface GetCrossCompanyLoginLogRequest {
  companyId?: string;
  event?: LoginEvent;
  fromUtc?: string;
  paging?: PagingOptions;
  parameters?: Parameter[];
  toUtc?: string;
  userId?: string;
}

export interface GetCustomizePluginSettingsRequest {
  customizeId?: string;
  parameters?: Parameter[];
}

export interface GetCustomizePluginSettingsResponse {
  parameters?: Parameter[];
  xml?: string;
}

export interface GetDataRequest {
  parameters?: Parameter[];
  rowId?: string;
}

export interface GetDataResponse {
  dataSet?: DataSet;
  parameters?: Parameter[];
}

export interface GetDbAnomalyLogRequest {
  databaseId?: string;
  fromUtc?: string;
  kind?: AnomalyKind;
  paging?: PagingOptions;
  parameters?: Parameter[];
  toUtc?: string;
}

export interface GetDbAnomalySummaryRequest {
  fromUtc?: string;
  parameters?: Parameter[];
  toUtc?: string;
}

export interface GetDefineRequest {
  defineType?: DefineType;
  keys?: string[];
  parameters?: Parameter[];
}

export interface GetDefineResponse {
  parameters?: Parameter[];
  xml?: string;
}

export interface GetDepartmentTreeRequest {
  parameters?: Parameter[];
}

export interface GetDepartmentTreeResponse {
  parameters?: Parameter[];
  tree?: DepartmentTree;
}

export interface GetFormLayoutRequest {
  layoutId?: string;
  parameters?: Parameter[];
  progId?: string;
}

export interface GetFormLayoutResponse {
  parameters?: Parameter[];
  xml?: string;
}

export interface GetFormSchemaRequest {
  parameters?: Parameter[];
  progId?: string;
}

export interface GetFormSchemaResponse {
  parameters?: Parameter[];
  xml?: string;
}

export interface GetGroupAccountsRequest {
  parameters?: Parameter[];
}

export interface GetGroupAccountsResponse {
  accounts?: GroupAccountSummary[];
  parameters?: Parameter[];
}

export interface GetLanguageRequest {
  lang?: string;
  namespace?: string;
  parameters?: Parameter[];
}

export interface GetLanguageResponse {
  parameters?: Parameter[];
  xml?: string;
}

export interface GetListRequest {
  filter?: FilterNode;
  paging?: PagingOptions;
  parameters?: Parameter[];
  selectFields?: string;
  sortFields?: SortField[];
}

export interface GetListResponse {
  paging?: PagingInfo;
  parameters?: Parameter[];
  table?: DataTable;
}

export interface GetLoginLogRequest {
  event?: LoginEvent;
  fromUtc?: string;
  paging?: PagingOptions;
  parameters?: Parameter[];
  toUtc?: string;
  userId?: string;
}

export interface GetLookupRequest {
  paging?: PagingOptions;
  parameters?: Parameter[];
  searchText?: string;
}

export interface GetLookupResponse {
  paging?: PagingInfo;
  parameters?: Parameter[];
  table?: DataTable;
}

export interface GetNewDataRequest {
  parameters?: Parameter[];
}

export interface GetNewDataResponse {
  dataSet?: DataSet;
  parameters?: Parameter[];
}

export interface GetTopApiMethodsRequest {
  fromUtc?: string;
  parameters?: Parameter[];
  toUtc?: string;
  topN: number;
}

export interface GetUserQueriesRequest {
  parameters?: Parameter[];
}

export interface GetUserQueriesResponse {
  defaultRowId?: string;
  parameters?: Parameter[];
  table?: DataTable;
}

export interface GroupAccountSummary {
  accountEnabled?: boolean;
  enabled?: boolean;
  roleNames?: string[];
  rowId?: string;
  userId?: string;
  userName?: string;
}

export interface ListApiKeysRequest {
  parameters?: Parameter[];
}

export interface ListApiKeysResponse {
  apiKeys?: ApiKeySummary[];
  parameters?: Parameter[];
}

export interface ListCompaniesRequest {
  parameters?: Parameter[];
}

export interface ListCompaniesResponse {
  availableDatabaseIds?: string[];
  companies?: CompanySummary[];
  isMultiTenant?: boolean;
  parameters?: Parameter[];
}

export interface ListTenantsRequest {
  parameters?: Parameter[];
}

export interface ListTenantsResponse {
  isMultiTenant?: boolean;
  parameters?: Parameter[];
  tenants?: TenantSummary[];
}

export interface LoginRequest {
  clientPublicKey?: string;
  companyId?: string;
  parameters?: Parameter[];
  password?: string;
  userId?: string;
}

export interface LoginResponse {
  accessToken?: string;
  apiEncryptionKey?: string;
  capabilities?: Record<string, PermissionActions>;
  company?: CompanyInfo;
  culture?: string;
  employeeRowId?: string;
  expiredAt?: string;
  parameters?: Parameter[];
  programCapabilities?: Record<string, PermissionActions>;
  timeZone?: string;
  userId?: string;
  userName?: string;
  userRowId?: string;
}

export interface LogoutRequest {
  parameters?: Parameter[];
}

export interface LogoutResponse {
  parameters?: Parameter[];
}

export interface NumberFormatItem {
  decimals?: number;
  kind?: NumberKind;
}

export interface OperatorLoginRequest {
  clientPublicKey?: string;
  operatorId?: string;
  parameters?: Parameter[];
  password?: string;
}

export interface OperatorLoginResponse {
  accessToken?: string;
  apiEncryptionKey?: string;
  culture?: string;
  expiredAt?: string;
  operatorId?: string;
  operatorName?: string;
  parameters?: Parameter[];
  timeZone?: string;
}

export interface PagingInfo {
  hasMore?: boolean;
  page?: number;
  pageSize?: number;
  totalCount?: number;
}

export interface PagingOptions {
  includeTotalCount?: boolean;
  page: number;
  pageSize: number;
}

export interface Parameter {
  name?: string;
  value?: WireValueEnvelope;
}

export interface PingRequest {
  clientName?: string;
  parameters?: Parameter[];
  traceId?: string;
}

export interface PingResponse {
  apiKeyStatus?: ApiKeyStatus;
  parameters?: Parameter[];
  serverTime: string;
  status?: string;
  traceId?: string;
  version?: string;
}

export interface RecordFieldChange {
  fieldName?: string;
  newValue?: string;
  oldValue?: string;
  rowKey?: string;
  rowState?: ChangeKind;
  tableName?: string;
}

export interface RenameCompanyRequest {
  companyId?: string;
  companyName?: string;
  parameters?: Parameter[];
}

export interface RenameCompanyResponse {
  parameters?: Parameter[];
}

export interface RenameTenantRequest {
  parameters?: Parameter[];
  tenantId?: string;
  tenantName?: string;
}

export interface RenameTenantResponse {
  parameters?: Parameter[];
}

export interface ResetOperatorPasswordRequest {
  operatorId?: string;
  parameters?: Parameter[];
  password?: string;
}

export interface ResetOperatorPasswordResponse {
  parameters?: Parameter[];
}

export interface ResetUserPasswordRequest {
  newPassword?: string;
  parameters?: Parameter[];
  rowId?: string;
}

export interface ResetUserPasswordResponse {
  parameters?: Parameter[];
}

export interface SaveCustomizePluginSettingsRequest {
  customizeId?: string;
  parameters?: Parameter[];
  xml?: string;
}

export interface SaveCustomizePluginSettingsResponse {
  parameters?: Parameter[];
  pluginCount?: number;
}

export interface SaveDefineRequest {
  defineType?: DefineType;
  keys?: string[];
  parameters?: Parameter[];
  xml?: string;
}

export interface SaveDefineResponse {
  parameters?: Parameter[];
}

export interface SaveRequest {
  dataSet?: DataSet;
  parameters?: Parameter[];
}

export interface SaveResponse {
  affectedRows?: Record<string, number>;
  dataSet?: DataSet;
  parameters?: Parameter[];
}

export interface SaveUserQueryRequest {
  criteria?: string;
  isShared?: boolean;
  name?: string;
  parameters?: Parameter[];
  rowId?: string;
}

export interface SaveUserQueryResponse {
  parameters?: Parameter[];
  rowId?: string;
}

export interface SetApiKeyEnabledRequest {
  enabled?: boolean;
  parameters?: Parameter[];
  sysId?: string;
}

export interface SetApiKeyEnabledResponse {
  enabled?: boolean;
  parameters?: Parameter[];
  sysId?: string;
}

export interface SetApiKeyExpiryRequest {
  expiredAt?: string;
  parameters?: Parameter[];
  sysId?: string;
}

export interface SetApiKeyExpiryResponse {
  expiredAt?: string;
  parameters?: Parameter[];
  sysId?: string;
}

export interface SetCompanyAccessRequest {
  addedCompanyIds?: string[];
  parameters?: Parameter[];
  removedCompanyIds?: string[];
  rowId?: string;
}

export interface SetCompanyAccessResponse {
  parameters?: Parameter[];
}

export interface SetCompanyEnabledRequest {
  companyId?: string;
  enabled?: boolean;
  parameters?: Parameter[];
}

export interface SetCompanyEnabledResponse {
  parameters?: Parameter[];
}

export interface SetCompanyTenantRequest {
  companyId?: string;
  parameters?: Parameter[];
  tenantId?: string;
}

export interface SetCompanyTenantResponse {
  parameters?: Parameter[];
}

export interface SetDefaultUserQueryRequest {
  parameters?: Parameter[];
  rowId?: string;
}

export interface SetDefaultUserQueryResponse {
  defaultRowId?: string;
  parameters?: Parameter[];
}

export interface SetGroupAccountEnabledRequest {
  enabled?: boolean;
  parameters?: Parameter[];
  rowId?: string;
}

export interface SetGroupAccountEnabledResponse {
  parameters?: Parameter[];
}

export interface SetTenantHeadCompanyRequest {
  headCompanyId?: string;
  parameters?: Parameter[];
  tenantId?: string;
}

export interface SetTenantHeadCompanyResponse {
  parameters?: Parameter[];
}

export interface SortField {
  direction?: SortDirection;
  fieldName?: string;
}

export interface TenantSummary {
  companyCount?: number;
  headCompanyId?: string;
  tenantId?: string;
  tenantName?: string;
}
