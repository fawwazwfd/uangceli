/* Menerima token Google lalu meneruskannya ke aplikasi (jendela yang sama asal). Token tidak dikirim ke mana pun selain ke aplikasi. */
(function () {
  var p = new URLSearchParams(location.hash.slice(1)), d = { kg: 1, access_token: p.get("access_token"), expires_in: p.get("expires_in"), state: p.get("state"), error: p.get("error") };
  history.replaceState(null, "", location.pathname);
  try { if (window.opener) window.opener.postMessage(d, location.origin); } catch (e) {}
  try { var bc = new BroadcastChannel("kg"); bc.postMessage(d); bc.close(); } catch (e) {}
  try { localStorage.setItem("kGRes", JSON.stringify(d)); } catch (e) {}
  document.getElementById("t").textContent = d.access_token ? "Berhasil terhubung ✓" : "Tidak jadi masuk";
  document.getElementById("s").textContent = "Silakan kembali ke Keuanganku.";
  setTimeout(function () { try { window.close(); } catch (e) {} }, 600);
})();
