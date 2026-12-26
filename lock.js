// Замок: приложение лежит в app.bin зашифрованным, пароль проверяется самой расшифровкой. Этот же файл использует сборка.
// app.bin = соль (16 байт) + начальный вектор (12) + AES-256-GCM от gzip-пакета. Пакет = длина заголовка (4) + заголовок JSON + файлы подряд.
const ROUNDS = 600000, enc = new TextEncoder();
// Регистр, пробелы и дефисы не важны: телефон любит менять их сам.
export const tidy = p => p.normalize('NFKC').toLowerCase().replace(/[\s\-\u2010-\u2015]/g, '');
export async function keyBytes(password, salt) {
  const k = await crypto.subtle.importKey('raw', enc.encode(tidy(password)), 'PBKDF2', false, ['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: ROUNDS }, k, 256));
}
const aes = (key, use) => crypto.subtle.importKey('raw', key, 'AES-GCM', false, [use]);
const through = async (bytes, stream) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer());
export const saltOf = bin => bin.slice(0, 16);

export async function seal(files, key, salt) { // files: { имя: { type, bytes } }
  const names = Object.keys(files), head = enc.encode(JSON.stringify(names.map(name => ({ name, type: files[name].type, size: files[name].bytes.length })))), n = new Uint8Array(4); new DataView(n.buffer).setUint32(0, head.length);
  const pack = await through(await new Blob([n, head, ...names.map(x => files[x].bytes)]).arrayBuffer(), new CompressionStream('gzip')), iv = crypto.getRandomValues(new Uint8Array(12));
  return new Uint8Array(await new Blob([salt, iv, await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await aes(key, 'encrypt'), pack)]).arrayBuffer());
}
export async function unseal(bin, key) { // неверный ключ: null
  let pack; try { pack = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: bin.slice(16, 28) }, await aes(key, 'decrypt'), bin.slice(28)); } catch { return null; }
  const all = await through(pack, new DecompressionStream('gzip')), n = new DataView(all.buffer).getUint32(0), head = JSON.parse(new TextDecoder().decode(all.subarray(4, 4 + n))); let at = 4 + n;
  return Object.fromEntries(head.map(f => [f.name, { type: f.type, bytes: all.subarray(at, at += f.size) }]));
}
