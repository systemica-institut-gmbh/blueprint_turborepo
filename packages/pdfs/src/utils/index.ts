export const formatDate = (dateStr: string): string => {
    if (!dateStr) return "";
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return ""; // Return empty string instead of original
    
    const day = String(d.getDate()).padStart(2, '0');
    const month = String(d.getMonth() + 1).padStart(2, '0'); // months are 0-indexed
    const year = d.getFullYear();
    return `${day}.${month}.${year}`;
  };

export const addDays = (dateStr: string, days: number): string => {
  if (!dateStr) return "";
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return ""; // Return empty string instead of original
  
  d.setDate(d.getDate() + days);
  
  return d.toISOString().split('T')[0] || ""; // Add fallback for undefined
};

export const calculateDueDate = (creationDate: string, dueDays: number): string => {
  const dueDate = addDays(creationDate, dueDays);
  return formatDate(dueDate);
};