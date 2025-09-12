// Job ID generation utilities
export const generateJobId = (
  queueName: string,
  jobName: string,
  suffix?: string,
): string => {
  const baseId = `${queueName}:${jobName}`;
  const now = new Date();
  const day = now.getDate().toString().padStart(2, "0");
  const month = (now.getMonth() + 1).toString().padStart(2, "0");
  const year = now.getFullYear();
  const hours = now.getHours().toString().padStart(2, "0");
  const minutes = now.getMinutes().toString().padStart(2, "0");
  const defaultSuffix = `${day}-${month}-${year}-${hours}${minutes}`;
  return `${baseId}:${suffix ?? defaultSuffix}`;
};

export const generateUniqueJobId = (
  queueName: string,
  jobName: string,
): string => {
  const timestamp = Date.now();
  return `${queueName}:${jobName}:${timestamp}`;
};
