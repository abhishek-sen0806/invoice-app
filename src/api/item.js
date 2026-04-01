import { http } from './http';

export async function itemGetList(itemId) {
  const url = itemId != null ? `/Item/GetList/${itemId}` : '/Item/GetList';
  const { data } = await http.get(url);
  return Array.isArray(data) ? data : [];
}

export async function itemInsert(body) {
  const { data } = await http.post('/Item', {
    itemName: body.itemName,
    description: body.description ?? '',
    salesRate: body.salesRate,
    discountPct: body.discountPct ?? 0,
  });
  return data;
}

export async function itemUpdate(body) {
  const { data } = await http.put('/Item', {
    updatedOn: body.updatedOn ?? null,
    itemID: body.itemID,
    itemName: body.itemName,
    description: body.description ?? '',
    salesRate: body.salesRate,
    discountPct: body.discountPct ?? 0,
  });
  return data;
}

export async function itemDelete(itemID) {
  await http.delete(`/Item/${itemID}`, {
    data: { itemName: '', description: '', salesRate: 0, discountPct: 0 },
  });
}

export async function itemUpdatePicture(itemID, file) {
  const form = new FormData();
  form.append('ItemID', String(itemID));
  form.append('File', file);
  await http.post('/Item/UpdateItemPicture', form, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
}

/** Returns SAS URL string or empty if request fails */
export async function itemThumbnailUrl(itemID) {
  try {
    const { data } = await http.get(`/Item/PictureThumbnail/${itemID}`, {
      responseType: 'text',
      transformResponse: [(d) => d],
    });
    return typeof data === 'string' ? data.trim() : '';
  } catch {
    return '';
  }
}

export async function itemGetLookupList() {
  const { data } = await http.get('/Item/GetLookupList');
  return Array.isArray(data) ? data : [];
}
