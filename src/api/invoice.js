import { http } from './http';

function ymd(d) {
  return new Date(d).toISOString().slice(0, 10);
}

export async function invoiceGetList({ fromDate, toDate, invoiceID } = {}) {
  const params = {};
  if (fromDate) params.fromDate = ymd(fromDate);
  if (toDate) params.toDate = ymd(toDate);
  if (invoiceID != null) params.InvoiceID = invoiceID;
  const { data } = await http.get('/Invoice/GetList', { params });
  return Array.isArray(data) ? data : [];
}

export async function invoiceGetOne(invoiceID) {
  const { data } = await http.get(`/Invoice/${invoiceID}`);
  return data;
}

export async function invoiceGetMetrics(fromDate, toDate) {
  const { data } = await http.get('/Invoice/GetMetrices', {
    params: { fromDate: ymd(fromDate), toDate: ymd(toDate) },
  });
  const row = Array.isArray(data) ? data[0] : data;
  return {
    invoiceCount: row?.invoiceCount ?? 0,
    totalAmount: row?.totalAmount ?? 0,
  };
}

export async function invoiceGetTrend12m(asOf = new Date()) {
  const { data } = await http.get('/Invoice/GetTrend12m', {
    params: { asOf: ymd(asOf) },
  });
  return Array.isArray(data) ? data : [];
}

export async function invoiceTopItems(fromDate, toDate, topN = 5) {
  const { data } = await http.get('/Invoice/TopItems', {
    params: { fromDate: ymd(fromDate), toDate: ymd(toDate), topN },
  });
  return Array.isArray(data) ? data : [];
}

export async function invoiceInsert(payload) {
  const { data } = await http.post('/Invoice/', payload);
  return data;
}

export async function invoiceUpdate(payload) {
  const { data } = await http.put('/Invoice', payload);
  return data;
}

export async function invoiceDelete(invoiceID, bodyFallback) {
  await http.delete(`/Invoice/${invoiceID}`, {
    data: bodyFallback ?? {},
  });
}
