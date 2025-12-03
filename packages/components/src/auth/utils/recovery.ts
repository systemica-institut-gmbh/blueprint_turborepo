/**
 * Recovery codes utility functions
 */

/**
 * Format recovery codes for display
 */
export function formatRecoveryCodes(codes: string[]): string {
  return codes.join("\n");
}

/**
 * Download recovery codes as a text file
 */
export function downloadRecoveryCodes(
  codes: string[],
  filename: string = "recovery-codes.txt"
): void {
  const content = `Wiederherstellungscodes\n\nBitte bewahren Sie diese Codes sicher auf.\nSie benötigen sie, wenn Sie den Zugriff auf Ihr Konto verlieren.\n\n${formatRecoveryCodes(codes)}\n\nGeneriert am: ${new Date().toLocaleString("de-DE")}`;

  const blob = new Blob([content], { type: "text/plain" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Copy text to clipboard
 */
export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    } else {
      // Fallback for older browsers
      const textArea = document.createElement("textarea");
      textArea.value = text;
      textArea.style.position = "fixed";
      textArea.style.left = "-999999px";
      textArea.style.top = "-999999px";
      document.body.appendChild(textArea);
      textArea.focus();
      textArea.select();
      const successful = document.execCommand("copy");
      textArea.remove();
      return successful;
    }
  } catch (error) {
    console.error("Failed to copy to clipboard:", error);
    return false;
  }
}
