/* Samtycke till statistikcookies (Google Analytics och Upsales).
   Valet sparas i localStorage i 12 månader. Inget laddas innan besökaren har sagt ja.
   Länkar med data-samtycke-oppna (t.ex. "Cookieinställningar" i sidfoten) visar bannern igen. */
(function () {
  var banner = document.getElementById("samtycke");
  if (!banner) return;
  var NYCKEL = "magello-samtycke";
  var TOLV_MANADER = 365 * 24 * 60 * 60 * 1000;
  var version = banner.getAttribute("data-policy-version") || "1";

  function lasVal() {
    try {
      var v = JSON.parse(localStorage.getItem(NYCKEL) || "null");
      if (v && v.version === version && Date.now() - v.tid < TOLV_MANADER) return v.val;
    } catch (e) {}
    return null;
  }
  function sparaVal(val) {
    try { localStorage.setItem(NYCKEL, JSON.stringify({ val: val, tid: Date.now(), version: version })); } catch (e) {}
  }

  var laddat = false;
  function laddaStatistik() {
    if (laddat) return;
    laddat = true;
    var ga = banner.getAttribute("data-ga");
    if (ga) {
      window.dataLayer = window.dataLayer || [];
      window.gtag = function () { window.dataLayer.push(arguments); };
      window.gtag("js", new Date());
      window.gtag("config", ga);
      var s = document.createElement("script");
      s.async = true;
      s.src = "https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(ga);
      document.head.appendChild(s);
    }
    // Inklistrade skript (Upsales) ligger som type="text/plain" tills nu.
    var vantande = document.querySelectorAll('script[type="text/plain"][data-samtycke="statistik"]');
    for (var i = 0; i < vantande.length; i++) {
      var gammal = vantande[i], ny = document.createElement("script");
      for (var j = 0; j < gammal.attributes.length; j++) {
        var a = gammal.attributes[j];
        if (a.name !== "type" && a.name !== "data-samtycke") ny.setAttribute(a.name, a.value);
      }
      ny.text = gammal.text;
      gammal.parentNode.replaceChild(ny, gammal);
    }
  }

  // Tar bort statistikcookies när någon drar tillbaka sitt samtycke.
  function rensaCookies() {
    var domaner = ["", location.hostname, "." + location.hostname.replace(/^www\./, "")];
    document.cookie.split(";").forEach(function (c) {
      var namn = c.split("=")[0].trim();
      if (!/^(_ga|_gid|_gat|_vaq|_vis|upsales|vs_|_up)/i.test(namn)) return;
      domaner.forEach(function (d) {
        document.cookie = namn + "=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/" + (d ? "; domain=" + d : "");
      });
    });
  }

  // Fokus flyttas bara när besökaren själv öppnar bannern, inte när sidan laddas.
  function visa(flyttaFokus) {
    banner.hidden = false;
    var forsta = banner.querySelector("button");
    if (flyttaFokus && forsta) forsta.focus({ preventScroll: true });
  }
  function dolj() { banner.hidden = true; }

  banner.addEventListener("click", function (e) {
    var knapp = e.target.closest("[data-samtycke-val]");
    if (!knapp) return;
    var val = knapp.getAttribute("data-samtycke-val");
    var tidigare = lasVal();
    sparaVal(val);
    dolj();
    if (val === "ja") laddaStatistik();
    else if (tidigare === "ja") { rensaCookies(); location.reload(); }
  });

  document.addEventListener("click", function (e) {
    var l = e.target.closest("[data-samtycke-oppna]");
    if (!l) return;
    e.preventDefault();
    visa(true);
  });

  var installningar = document.querySelectorAll("[data-samtycke-oppna]");
  for (var k = 0; k < installningar.length; k++) installningar[k].hidden = false;

  var val = lasVal();
  if (val === "ja") laddaStatistik();
  else if (val === null) visa();
})();
