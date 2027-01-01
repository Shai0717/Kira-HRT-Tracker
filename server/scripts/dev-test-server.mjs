/**
 * Local Core + MCP test server.
 *
 * Boots a persistent embedded Postgres and the real HTTP/MCP service on
 * 127.0.0.1:8788, with the same fake HSM the test suite uses. This is for
 * exercising account sync and MCP against a local database; it is not a
 * production configuration and must not be exposed.
 */
import { existsSync, mkdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

// Keep the local cluster outside OneDrive and under an ASCII path: Korean
// Windows paths (e.g. "바탕 화면") contain CP949 bytes like 0xb9 that break
// Postgres initdb post-bootstrap initialization when server encoding is UTF8.
const DIR = process.env.LOCAL_PGDATA_DIR || join(tmpdir(), 'kira-hrt-pgdata-local-test');
const DB_PORT = 55480;
const DB = 'hrt_local';
const INPUT = 'local-test';

const asciiWinBin = join(process.cwd(), 'node_modules', '@embedded-postgres', 'windows-x64', 'native', 'bin');
const useAsciiWinBin =
    process.platform === 'win32'
    && /^[\x00-\x7F]*$/.test(asciiWinBin)
    && existsSync(join(asciiWinBin, 'initdb.exe'))
    && existsSync(join(asciiWinBin, 'pg_ctl.exe'));

let stopDb = async () => undefined;

if (useAsciiWinBin) {
    const initdbExe = join(asciiWinBin, 'initdb.exe');
    const pgCtlExe = join(asciiWinBin, 'pg_ctl.exe');
    const logFile = join(tmpdir(), 'kira-hrt-pgdata-local-test.log');
    if (!existsSync(DIR)) {
        mkdirSync(DIR, { recursive: true });
        execFileSync(initdbExe, ['-D', DIR, '-U', 'postgres', '--encoding=UTF8', '--locale=C'], {
            stdio: 'inherit',
        });
    }
    execFileSync(pgCtlExe, ['-D', DIR, '-l', logFile, '-o', `-p ${DB_PORT} -h 127.0.0.1`, '-w', 'start'], {
        stdio: 'inherit',
    });
    const pgMod = await import('pg');
    const Client = pgMod.default?.Client ?? pgMod.Client;
    const admin = new Client({ connectionString: `postgres://postgres:postgres@127.0.0.1:${DB_PORT}/postgres` });
    await admin.connect();
    const exists = await admin.query('SELECT 1 FROM pg_database WHERE datname = $1', [DB]);
    if (exists.rowCount === 0) {
        await admin.query(`CREATE DATABASE "${DB}"`);
    }
    await admin.end();
    stopDb = async () => {
        try {
            execFileSync(pgCtlExe, ['-D', DIR, '-m', 'fast', 'stop'], { stdio: 'ignore' });
        } catch {
            // ignore if already stopped
        }
    };
} else {
    const EmbeddedPostgres = (await import('embedded-postgres')).default;
    const instance = new EmbeddedPostgres({
        databaseDir: DIR,
        user: 'postgres',
        password: 'postgres',
        port: DB_PORT,
        persistent: true,
        initdbFlags: ['--encoding=UTF8', '--locale=C'],
    });
    if (!existsSync(DIR)) {
        await instance.initialise();
        await instance.start();
        await instance.createDatabase(DB);
    } else {
        await instance.start();
    }
    stopDb = async () => {
        await instance.stop().catch(() => undefined);
    };
}

process.env.NODE_ENV = 'development';
process.env.DATABASE_URL = `postgres://postgres:postgres@127.0.0.1:${DB_PORT}/${DB}`;
process.env.PUBLIC_ORIGIN = 'http://127.0.0.1:4321';
process.env.API_ORIGIN = 'http://127.0.0.1:8788';
process.env.BASE_PATH = '';
process.env.PORT = '8788';
process.env.BIND_HOST = '127.0.0.1';
process.env.TOTP_ENC_KEY = 'local-development-only-not-for-deployment-0123456789';
process.env.SESSION_TTL_MINUTES = '10080';

const { setKmsClientForTesting } = await import('../src/kms.ts');
const FAKE_HSM_KEY = Buffer.alloc(32, 0x5a);
setKmsClientForTesting({
    async encrypt({ encryptDataDetails }) {
        const iv = randomBytes(12);
        const cipher = createCipheriv('aes-256-gcm', FAKE_HSM_KEY, iv);
        cipher.setAAD(Buffer.from(JSON.stringify(encryptDataDetails.associatedData)));
        const ciphertext = Buffer.concat([
            cipher.update(Buffer.from(encryptDataDetails.plaintext, 'base64')),
            cipher.final(),
        ]);
        return {
            encryptedData: {
                ciphertext: `${iv.toString('base64')}:${cipher.getAuthTag().toString('base64')}:${ciphertext.toString('base64')}`,
            },
        };
    },
    async decrypt({ decryptDataDetails }) {
        const [ivB64, tagB64, ctB64] = decryptDataDetails.ciphertext.split(':');
        const decipher = createDecipheriv('aes-256-gcm', FAKE_HSM_KEY, Buffer.from(ivB64, 'base64'));
        decipher.setAAD(Buffer.from(JSON.stringify(decryptDataDetails.associatedData)));
        decipher.setAuthTag(Buffer.from(tagB64, 'base64'));
        const plaintext = Buffer.concat([
            decipher.update(Buffer.from(ctB64, 'base64')),
            decipher.final(),
        ]);
        return { decryptedData: { plaintext: plaintext.toString('base64') } };
    },
});

const { loadConfig, setConfigForTesting } = await import('../src/config.ts');
const config = loadConfig();
config.kms = {
    keyId: 'ocid1.key.oc1.test.aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',
    cryptoEndpoint: 'https://test-crypto.kms.ap-tokyo-1.oraclecloud.com',
};
setConfigForTesting(config);

const { migrate } = await import('../src/db.ts');
await migrate();
const { startServer } = await import('../src/http.ts');
await startServer(8788);

process.stdout.write(`hrt-local: http://127.0.0.1:8788  public=${config.publicOrigin}\n`);
process.stdout.write(`hrt-local: database ${DB} on ${DB_PORT}, data ${DIR}\n`);
process.stdout.write(`hrt-local: test account prefix ${INPUT}\n`);

const stop = async () => {
    await stopDb().catch(() => undefined);
    process.exit(0);
};
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
