/**
 * The server's settings, from environment variables:
 *
 * - `HOST` (127.0.0.1) and `PORT` (4300): where it listens. Keep it on localhost or
 *   behind the host app's own authentication: it prints whatever HTML it is sent.
 * - `ALLOWED_ORIGINS` (http://localhost:4200): browser origins allowed to call it,
 *   separated by commas, or `*` for any.
 * - `CHROME_PATH`: the Chrome or Chromium to print with, when not in a usual place.
 * - `CHROME_NO_SANDBOX` (`false`): `true` in containers that run as root.
 * - `POPPLER_IMAGE` (document-builder-poppler): the Docker image used for PDF import
 *   when poppler isn't installed.
 * - `MAX_BODY_MB` (50) and `TIMEOUT_SECONDS` (60): request size and time limits.
 */
export class ServerConfig {
	readonly host: string;
	readonly port: number;
	readonly allowedOrigins: readonly string[];
	readonly chromePath: string | null;
	readonly chromeNoSandbox: boolean;
	readonly popplerImage: string;
	readonly maxBodyBytes: number;
	readonly timeoutMs: number;

	private constructor(env: Readonly<Record<string, string | undefined>>) {
		this.host = ServerConfig.text(env['HOST'], '127.0.0.1');
		this.port = ServerConfig.integer(env['PORT'], 4300, 0, 65535);
		this.allowedOrigins = ServerConfig.text(env['ALLOWED_ORIGINS'], 'http://localhost:4200')
			.split(',')
			.map((origin) => origin.trim())
			.filter((origin) => origin !== '');
		this.chromePath = env['CHROME_PATH']?.trim() || null;
		this.chromeNoSandbox = env['CHROME_NO_SANDBOX']?.trim().toLowerCase() === 'true';
		this.popplerImage = ServerConfig.text(env['POPPLER_IMAGE'], 'document-builder-poppler');
		this.maxBodyBytes = ServerConfig.integer(env['MAX_BODY_MB'], 50, 1, 1024) * 1024 * 1024;
		this.timeoutMs = ServerConfig.integer(env['TIMEOUT_SECONDS'], 60, 1, 600) * 1000;
	}

	static fromEnv(env: Readonly<Record<string, string | undefined>> = process.env): ServerConfig {
		return new ServerConfig(env);
	}

	/** Whether a browser on `origin` may call the server. */
	allows(origin: string): boolean {
		return this.allowedOrigins.includes('*') || this.allowedOrigins.includes(origin);
	}

	private static text(value: string | undefined, fallback: string): string {
		return value?.trim() || fallback;
	}

	private static integer(
		value: string | undefined,
		fallback: number,
		min: number,
		max: number,
	): number {
		const number = Number(value);

		if (value === undefined || value.trim() === '' || !Number.isInteger(number)) {
			return fallback;
		}

		return Math.min(max, Math.max(min, number));
	}
}
