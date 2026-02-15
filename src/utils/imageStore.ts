import axios from "axios";
import crypto from "crypto";
import fs from "fs";
import path from "path";

export type ImageCheckResult = {
  key: string;
  url: string;
  baselinePath: string;
  processedPath: string;
  baselineHash?: string;
  processedHash: string;
  matched: boolean;
  baselineCreated: boolean;
};

const ensureDir = (p: string) => fs.mkdirSync(p, { recursive: true });

export async function downloadToFile(url: string, filePath: string) {
  const res = await axios.get(url, { responseType: "arraybuffer", timeout: 15_000 });
  ensureDir(path.dirname(filePath));
  fs.writeFileSync(filePath, Buffer.from(res.data));
}

export function sha256OfFile(filePath: string): string {
  const buf = fs.readFileSync(filePath);
  return crypto.createHash("sha256").update(buf).digest("hex");
}

export async function compareOrCreateBaseline(
  imageKey: string,
  imageUrl: string,
  baselineDir: string,
  processedDir: string
): Promise<ImageCheckResult> {
  const ext = path.extname(new URL(imageUrl).pathname) || ".img";
  const safeKey = imageKey.replace(/[^a-z0-9]+/gi, "_").toLowerCase();
  const baselinePath = path.join(baselineDir, `${safeKey}${ext}`);
  const processedPath = path.join(processedDir, `${safeKey}${ext}`);

  await downloadToFile(imageUrl, processedPath);
  const processedHash = sha256OfFile(processedPath);

  const baselineExists = fs.existsSync(baselinePath);
  if (!baselineExists) {
    // First run: create baseline so reviewers can commit it
    ensureDir(path.dirname(baselinePath));
    fs.copyFileSync(processedPath, baselinePath);
    return {
      key: imageKey,
      url: imageUrl,
      baselinePath,
      processedPath,
      processedHash,
      matched: true,
      baselineCreated: true
    };
  }

  const baselineHash = sha256OfFile(baselinePath);
  const matched = baselineHash === processedHash;

  return {
    key: imageKey,
    url: imageUrl,
    baselinePath,
    processedPath,
    baselineHash,
    processedHash,
    matched,
    baselineCreated: false
  };
}
