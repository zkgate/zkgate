const p = "SHA-256";
function i(e) {
  return btoa(String.fromCharCode(...Array.from(e)));
}
function y(e) {
  const t = atob(e),
    r = new Uint8Array(t.length);
  for (let n = 0; n < t.length; n++) r[n] = t.charCodeAt(n);
  return r;
}
function s(e) {
  return crypto.getRandomValues(new Uint8Array(e));
}
async function u(e, t, r = 2e5) {
  const c = new TextEncoder().encode(e),
    a = await crypto.subtle.importKey("raw", c, "PBKDF2", !1, ["deriveKey"]);
  return crypto.subtle.deriveKey(
    {
      name: "PBKDF2",
      salt: t,
      iterations: r,
      hash: p,
    },
    a,
    {
      name: "AES-GCM",
      length: 256,
    },
    !1,
    ["encrypt", "decrypt"]
  );
}
async function l(e) {
  const t = await crypto.subtle.digest("SHA-256", e);
  return Array.from(new Uint8Array(t))
    .map((n) => n.toString(16).padStart(2, "0"))
    .join("");
}
async function h(e, t) {
  const r = await e.arrayBuffer(),
    n = s(12),
    c = s(32),
    a = await u(t, c, 2e5),
    o = await l(r);
  return {
    encryptedContent: await crypto.subtle.encrypt(
      {
        name: "AES-GCM",
        iv: n,
      },
      a,
      r
    ),
    iv: i(n),
    salt: i(c),
    iterations: 2e5,
    originalName: e.name,
    originalSize: e.size,
    mimeType: e.type || "application/octet-stream",
    checksum: o,
  };
}
async function f(e, t, r) {
  const n = y(t.iv),
    c = y(t.salt),
    a = await u(r, c, t.iterations);
  try {
    const o = await crypto.subtle.decrypt(
      {
        name: "AES-GCM",
        iv: n,
      },
      a,
      e
    );
    if ((await l(o)) !== t.checksum)
      throw new Error("File integrity check failed - checksum mismatch");
    return {
      content: o,
      name: t.originalName,
      size: t.originalSize,
      mimeType: t.mimeType,
    };
  } catch (o) {
    throw o.name === "OperationError"
      ? new Error("Decryption failed - incorrect password or corrupted file")
      : o;
  }
}
function d(e) {
  return new Blob([e.content], {
    type: e.mimeType,
  });
}
function w(e) {
  const t = d(e),
    r = URL.createObjectURL(t),
    n = document.createElement("a");
  (n.href = r),
    (n.download = e.name),
    document.body.appendChild(n),
    n.click(),
    document.body.removeChild(n),
    URL.revokeObjectURL(r);
}
async function A() {
  const e = s(32);
  return i(e);
}
export {
  y as base64ToUint8Array,
  l as calculateChecksum,
  d as createDownloadBlob,
  f as decryptFile,
  w as downloadDecryptedFile,
  h as encryptFile,
  A as generateShareKey,
  i as uint8ArrayToBase64,
};
