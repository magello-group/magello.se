// Animeringar för sidor med "animera: true" i frontmatter (som i Magellos presentationer):
// innehållet glider upp när det kommer in i bild, syskon ett i taget, och källorna i
// fråga-blocket lyser upp i tur och ordning. Med "minska rörelse" i systemet händer inget,
// och utan JavaScript syns allt direkt (klassen mk-js sätts i <head> bara när det här körs).
(function () {
  var root = document.documentElement;
  if (!root.classList.contains("mk-js")) return;

  // Samma lista som i tillagg.css (.mk-js .mk-animera ...).
  var VAL = ".mg-section-head, .mg-offer-card, .mg-card, .mg-contact-card, .mg-step, .mk-silo, " +
    ".mk-ask__q, .mk-ask__label, .mk-ask__src, .mk-ask__out, .mk-layer, .mg-case-tile";
  var element = document.querySelectorAll(".mk-animera main :is(" + VAL + ")");

  // Fördröjning per syskon, så att kort i samma rad kommer ett i taget.
  element.forEach(function (el) {
    var i = 0, s = el.previousElementSibling;
    while (s) { if (s.matches(VAL)) i++; s = s.previousElementSibling; }
    el.style.setProperty("--mk-i", Math.min(i, 8));
    el.addEventListener("transitionend", function (e) {
      if (e.target === el && e.propertyName === "transform") el.classList.add("is-done");
    });
  });

  var visa = new IntersectionObserver(function (poster) {
    poster.forEach(function (p) {
      if (!p.isIntersecting) return;
      p.target.classList.add("is-in");
      visa.unobserve(p.target);
    });
  }, { rootMargin: "0px 0px -10% 0px" });
  element.forEach(function (el) { visa.observe(el); });

  // Fråga-blocket: källorna lyser bara medan diagrammet syns.
  var lys = new IntersectionObserver(function (poster) {
    poster.forEach(function (p) { p.target.classList.toggle("is-live", p.isIntersecting); });
  });
  document.querySelectorAll(".mk-animera .mk-ask").forEach(function (el) { lys.observe(el); });
})();
