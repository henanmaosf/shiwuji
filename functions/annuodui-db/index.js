const cloudbase = require('@cloudbase/node-sdk');

const app = cloudbase.init({
  env: cloudbase.SYMBOL_CURRENT_ENV
});
const db = app.database();

const ALLOWED_COLLECTIONS = new Set(['flea_items', 'flea_escrow', 'flea_wants']);

function sanitizePayload(data) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) return null;
  const copy = { ...data };
  delete copy._id;
  delete copy._openid;
  return copy;
}

exports.main = async (event) => {
  const { action, collection, id, data } = event || {};

  if (action === 'ping') {
    return { ok: true, ts: Date.now() };
  }

  if (!ALLOWED_COLLECTIONS.has(collection)) {
    return { ok: false, code: 'INVALID_COLLECTION', message: '不允许操作该集合' };
  }

  if (action === 'list') {
    try {
      const skip = Math.max(0, Number(event?.skip || 0));
      const limit = Math.max(1, Math.min(50, Number(event?.limit || 10)));
      const res = await db.collection(collection).skip(skip).limit(limit).get();
      return { ok: true, data: (res && res.data) || [] };
    } catch (err) {
      console.error('[annuodui_db] list', collection, err);
      return { ok: false, code: err?.code || 'DB_ERROR', message: String(err?.message || err) };
    }
  }

  if (!id || typeof id !== 'string') {
    return { ok: false, code: 'INVALID_ID', message: '缺少有效的文档 ID' };
  }

  const docRef = db.collection(collection).doc(id);

  try {
    if (action === 'update') {
      const payload = sanitizePayload(data);
      if (!payload) return { ok: false, code: 'INVALID_DATA', message: '更新内容无效' };
      const res = await docRef.update(payload);
      return { ok: true, updated: Number(res?.updated ?? 0) };
    }

    if (action === 'set') {
      const payload = sanitizePayload(data);
      if (!payload) return { ok: false, code: 'INVALID_DATA', message: '写入内容无效' };
      const res = await docRef.set(payload);
      return {
        ok: true,
        updated: Number(res?.updated ?? 0),
        upsertedId: res?.upsertedId || res?.id || null
      };
    }

    if (action === 'remove') {
      const res = await docRef.remove();
      return { ok: true, deleted: Number(res?.deleted ?? 0) };
    }

    return { ok: false, code: 'INVALID_ACTION', message: `不支持的操作: ${action}` };
  } catch (err) {
    console.error('[annuodui_db]', action, collection, id, err);
    return {
      ok: false,
      code: err?.code || 'DB_ERROR',
      message: String(err?.message || err || '云端写入失败')
    };
  }
};
