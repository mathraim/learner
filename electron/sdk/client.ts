// Wrapper around @cursor/sdk. Loads dynamically to keep the app runnable even
// if the SDK is not installed (in which case runs operate in stub mode and
// surface an explicit error).

import { safeStorage } from "electron";
import { promises as fs } from "node:fs";
import path from "node:path";
import { app } from "electron";

let sdkModule: any | null = null;
let sdkLoadError: string | null = null;

export async function loadSdk(): Promise<any | null> {
  if (sdkModule) return sdkModule;
  if (sdkLoadError) return null;
  try {
    sdkModule = require("@cursor/sdk");
    return sdkModule;
  } catch (e: any) {
    sdkLoadError = e?.message ?? String(e);
    return null;
  }
}

export function getSdkLoadError(): string | null {
  return sdkLoadError;
}

function apiKeyFile(): string {
  return path.join(app.getPath("userData"), "cursor-api-key.enc");
}

// Plaintext fallback is tagged so the format is unambiguous on read and we
// never have to guess whether bytes are ciphertext or base64.
const FALLBACK_TAG = "b64:";

async function writeKeyFile(buf: Buffer): Promise<void> {
  const file = apiKeyFile();
  await fs.mkdir(path.dirname(file), { recursive: true });
  const tmp = `${file}.tmp-${process.pid}-${Date.now()}`;
  await fs.writeFile(tmp, buf, { mode: 0o600 });
  await fs.rename(tmp, file);
  // Best-effort tighten perms (no-op / ignored on Windows).
  await fs.chmod(file, 0o600).catch(() => undefined);
}

export async function hasApiKey(): Promise<boolean> {
  // Verify we can actually recover a non-empty key, not just that a file
  // exists (a corrupt/undecryptable file should count as "no key").
  const key = await getApiKey();
  return !!key && key.length > 0;
}

export async function setApiKey(plain: string): Promise<void> {
  if (safeStorage.isEncryptionAvailable()) {
    await writeKeyFile(safeStorage.encryptString(plain));
    return;
  }
  // No OS keyring available. Warn loudly — the key is only obfuscated, not
  // encrypted — but stay functional so the app is usable on such systems.
  console.warn(
    "[security] OS secure storage is unavailable; API key will be stored " +
      "obfuscated (base64), NOT encrypted. Install a system keyring for full " +
      "protection."
  );
  await writeKeyFile(Buffer.from(FALLBACK_TAG + Buffer.from(plain, "utf8").toString("base64"), "utf8"));
}

export async function getApiKey(): Promise<string | null> {
  try {
    const raw = await fs.readFile(apiKeyFile());
    const asText = raw.toString("utf8");
    if (asText.startsWith(FALLBACK_TAG)) {
      return Buffer.from(asText.slice(FALLBACK_TAG.length), "base64").toString("utf8");
    }
    if (safeStorage.isEncryptionAvailable()) {
      try {
        return safeStorage.decryptString(raw);
      } catch {
        return null;
      }
    }
    return null;
  } catch {
    return null;
  }
}

export async function clearApiKey(): Promise<void> {
  await fs.unlink(apiKeyFile()).catch(() => undefined);
}

function withTimeout<T>(p: Promise<T>, ms: number, onTimeout: () => T): Promise<T> {
  return Promise.race([
    p,
    new Promise<T>((resolve) => setTimeout(() => resolve(onTimeout()), ms)),
  ]);
}

export async function testApiKey(): Promise<{ ok: boolean; message: string }> {
  const sdk = await loadSdk();
  const key = await getApiKey();
  if (!key) return { ok: false, message: "No API key stored." };
  if (!sdk) {
    return {
      ok: false,
      message:
        "@cursor/sdk is not installed. Install it to enable agent runs (see README).",
    };
  }
  try {
    const Cursor = sdk.Cursor ?? sdk.default?.Cursor ?? sdk.default;
    if (Cursor?.me) {
      const me = await withTimeout<any>(
        Cursor.me({ apiKey: key }),
        12000,
        () => {
          throw new Error("Timed out contacting Cursor. Check your connection and try again.");
        }
      );
      return { ok: true, message: `Authenticated as ${me?.email ?? "user"}.` };
    }
    return { ok: true, message: "SDK loaded; me() unavailable in this SDK version." };
  } catch (e: any) {
    return { ok: false, message: e?.message ?? String(e) };
  }
}
