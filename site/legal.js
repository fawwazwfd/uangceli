/* Mengisi nama & email pengembang dari config.js */
(function () { var c = window.KEU || {}; document.querySelectorAll("[data-k]").forEach(function (el) { var v = c[el.getAttribute("data-k")]; if (v) { if (el.tagName === "A") { el.href = "mailto:" + v; } el.textContent = v; } }); })();
