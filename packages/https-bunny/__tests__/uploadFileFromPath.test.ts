import { describe, it, expect } from "bun:test";
import "./setup";
import { BUNNY_TEST_ROOT_DIR, BUNNY_READY } from "./setup";
import { uploadFileFromPath } from "../src/processors/uploadFileFromPath";
import { getBunnyApi } from "../src/configs/bunny";
import path from "path";

describe("https-bunny uploadFileFromPath", () => {
  it("uploads PDF from path and verifies upload", async () => {
    if (!BUNNY_READY) {
      expect(true).toBe(true);
      return;
    }
    const api = getBunnyApi();

    // Use the existing sample PDF file
    const pdfPath = path.join(__dirname, "sample-local-pdf.pdf");
    const key = `${BUNNY_TEST_ROOT_DIR}/test-document.pdf`;

    // Upload PDF from path
    const out = await uploadFileFromPath(pdfPath, key, {
      mime: "application/pdf",
    });

    expect(out.cdnUrl).toBeDefined();
    expect(out.filename).toBe("test-document.pdf");
    expect(out.mimetype).toBe("application/pdf");
    expect(out.size).toBeGreaterThan(0);

    // Verify upload by checking via API
    const res = await api.get(key);
    expect(res.status).toBe(200);

    console.log(`PDF from path uploaded successfully: ${out.cdnUrl}`);
  });
});
