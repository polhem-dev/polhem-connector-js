import { decryptSessionKey, generateHandshakeKeyPair } from '../crypto/rsa.js';
import {
  AuthenticationRequiredError,
  PayloadFormat,
  type PayloadFormatValue,
} from '../transport/envelope.js';
import type { JsonRpcTransport } from '../transport/client.js';
import { WireTypeNames } from '../contracts/type-names.js';
import type * as Contracts from '../contracts/messages.js';

/**
 * System-level calls: the session lifecycle and the definition endpoints.
 *
 * Method names are `System.<action>`, which is how the server routes them.
 */
export class SystemConnector {
  readonly #transport: JsonRpcTransport;
  #timeZone = 'UTC';
  #culture: string | undefined;

  constructor(transport: JsonRpcTransport) {
    this.#transport = transport;
  }

  /**
   * The signed-in user's time zone, an IANA id such as `Asia/Taipei`, from the login response.
   *
   * `UTC` before `login`, after `logout`, and when the account has none. This, not the device's
   * zone, is the one a `DateTime` is shown in.
   */
  get timeZone(): string {
    return this.#timeZone;
  }

  /** The signed-in user's culture, such as `zh-TW`, from the login response; absent when it has none. */
  get culture(): string | undefined {
    return this.#culture;
  }

