const fromDetailItem = (item) => {
  if (typeof item === "string" && item.trim()) {
    return item.trim();
  }
  if (!item || typeof item !== "object") {
    return "";
  }

  const msg = typeof item.msg === "string" ? item.msg : "";
  const loc = Array.isArray(item.loc) ? item.loc.join(".") : "";
  if (msg && loc) {
    return `${loc}: ${msg}`;
  }
  if (msg) {
    return msg;
  }
  return "";
};

export const toApiErrorMessage = (apiError, fallbackText = "Сталася помилка.") => {
  const detail = apiError?.response?.data?.detail;

  if (typeof detail === "string" && detail.trim()) {
    return detail.trim();
  }

  if (Array.isArray(detail)) {
    const text = detail.map(fromDetailItem).filter(Boolean).join("; ");
    if (text) {
      return text;
    }
  }

  if (detail && typeof detail === "object") {
    const single = fromDetailItem(detail);
    if (single) {
      return single;
    }
  }

  const message = apiError?.message;
  if (typeof message === "string" && message.trim()) {
    return message.trim();
  }

  return fallbackText;
};
