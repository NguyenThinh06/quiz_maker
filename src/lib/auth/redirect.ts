export function safeCallbackPath(value?: string) {
  if (
    !value?.startsWith("/") ||
    value.startsWith("//") ||
    /[\\\x00-\x20]/.test(value)
  ) {
    return "/dashboard";
  }
  return value;
}