  /**
   * Checks that the host is reachable.
   *
   * Anonymous, and the one method exempt from the API key — so it answers even when the database
   * is unavailable, which is what makes it usable as a health check.
   */
  async ping(clientName = 'polhem-connector'): Promise<Contracts.PingResponse> {
    return this.#transport.execute<Contracts.PingResponse>(
      'System.Ping',
      { clientName, traceId: crypto.randomUUID() } satisfies Contracts.PingRequest,
      { format: PayloadFormat.Plain },
    );
  }

  /**
   * Signs in to a company, completing the RSA handshake and installing the session on the transport.
   *
   * The session belongs to that company for its lifetime; to work in another one, sign out and sign in
   * again. The response carries the `company`, the user's `capabilities` and `programCapabilities` in
   * it, and `userRowId` and `employeeRowId`, the row ids of the signed-in user and of the employee
   * linked to them, which a list condition uses for "me"; `employeeRowId` is absent when no employee is
   * linked. Decide which commands of a form to offer from `programCapabilities`, keyed by ProgId: it
   * holds what the server will allow, and lists only forms with at least one action. `capabilities` is
   * keyed by permission model.
   *
   * NOTE: a value of either map names every action, joined by a comma and a space (`'Read, Update'`),
   * although its type lists only single names. Test it with `value?.split(', ').includes('Update')`,
   * never with `===`.
   *
   * An unknown or disabled company fails with the same error as a wrong password. Needs framework
   * 1.17.0 or later.
   *
   * The private key never leaves this call: the server wraps the session key with the public half,
   * and the unwrapped result goes straight onto the transport so subsequent calls can encrypt.
   * From here on, `execute` defaults to `Encrypted`.
   *
   * @throws When an argument is missing.
   */
  async login(
    companyId: string,
    userId: string,
    password: string,
  ): Promise<Contracts.LoginResponse> {
    // WARNING: before framework 1.17.0 this took `(userId, password)`. An untyped caller still
    // passing two arguments would send the password as the user id, which the server writes to its
    // sign-in log, so the call is refused before anything is sent.
    if (companyId === undefined || userId === undefined || password === undefined) {
      throw new Error('login takes a company id, a user id and a password.');
    }

    const { publicKeyPem, privateKey } = await generateHandshakeKeyPair();

    // Encoded rather than Encrypted: there is no session key yet — that is what this call fetches.
    const response = await this.#transport.execute<Contracts.LoginResponse>(
      'System.Login',
      { companyId, userId, password, clientPublicKey: publicKeyPem } satisfies Contracts.LoginRequest,
      { format: PayloadFormat.Encoded, typeName: WireTypeNames.LoginRequest },
    );

    // Absent means the empty Guid on this wire, which is no session at all.
    if (!response.accessToken) {
      throw new Error('The login response carried no access token.');
    }
    // Unwrapped before the transport changes, so a failure leaves the previous session whole rather
    // than pairing the new token with the previous key.
    const sessionKey = response.apiEncryptionKey
      ? await decryptSessionKey(response.apiEncryptionKey, privateKey)
      : undefined;
    this.#transport.clearSession();
    this.#transport.accessToken = response.accessToken;
    if (sessionKey) this.#transport.setEncryptionKey(sessionKey);
    this.#timeZone = response.timeZone || 'UTC';
    this.#culture = response.culture || undefined;

    return response;
  }

  /**
   * Signs out and clears the session state this connector installed.
   *
   * A session the server already ended, because it expired for example, counts as signed out: the call
   * returns an empty response instead of throwing.
   */
  async logout(): Promise<Contracts.LogoutResponse> {
    try {
      return await this.#call<Contracts.LogoutResponse>(
        'Logout',
        {} satisfies Contracts.LogoutRequest,
        WireTypeNames.LogoutRequest,
      );
    } catch (error) {
      if (error instanceof AuthenticationRequiredError) return {};
      throw error;
    } finally {
      // Cleared even when the call fails: the session is gone from this client's point of view
      // either way, and keeping a token that may already be void only produces confusing errors.
      this.#transport.clearSession();
      this.#timeZone = 'UTC';
      this.#culture = undefined;
    }
  }

  /** Reads the deployment's payload settings, which a client needs before it logs in. */
  async getCommonConfiguration(): Promise<Contracts.GetCommonConfigurationResponse> {
    return this.#transport.execute<Contracts.GetCommonConfigurationResponse>(
      'System.GetCommonConfiguration',
      {} satisfies Contracts.GetCommonConfigurationRequest,
      { format: PayloadFormat.Plain },
    );
  }

  /**
   * Changes the signed-in user's own password.
   *
   * The calling session goes on; the server ends the account's other sessions. A wrong current
   * password and a new one that is too short or too long come back as a `UserMessage` error, and
   * wrong ones count towards a lockout. Available since framework 1.17.0.
   */
  async changePassword(
    currentPassword: string,
    newPassword: string,
  ): Promise<Contracts.ChangePasswordResponse> {
    return this.#call<Contracts.ChangePasswordResponse>(
      'ChangePassword',
      { currentPassword, newPassword } satisfies Contracts.ChangePasswordRequest,
      WireTypeNames.ChangePasswordRequest,
      // The server refuses this call as Plain, the default when a session has no key.
      this.#transport.hasEncryptionKey ? PayloadFormat.Encrypted : PayloadFormat.Encoded,
    );
  }

  /**
   * Reads a form's schema.
   *
   * NOTE: the schema arrives as an **XML string** in `xml`, not as an object. Definitions travel
   * that way on every wire — their nested collections are get-only, so neither JSON nor MessagePack
   * can bind them back.
   */
  async getFormSchema(progId: string): Promise<Contracts.GetFormSchemaResponse> {
    return this.#call<Contracts.GetFormSchemaResponse>(
      'GetFormSchema',
      { progId } satisfies Contracts.GetFormSchemaRequest,
      WireTypeNames.GetFormSchemaRequest,
    );
  }

  /** Reads a form's layout. Like the schema, it arrives as an XML string. */
  async getFormLayout(progId: string): Promise<Contracts.GetFormLayoutResponse> {
    return this.#call<Contracts.GetFormLayoutResponse>(
      'GetFormLayout',
      { progId } satisfies Contracts.GetFormLayoutRequest,
      WireTypeNames.GetFormLayoutRequest,
    );
  }

  #call<T>(action: string, value: unknown, typeName: string, format?: PayloadFormatValue): Promise<T> {
    return this.#transport.execute<T>(`System.${action}`, value, { typeName, format });
  }
}
