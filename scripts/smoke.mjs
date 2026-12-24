/**
 * Smoke test against a running backend.
 *
 * Not part of `npm test` — it needs a server, and the unit tests are deliberately offline. Run it
 * after starting the framework's Northwind host:
 *
 *   dotnet run --project apps/Polhem.Northwind/Polhem.Northwind.Server   # in the polhem checkout
 *   npm run smoke
 *
 * Northwind seeds the user `demo` / `demo` in the company `northwind`. Point the script at another
 * host with `POLHEM_ENDPOINT`, `POLHEM_API_KEY`, `POLHEM_COMPANY`, `POLHEM_USER`, `POLHEM_PASSWORD`
 * and `POLHEM_PROG_ID`.
 */
import {
  AuthenticationRequiredError,
  JsonRpcError,
  JsonRpcErrorCode,
  JsonRpcTransport,
  PayloadFormat,
  PolhemClient,
  WireTypeNames,
} from '../dist/index.js';

const ENDPOINT = process.env.POLHEM_ENDPOINT ?? 'http://localhost:5100/api';
const API_KEY = process.env.POLHEM_API_KEY ?? 'northwind-demo';
const COMPANY = process.env.POLHEM_COMPANY ?? 'northwind';
const USER = process.env.POLHEM_USER ?? 'demo';
const PASSWORD = process.env.POLHEM_PASSWORD ?? 'demo';
const PROG_ID = process.env.POLHEM_PROG_ID ?? 'Order';

function checkPing(label, result) {
  if (result?.status !== 'ok') {
    throw new Error(`${label}: expected status "ok", got ${JSON.stringify(result)}`);
  }
  console.log(`✓ ${label} — server ${result.version}, traceId ${result.traceId}`);
}

// ---- Anonymous calls: no Authorization header is sent before sign-in. ----

const transport = new JsonRpcTransport({ endpoint: ENDPOINT, apiKey: API_KEY });

checkPing(
  'Plain',
  await transport.execute('System.Ping', { clientName: 'polhem-connector', traceId: 'smoke-plain' }),
);

// The body is JSON produced here, gzipped, and decoded by the server's `json` codec — then answered
// in the same codec.
checkPing(
  'Encoded + codec:json',
  await transport.execute(
    'System.Ping',
    { clientName: 'polhem-connector', traceId: 'smoke-encoded' },
    { format: PayloadFormat.Encoded, typeName: WireTypeNames.PingRequest },
  ),
);

// ---- The typed connector: sign-in, an encrypted call, sign-out. ----

const client = new PolhemClient({ endpoint: ENDPOINT, apiKey: API_KEY });
checkPing('SystemConnector.ping', await client.system.ping());

// An authenticated method before sign-in must come back as the "sign in again" error.
try {
  await client.system.getFormSchema(PROG_ID);
  throw new Error('getFormSchema before sign-in: expected AuthenticationRequiredError, got a result');
} catch (error) {
  if (!(error instanceof AuthenticationRequiredError)) throw error;
  console.log(`✓ Before sign-in — AuthenticationRequiredError (${error.code}): ${error.message}`);
}

// An unknown company is refused like a wrong password, so a caller cannot learn which companies exist.
// The wrong password goes to a user id that does not exist, which keeps the real one clear of a lockout.
// Both ids are well formed (a company id is at most 10 lowercase letters and digits, a user id at most
// 20 characters), so the server looks them up instead of refusing their shape.
const suffix = crypto.randomUUID().slice(0, 8);
const refusals = [];
for (const [companyId, userId] of [
  [`zz${suffix}`, USER],
  [COMPANY, `nouser-${suffix}`],
]) {
  try {
    await client.system.login(companyId, userId, PASSWORD);
  } catch (error) {
    if (!(error instanceof JsonRpcError)) throw error;
    refusals.push(`${error.code} ${error.message}`);
    continue;
  }
  throw new Error(`login('${companyId}', '${userId}'): expected a JsonRpcError, got a session`);
}
if (refusals[0] !== refusals[1]) {
  throw new Error(`login: an unknown company answered "${refusals[0]}", wrong credentials "${refusals[1]}"`);
}
console.log(`✓ Unknown company — refused like wrong credentials: ${refusals[0]}`);

const login = await client.system.login(COMPANY, USER, PASSWORD);
if (!client.transport.hasEncryptionKey) {
  throw new Error('login: the response carried no session key, so nothing after it can encrypt');
}
if (login.company?.companyId?.toLowerCase() !== COMPANY.toLowerCase()) {
  throw new Error(`login: expected the session in '${COMPANY}', got ${JSON.stringify(login.company)}`);
}
console.log(`✓ login — company ${login.company.companyId}, user ${login.userId ?? USER}, session key installed, expires ${login.expiredAt}`);

// Encrypted by default now: RSA-unwrapped session key, AES-CBC-HMAC both ways.
const schema = await client.system.getFormSchema(PROG_ID);
if (typeof schema.xml !== 'string' || !schema.xml.includes('<FormSchema')) {
  throw new Error(`getFormSchema: expected a FormSchema XML string, got ${JSON.stringify(schema).slice(0, 200)}`);
}
console.log(`✓ Encrypted getFormSchema('${PROG_ID}') — ${schema.xml.length} characters of XML`);

// Company data straight after sign-in: the session is already in its company.
const { table } = await client.form(PROG_ID).getList();
if (!table) throw new Error(`getList of '${PROG_ID}': the response carried no table`);
console.log(`✓ Encrypted getList('${PROG_ID}') — ${table.rows.length} rows`);

// A progId with no stored schema must come back as a message for the caller, not as a server error.
const missingProgId = `NoSuchForm${crypto.randomUUID().replaceAll('-', '')}`;
try {
  await client.system.getFormSchema(missingProgId);
  throw new Error(`getFormSchema('${missingProgId}'): expected a JsonRpcError, got a result`);
} catch (error) {
  if (!(error instanceof JsonRpcError)) throw error;
  if (error.code === JsonRpcErrorCode.InternalError) {
    throw new Error(
      `getFormSchema of a missing progId: the server answered InternalError (${error.code}). ` +
        'Servers built before polhem-dev/polhem#51 report a missing definition that way.',
    );
  }
  const expected = `FormSchema '${missingProgId}' not found.`;
  if (error.code !== JsonRpcErrorCode.UserMessage || error.message !== expected) {
    throw new Error(
      `getFormSchema of a missing progId: expected UserMessage (${JsonRpcErrorCode.UserMessage}) "${expected}", ` +
        `got ${error.code} "${error.message}"`,
    );
  }
  console.log(`✓ Missing definition — UserMessage (${error.code}): ${error.message}`);
}

await client.system.logout();

// The server has dropped the session, so the old token must be refused the same way.
const stale = new JsonRpcTransport({ endpoint: ENDPOINT, apiKey: API_KEY });
stale.accessToken = login.accessToken;
try {
  await stale.execute('System.GetFormSchema', { progId: PROG_ID }, { format: PayloadFormat.Encoded, typeName: WireTypeNames.GetFormSchemaRequest });
  throw new Error('call after logout: expected AuthenticationRequiredError, got a result');
} catch (error) {
  if (!(error instanceof AuthenticationRequiredError)) throw error;
  console.log('✓ logout — the old token is refused with AuthenticationRequiredError');
}

console.log('\nAll smoke checks passed.');
