/**
 * CSS Variables utility - replaces variables in content or generates CSS :root block
 * 
 * @param cssVariables - Object with CSS variable names and values (e.g., {'--primary': '#007bff'})
 * @param content - Optional HTML content to process. If provided, replaces var(--variable) with values
 * @returns If content provided: HTML with variables replaced. If no content: CSS :root block
 * 
 * @example
 * // Generate CSS
 * replaceCssVariables({'--primary': '#007bff'}) // → ":root { --primary: #007bff; }"
 * 
 * @example  
 * // Replace in HTML
 * replaceCssVariables({'--primary': '#007bff'}, '<div style="color: var(--primary);">') 
 * // → '<div style="color: #007bff;">'
 */
export const replaceCssVariables = (
  cssVariables: Record<string, string>,
  content?: string
): string => {
  const entries = Object.entries(cssVariables);

  if (entries.length === 0) {
    return content || "";
  }

  // If content is provided, replace CSS variables in the content
  if (content !== undefined) {
    let processedContent = content;

    entries.forEach(([variable, value]) => {
      const regex = new RegExp(
        `var\\(${variable.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\)`,
        "g"
      );
      processedContent = processedContent.replace(regex, value);
    });

    return processedContent;
  }

  // If no content provided, generate CSS variables string
  return Object.keys(cssVariables).length > 0
    ? `:root {\n${Object.entries(cssVariables)
        .map(([key, value]) => `  ${key}: ${value};`)
        .join("\n")}\n}\n`
    : "";
};
