/* Kendini Test Et: soru seçimi, süre, puanlama ve skor tablosu */
(function () {
  "use strict";
  var VERI = JSON.parse(document.getElementById("veri").textContent);
  var SORU_SAYISI = 20, SURE = 30000, TAM_PRIM = 3000, TABAN = 100, PRIM = 100, EN_ERKEN = 500;
  var API = "/api/skor", ANAHTAR = "kendini-test-et:v1";
  var $ = function (id) { return document.getElementById(id); };

  /* ── Yerel kayıt (yalnızca bu tarayıcı) ── */
  function oku() { try { return JSON.parse(localStorage.getItem(ANAHTAR) || "{}") || {}; } catch (e) { return {}; } }
  function yaz() { try { localStorage.setItem(ANAHTAR, JSON.stringify(durum)); } catch (e) { /* özel pencere */ } }
  var durum = oku();
  if (!Array.isArray(durum.gorulen)) durum.gorulen = [];
  if (typeof durum.rekor !== "number") durum.rekor = 0;
  if (typeof durum.rumuz !== "string") durum.rumuz = "";
  if (!durum.alan || typeof durum.alan !== "object") durum.alan = {};

  /* ── Tema (Açık / Sepya / Koyu) ve Yazı Boyutu (Aa) ── */
  var TEMA_RENK = { light: "#fbf7f0", sepia: "#f3ead8", dark: "#11161d" };
  var YAZI_OLCEK = [1, 1.1, 1.2];
  function temaUygula(t) {
    var sec = t === "dark" || t === "sepia" ? t : "light";
    durum.tema = sec;
    document.documentElement.setAttribute("data-tema", sec);
    var m = document.querySelector('meta[name="theme-color"]');
    if (m) m.setAttribute("content", TEMA_RENK[sec]);
    Array.prototype.forEach.call(document.querySelectorAll("[data-tema]"), function (b) {
      b.setAttribute("aria-pressed", b.dataset.tema === sec ? "true" : "false");
    });
    yaz();
  }
  function yaziUygula(olcek) {
    var v = YAZI_OLCEK.indexOf(Number(olcek)) >= 0 ? Number(olcek) : 1;
    durum.yazi = v;
    document.documentElement.style.setProperty("--yazi-olcek", String(v));
    var btn = $("yazi-boyut");
    if (btn) {
      btn.classList.toggle("buyuk", v > 1);
      btn.title = "Yazı boyutu: %" + Math.round(v * 100);
    }
    yaz();
  }
  Array.prototype.forEach.call(document.querySelectorAll("[data-tema]"), function (b) {
    b.addEventListener("click", function () { temaUygula(b.dataset.tema); });
  });
  if ($("yazi-boyut")) {
    $("yazi-boyut").addEventListener("click", function () {
      var idx = YAZI_OLCEK.indexOf(Number(durum.yazi) || 1);
      yaziUygula(YAZI_OLCEK[(idx + 1) % YAZI_OLCEK.length]);
    });
  }
  temaUygula(durum.tema || "light");
  yaziUygula(durum.yazi || 1);

  /* ── Soru havuzu 9 alan dağılımı ve kişisel kapsam grafiği ── */
  function havuzGrafikCiz() {
    var kutu = $("havuz-grafik");
    if (!kutu) return;
    kutu.textContent = "";
    var gorSet = {};
    durum.gorulen.forEach(function (id) { gorSet[id] = 1; });
    var topSay = VERI.kat.map(function () { return 0; });
    var gorSay = VERI.kat.map(function () { return 0; });
    VERI.soru.forEach(function (q) {
      topSay[q.k]++;
      if (gorSet[q.i]) gorSay[q.k]++;
    });
    var maks = Math.max.apply(null, topSay) || 1;
    var topGor = durum.gorulen.length;
    var yuzde = VERI.soru.length ? Math.round((topGor / VERI.soru.length) * 100) : 0;

    var ozet = el("div", "havuz-ozet");
    var s1 = el("span");
    s1.appendChild(document.createTextNode("Bu cihazda çözülen benzersiz soru: "));
    s1.appendChild(el("strong", null, sayi(topGor) + " / " + sayi(VERI.soru.length) + " (%" + yuzde + ")"));
    var s2 = el("span", null, "Her testte 9 alandan toplam 20 soru çekilir");
    ozet.appendChild(s1);
    ozet.appendChild(s2);
    kutu.appendChild(ozet);

    var grid = el("div", "havuz-cubuklar");
    VERI.kat.forEach(function (ad, k) {
      var satir = el("div", "hc-satir");
      var ust = el("div", "hc-ust");
      ust.appendChild(el("span", null, ad));
      ust.appendChild(el("b", null, (gorSay[k] > 0 ? gorSay[k] + "/" : "") + topSay[k] + " soru"));
      var iz = el("div", "hc-iz");
      var barTop = el("div", "hc-toplam");
      barTop.style.width = Math.round((topSay[k] / maks) * 100) + "%";
      var barGor = el("div", "hc-gorulen");
      barGor.style.width = Math.round((gorSay[k] / maks) * 100) + "%";
      iz.appendChild(barTop);
      iz.appendChild(barGor);
      satir.appendChild(ust);
      satir.appendChild(iz);
      grid.appendChild(satir);
    });
    kutu.appendChild(grid);
  }

  /* ── Rastgelelik ── */
  function rastgele(n) {
    if (window.crypto && crypto.getRandomValues) {
      var a = new Uint32Array(1), sinir = Math.floor(4294967296 / n) * n;
      do { crypto.getRandomValues(a); } while (a[0] >= sinir);
      return a[0] % n;
    }
    return Math.floor(Math.random() * n);
  }
  function karistir(d) {
    var a = d.slice();
    for (var i = a.length - 1; i > 0; i--) { var j = rastgele(i + 1), t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }

  /* Her alandan belirlenen sayıda soru; önce bu tarayıcıda görülmemiş olanlar. */
  function testKur() {
    var gorulen = {}, secilen = [];
    durum.gorulen.forEach(function (i) { gorulen[i] = 1; });
    VERI.kat.forEach(function (_, k) {
      var hepsi = VERI.soru.filter(function (q) { return q.k === k; });
      var yeni = hepsi.filter(function (q) { return !gorulen[q.i]; });
      var gerek = VERI.dag[k];
      if (yeni.length < gerek) {            // alan tükendi: o alanın geçmişini sıfırla
        var kalan = yeni.map(function (q) { return q.i; });
        hepsi.forEach(function (q) { delete gorulen[q.i]; });
        var ek = karistir(hepsi.filter(function (q) { return kalan.indexOf(q.i) < 0; })).slice(0, gerek - yeni.length);
        secilen = secilen.concat(yeni, ek);
      } else {
        secilen = secilen.concat(karistir(yeni).slice(0, gerek));
      }
    });
    secilen.forEach(function (q) { gorulen[q.i] = 1; });
    durum.gorulen = Object.keys(gorulen);
    yaz();
    return karistir(secilen).map(function (q) {
      return { q: q, sira: karistir([0, 1, 2, 3]) };   // sira: ekrandaki konum → özgün seçenek no (0 = doğru)
    });
  }

  /* İki ya da üç cümleli kökü bağlam + soru olarak ayırır: soru cümlesi tek başına okunur. */
  function kokBol(s) {
    var n = Math.max(s.lastIndexOf(". "), s.lastIndexOf(": "));
    if (n < 12 || s.length - n < 14) return ["", s];
    return [s.slice(0, n + 1), s.slice(n + 2)];
  }
  function primHesap(ms) {
    if (ms <= TAM_PRIM) return PRIM;
    return Math.max(0, Math.round(PRIM * (1 - (ms - TAM_PRIM) / (SURE - TAM_PRIM))));
  }
  function sureYaz(ms) {
    var s = Math.round(ms / 1000), d = Math.floor(s / 60);
    return d ? d + " dk " + (s % 60) + " sn" : s + " sn";
  }
  function sayi(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, "."); }
  function el(ad, sinif, metin) {
    var e = document.createElement(ad);
    if (sinif) e.className = sinif;
    if (metin != null) e.textContent = metin;
    return e;
  }

  /* ── Ekranlar ── */
  var EKRAN = ["giris", "oyun", "sonuc"];
  function goster(ad) {
    EKRAN.forEach(function (e) { $(e).hidden = e !== ad; });
    window.scrollTo(0, 0);
  }

  /* ── Oyun ── */
  var test = null, no = 0, puan = 0, yanitlar = [], t0 = 0, sayacNo = 0, kilit = true, gonderildi = false;
  var HARF = "ABCD";

  function basla() {
    test = testKur(); no = 0; puan = 0; yanitlar = []; gonderildi = false;
    $("puan").textContent = "0";
    goster("oyun");
    soruGoster();
  }

  function soruGoster() {
    var m = test[no], q = m.q;
    $("sira").textContent = "Soru " + (no + 1) + " / " + SORU_SAYISI;
    $("kat").textContent = VERI.kat[q.k];
    var parca = kokBol(q.s);
    $("baglam").textContent = parca[0];
    $("baglam").hidden = !parca[0];
    $("soru").textContent = parca[1];
    $("etiket").textContent = q.e || "";
    $("etiket").hidden = !q.e;
    var kutu = $("secenekler");
    kutu.textContent = "";
    m.sira.forEach(function (oz, konum) {
      var b = el("button", "secenek");
      b.type = "button";
      b.dataset.konum = konum;
      b.appendChild(el("span", "harf", HARF[konum]));
      b.appendChild(el("span", "metin", q.c[oz]));
      b.addEventListener("click", function () { yanitla(konum); });
      kutu.appendChild(b);
    });
    $("geri-bildirim").hidden = true;
    $("sayac-cubuk").parentNode.classList.remove("az", "durdu");
    kilit = false;
    t0 = performance.now();
    sayacCiz();
    $("soru").focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }

  function sayacCiz() {
    cancelAnimationFrame(sayacNo);
    (function adim() {
      if (kilit) return;
      var gecen = performance.now() - t0, kalan = Math.max(0, SURE - gecen);
      $("sayac-cubuk").style.transform = "scaleX(" + (kalan / SURE) + ")";
      $("sayac-yazi").textContent = Math.ceil(kalan / 1000);
      $("sayac-cubuk").parentNode.classList.toggle("az", kalan <= 10000);
      if (kalan <= 0) { yanitla(-1); return; }
      sayacNo = requestAnimationFrame(adim);
    })();
  }
  /* Sekme arka plandayken requestAnimationFrame durur; süre yine de işler. */
  document.addEventListener("visibilitychange", function () {
    if (!document.hidden && !kilit && test) sayacCiz();
  });
  setInterval(function () {
    if (!kilit && test && performance.now() - t0 >= SURE) yanitla(-1);
  }, 500);

  function yanitla(konum) {
    if (kilit) return;
    var gecen = performance.now() - t0;
    if (gecen >= SURE) konum = -1;
    if (konum >= 0 && gecen < EN_ERKEN) return;   // yanlışlıkla çift dokunmayı yok say
    kilit = true;
    cancelAnimationFrame(sayacNo);
    var m = test[no], q = m.q;
    var ms = Math.min(SURE, Math.round(gecen));
    var oz = konum < 0 ? -1 : m.sira[konum];
    if (konum < 0) ms = SURE;
    var dogru = oz === 0, kazanc = dogru ? TABAN + primHesap(ms) : 0;
    puan += kazanc;
    yanitlar.push({ i: q.i, s: oz, ms: ms, kazanc: kazanc });
    $("puan").textContent = sayi(puan);
    $("sayac-cubuk").parentNode.classList.add("durdu");

    var dugmeler = $("secenekler").querySelectorAll("button");
    Array.prototype.forEach.call(dugmeler, function (b, k) {
      b.disabled = true;
      if (m.sira[k] === 0) b.classList.add("dogru");
      else if (k === konum) b.classList.add("yanlis");
      else b.classList.add("sonuk");
    });
    var h = $("hukum");
    h.className = "hukum " + (dogru ? "iyi" : "kotu");
    h.textContent = dogru
      ? "Doğru. +" + kazanc + " puan (" + TABAN + " taban, " + (kazanc - TABAN) + " hız primi; " + (ms / 1000).toFixed(1).replace(".", ",") + " sn)"
      : (konum < 0 ? "Süre doldu." : "Yanlış.") + " Doğru yanıt: " + q.c[0];
    $("aciklama").textContent = q.a;
    kaynakYaz($("kaynak"), q);
    $("sonraki").textContent = no + 1 < SORU_SAYISI ? "Sonraki soru" : "Sonucu gör";
    $("geri-bildirim").hidden = false;
    $("sonraki").focus({ preventScroll: true });
    $("geri-bildirim").scrollIntoView({ block: "nearest", behavior: "smooth" });
  }

  function kaynakYaz(kutu, q) {
    kutu.textContent = "";
    var ac = el("details"), ozet = el("summary", "kaynak-ad", q.r.length > 1 ? "Kaynaklar" : "Kaynak");
    ac.appendChild(ozet);
    kutu.appendChild(ac);
    kutu = ac;
    q.r.forEach(function (ri) {
      var r = VERI.kaynak[ri], p = el("p", null, r.m + " ");
      var adres = r.d ? "https://doi.org/" + r.d : (r.p ? "https://pubmed.ncbi.nlm.nih.gov/" + r.p + "/" : "");
      if (adres) {
        var a = el("a", null, r.d ? "doi:" + r.d : "PubMed " + r.p);
        a.href = adres; a.target = "_blank"; a.rel = "noopener";
        p.appendChild(a);
      }
      kutu.appendChild(p);
    });
  }

  function sonraki() {
    if (!kilit || !test) return;
    no++;
    if (no < SORU_SAYISI) soruGoster(); else bitir();
  }

  /* ── 9 Alan Yetkinlik Radarı & Döküm Filtresi ── */
  function kisaltAlan(ad) {
    if (ad.length <= 16) return ad;
    return ad.replace(" ve ", " & ").slice(0, 15).trim() + "…";
  }

  function radarCiz() {
    var kutu = $("alan-radar");
    if (!kutu || !test) return;
    var buD = VERI.kat.map(function () { return 0; });
    var buT = VERI.kat.map(function () { return 0; });
    test.forEach(function (m, idx) {
      var k = m.q.k;
      buT[k]++;
      if (yanitlar[idx] && yanitlar[idx].s === 0) buD[k]++;
    });
    // Kümülatif kişisel alan geçmişini güncelle
    VERI.kat.forEach(function (_, k) {
      if (!durum.alan[k]) durum.alan[k] = { d: 0, t: 0 };
      durum.alan[k].d += buD[k];
      durum.alan[k].t += buT[k];
    });
    durum.testSayisi = (durum.testSayisi || 0) + 1;
    yaz();

    var buOran = VERI.kat.map(function (_, k) { return buT[k] ? buD[k] / buT[k] : 0; });
    var kumOran = VERI.kat.map(function (_, k) {
      var a = durum.alan[k];
      return a && a.t ? a.d / a.t : 0;
    });
    var coklu = (durum.testSayisi || 0) >= 2;

    var W = 420, H = 330, cx = 210, cy = 168, R = 104, N = VERI.kat.length;
    var NS = "http://www.w3.org/2000/svg";
    var svg = document.createElementNS(NS, "svg");
    svg.setAttribute("viewBox", "0 0 " + W + " " + H);
    svg.setAttribute("class", "radar-svg");
    svg.setAttribute("role", "img");
    svg.setAttribute("aria-label", "9 klinik alan yetkinlik radar grafiği");

    function sEl(tag, attrs, txt) {
      var n = document.createElementNS(NS, tag);
      Object.keys(attrs || {}).forEach(function (k) { n.setAttribute(k, attrs[k]); });
      if (txt != null) n.textContent = txt;
      return n;
    }

    [0.25, 0.5, 0.75, 1].forEach(function (f) {
      var pts = [];
      for (var i = 0; i < N; i++) {
        var ang = (-90 + i * (360 / N)) * Math.PI / 180;
        pts.push((cx + Math.cos(ang) * R * f).toFixed(1) + "," + (cy + Math.sin(ang) * R * f).toFixed(1));
      }
      svg.appendChild(sEl("polygon", {
        points: pts.join(" "), fill: "none", stroke: "var(--cizgi-2)",
        "stroke-width": f === 1 ? "1.3" : "0.85", "stroke-opacity": f === 1 ? "0.9" : "0.6"
      }));
    });

    for (var i = 0; i < N; i++) {
      var a = (-90 + i * (360 / N)) * Math.PI / 180;
      svg.appendChild(sEl("line", {
        x1: cx, y1: cy, x2: (cx + Math.cos(a) * R).toFixed(1), y2: (cy + Math.sin(a) * R).toFixed(1),
        stroke: "var(--cizgi-2)", "stroke-width": "0.9", "stroke-opacity": "0.65"
      }));
      var lx = cx + Math.cos(a) * (R + 22);
      var ly = cy + Math.sin(a) * (R + 18) + 4;
      var anchor = Math.cos(a) > 0.25 ? "start" : (Math.cos(a) < -0.25 ? "end" : "middle");
      svg.appendChild(sEl("text", {
        x: lx.toFixed(1), y: ly.toFixed(1), "text-anchor": anchor,
        fill: "var(--soluk)", "font-size": "10.5", "font-weight": "600"
      }, kisaltAlan(VERI.kat[i])));
    }

    if (coklu) {
      var kPts = kumOran.map(function (v, idx) {
        var ang = (-90 + idx * (360 / N)) * Math.PI / 180;
        return (cx + Math.cos(ang) * R * Math.max(0.08, v)).toFixed(1) + "," + (cy + Math.sin(ang) * R * Math.max(0.08, v)).toFixed(1);
      });
      svg.appendChild(sEl("polygon", {
        points: kPts.join(" "), fill: "var(--turuncu)", "fill-opacity": "0.10",
        stroke: "var(--turuncu)", "stroke-width": "1.6", "stroke-dasharray": "4 3"
      }));
    }

    var bPts = buOran.map(function (v, idx) {
      var ang = (-90 + idx * (360 / N)) * Math.PI / 180;
      return (cx + Math.cos(ang) * R * Math.max(0.08, v)).toFixed(1) + "," + (cy + Math.sin(ang) * R * Math.max(0.08, v)).toFixed(1);
    });
    svg.appendChild(sEl("polygon", {
      points: bPts.join(" "), fill: "var(--teal)", "fill-opacity": "0.22",
      stroke: "var(--teal)", "stroke-width": "2.4", "stroke-linejoin": "round"
    }));

    buOran.forEach(function (v, idx) {
      var ang = (-90 + idx * (360 / N)) * Math.PI / 180;
      var px = cx + Math.cos(ang) * R * Math.max(0.08, v);
      var py = cy + Math.sin(ang) * R * Math.max(0.08, v);
      svg.appendChild(sEl("circle", {
        cx: px.toFixed(1), cy: py.toFixed(1), r: "4.2",
        fill: "var(--kart)", stroke: "var(--teal)", "stroke-width": "2.2"
      }));
    });

    kutu.textContent = "";
    var ust = el("div", "radar-ust");
    ust.appendChild(el("h2", null, "9 Klinik Alan Yetkinlik Radarı"));
    var lej = el("div", "radar-lejant");
    var l1 = el("span");
    var i1 = el("i"); i1.style.background = "var(--teal)";
    l1.appendChild(i1); l1.appendChild(document.createTextNode("Bu test"));
    lej.appendChild(l1);
    if (coklu) {
      var l2 = el("span");
      var i2 = el("i"); i2.style.background = "var(--turuncu)";
      l2.appendChild(i2); l2.appendChild(document.createTextNode("Genel ortalamam (" + durum.testSayisi + " test)"));
      lej.appendChild(l2);
    }
    ust.appendChild(lej);
    kutu.appendChild(ust);

    var grid = el("div", "radar-grid");
    grid.appendChild(svg);

    var ul = el("ul", "radar-liste");
    var enIyi = -1, enIyiVal = -1, enZayif = -1, enZayifVal = 2;
    VERI.kat.forEach(function (ad, k) {
      var pct = Math.round(buOran[k] * 100);
      if (buT[k] > 0) {
        if (buOran[k] > enIyiVal) { enIyiVal = buOran[k]; enIyi = k; }
        if (buOran[k] < enZayifVal) { enZayifVal = buOran[k]; enZayif = k; }
      }
      var li = el("li");
      li.appendChild(el("span", null, ad));
      li.appendChild(el("strong", null, buD[k] + "/" + buT[k] + " (%" + pct + ")"));
      var bar = el("span", "r-bar");
      var dol = el("i");
      dol.style.width = pct + "%";
      dol.style.background = pct >= 70 ? "var(--yesil)" : (pct >= 40 ? "var(--turuncu)" : "var(--kirmizi)");
      bar.appendChild(dol);
      li.appendChild(bar);
      ul.appendChild(li);
    });
    grid.appendChild(ul);
    kutu.appendChild(grid);

    if (enIyi >= 0 && enZayif >= 0) {
      var not = el("div", "radar-not");
      var sIyi = el("span");
      sIyi.appendChild(el("strong", null, "En güçlü alan: "));
      sIyi.appendChild(document.createTextNode(VERI.kat[enIyi] + " (%" + Math.round(enIyiVal * 100) + ")"));
      not.appendChild(sIyi);
      if (enZayifVal < 1) {
        var sZay = el("span");
        sZay.appendChild(el("strong", null, "Tekrar önceliği: "));
        sZay.appendChild(document.createTextNode(VERI.kat[enZayif] + " (%" + Math.round(enZayifVal * 100) + ")"));
        not.appendChild(sZay);
      }
      kutu.appendChild(not);
    }
    kutu.hidden = false;
  }

  var dokumMod = "hepsi";
  function dokumFiltreUygula(mod) {
    dokumMod = mod === "yanlis" ? "yanlis" : "hepsi";
    Array.prototype.forEach.call(document.querySelectorAll("[data-dokum]"), function (b) {
      b.setAttribute("aria-pressed", b.dataset.dokum === dokumMod ? "true" : "false");
    });
    var dokum = $("dokum");
    if (!dokum) return;
    var bos = dokum.querySelector(".dokum-bos");
    if (bos) bos.remove();
    var gorunen = 0;
    Array.prototype.forEach.call(dokum.children, function (li) {
      var gizle = dokumMod === "yanlis" && li.classList.contains("iyi");
      li.hidden = gizle;
      if (!gizle) gorunen++;
    });
    if (dokumMod === "yanlis" && gorunen === 0) {
      dokum.appendChild(el("li", "dokum-bos", "Tebrikler! Bu testte yanlış veya boş bırakılan soru yok."));
    }
  }

  /* ── Sonuç ── */
  function bitir() {
    var dogru = yanitlar.filter(function (y) { return y.s === 0; }).length;
    var zamanAsimi = yanitlar.filter(function (y) { return y.s === -1; }).length;
    var yanlis = yanitlar.length - dogru - zamanAsimi;
    var sure = yanitlar.reduce(function (t, y) { return t + y.ms; }, 0);
    var yeniRekor = puan > durum.rekor;
    if (yeniRekor) { durum.rekor = puan; }
    durum.son = { puan: puan, dogru: dogru, sure: sure, t: Date.now() };
    yaz();
    $("sonuc-b").textContent = sayi(puan) + " puan";
    var ozet = $("ozet");
    ozet.textContent = "";
    [[dogru + " / " + SORU_SAYISI + " doğru", yanlis + " yanlış · " + zamanAsimi + " süre aşımı"], [sureYaz(sure), "toplam yanıt süresi"],
     [(sure / SORU_SAYISI / 1000).toFixed(1).replace(".", ",") + " sn", "soru başına ortalama"],
     [sayi(durum.rekor), yeniRekor ? "bu cihazda yeni rekor" : "bu cihazdaki en iyi puan"]].forEach(function (c) {
      var li = el("li");
      li.appendChild(el("b", null, c[0]));
      li.appendChild(el("span", null, c[1]));
      ozet.appendChild(li);
    });
    radarCiz();
    var dokum = $("dokum");
    dokum.textContent = "";
    test.forEach(function (m, k) {
      var y = yanitlar[k], q = m.q, li = el("li", y.s === 0 ? "iyi" : "kotu");
      li.appendChild(el("p", "d-soru", q.s));
      li.appendChild(el("p", "d-yanit", y.s === 0
        ? "Doğru: " + q.c[0] + " (+" + y.kazanc + ")"
        : (y.s < 0 ? "Süre doldu" : "Yanıtınız: " + q.c[y.s]) + " · Doğru yanıt: " + q.c[0]));
      li.appendChild(el("p", "d-acik", q.a));
      var k2 = el("div", "kaynak");
      kaynakYaz(k2, q);
      li.appendChild(k2);
      dokum.appendChild(li);
    });
    var yanlisBtn = document.querySelector('[data-dokum="yanlis"]');
    if (yanlisBtn) yanlisBtn.textContent = "Yanlış & boş (" + (yanlis + zamanAsimi) + ")";
    dokumFiltreUygula("hepsi");
    $("rumuz").value = durum.rumuz || "";
    $("gonder-durum").textContent = "";
    $("gonder-durum").className = "gonder-durum";
    $("gonder-dugme").disabled = false;
    $("rumuz").disabled = false;
    goster("sonuc");
    $("sonuc-b").focus({ preventScroll: true });
  }

  /* ── Ünvanlar: ilk üç sıraya piksel kitap rozeti ── */
  var UNVAN = ["Rutter", "Lewis", "Maudsley"];
  var KITAP = [
    "................",
    "..oooooooooooo..",
    "..osHHHHHHHHHo..",
    "..osccccccccco..",
    "..osgggggggggo..",
    "..osccccccccco..",
    "..osccc...ccco..",
    "..osccc...ccco..",
    "..osccc...ccco..",
    "..osccc...ccco..",
    "..osccc...ccco..",
    "..osgggggggggo..",
    "..osccccccccco..",
    "..oppppppppppo..",
    "..oooooooorroo..",
    "..........r.r..."
  ];
  var RAKAM = [
    [".x.", "xx.", ".x.", ".x.", "xxx"],
    ["xx.", "..x", ".x.", "x..", "xxx"],
    ["xx.", "..x", ".x.", "..x", "xx."]
  ];
  var RENK = [
    { c: "#b3261e", s: "#7a1712", H: "#d9584c", g: "#f2c230" },
    { c: "#27466f", s: "#172b46", H: "#4a6d9a", g: "#c9d1da" },
    { c: "#2f6b45", s: "#1c4229", H: "#4f9168", g: "#c98a4b" }
  ];
  function rozet(sira, boy) {
    var NS = "http://www.w3.org/2000/svg", r = RENK[sira], svg = document.createElementNS(NS, "svg");
    svg.setAttribute("viewBox", "0 0 16 16");
    svg.setAttribute("width", boy); svg.setAttribute("height", boy);
    svg.setAttribute("class", "rozet");
    svg.setAttribute("shape-rendering", "crispEdges");
    svg.setAttribute("aria-hidden", "true");
    var renk = { o: "#2b1a10", p: "#f3ead2", c: r.c, s: r.s, H: r.H, g: r.g, r: r.g };
    function nokta(x, y, f) {
      var k = document.createElementNS(NS, "rect");
      k.setAttribute("x", x); k.setAttribute("y", y); k.setAttribute("width", 1); k.setAttribute("height", 1);
      k.setAttribute("fill", f); svg.appendChild(k);
    }
    KITAP.forEach(function (satir, y) {
      for (var x = 0; x < satir.length; x++) {
        var h = satir.charAt(x);
        if (h === ".") { if (y >= 6 && y <= 10 && x >= 7 && x <= 9) nokta(x, y, RAKAM[sira][y - 6].charAt(x - 7) === "x" ? r.g : r.c); }
        else nokta(x, y, renk[h]);
      }
    });
    return svg;
  }
  function unvanEtiketi(sira) {
    var s = el("span", "unvan u" + (sira + 1));
    s.appendChild(rozet(sira, 16));
    s.appendChild(document.createTextNode(UNVAN[sira]));
    return s;
  }

  /* ── Skor tablosu ── */
  var tablolar = null, secili = "ay", benim = "";
  function tabloCiz() {
    var kutu = $("tablo");
    kutu.textContent = "";
    if (!tablolar) { kutu.appendChild(el("p", "soluk", "Skor tablosuna şu anda ulaşılamıyor. Testi yine de çözebilirsiniz; puanınız bu cihazda saklanır.")); return; }
    var liste = tablolar[secili] || [];
    if (!liste.length) { kutu.appendChild(el("p", "soluk", secili === "ay" ? "Bu ay henüz skor yok. İlk sırayı siz alın." : "Henüz skor yok.")); return; }
    var t = el("table"), bas = el("thead"), tr = el("tr");
    ["#", "Rumuz", "Puan", "Doğru", "Süre"].forEach(function (b, k) {
      var th = el("th", k > 1 ? "sag" : null, b); th.scope = "col"; tr.appendChild(th);
    });
    bas.appendChild(tr); t.appendChild(bas);
    var govde = el("tbody");
    liste.forEach(function (s, k) {
      var r = el("tr", benim && s.ad.toLocaleLowerCase("tr") === benim.toLocaleLowerCase("tr") ? "ben" : null);
      var no = el("td", "no", k < 3 ? null : k + 1), ad = el("td", "ad", s.ad);
      if (k < 3) {
        no.appendChild(rozet(k, 32));
        no.appendChild(el("span", "gizli", (k + 1) + "."));
        ad.appendChild(document.createTextNode(" "));
        ad.appendChild(unvanEtiketi(k));
      }
      r.appendChild(no);
      r.appendChild(ad);
      r.appendChild(el("td", "sag puan", sayi(s.puan)));
      r.appendChild(el("td", "sag", s.dogru + "/" + SORU_SAYISI));
      r.appendChild(el("td", "sag", sureYaz(s.sure)));
      govde.appendChild(r);
    });
    t.appendChild(govde);
    kutu.appendChild(t);
    kutu.appendChild(el("p", "unvan-not", "İlk üç sıra ders kitaplarının adını ünvan olarak alır: 1. Rutter, 2. Lewis, 3. Maudsley."));
  }
  function tabloAl() {
    return fetch(API, { headers: { Accept: "application/json" } })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (j) { tablolar = { ay: j.ay || [], tum: j.tum || [] }; })
      .catch(function () { tablolar = null; })
      .then(tabloCiz);
  }
  Array.prototype.forEach.call(document.querySelectorAll("[data-tablo]"), function (b) {
    b.addEventListener("click", function () {
      secili = b.dataset.tablo;
      Array.prototype.forEach.call(document.querySelectorAll("[data-tablo]"), function (x) {
        x.setAttribute("aria-pressed", x === b ? "true" : "false");
      });
      tabloCiz();
    });
  });

  var HATA = {
    ad: "Bu rumuz kabul edilmedi. 2–20 karakter; harf, rakam, boşluk, nokta, tire ve alt çizgi kullanılabilir.",
    hiz: "Yanıt süreleri olağan dışı bulundu; skor kaydedilmedi.",
    veri: "Skor verisi okunamadı; skor kaydedilmedi.",
    cok: "Çok sık istek gönderildi. Bir dakika sonra yeniden deneyin."
  };
  $("gonder").addEventListener("submit", function (e) {
    e.preventDefault();
    if (gonderildi || !test || yanitlar.length !== SORU_SAYISI) return;
    var ad = $("rumuz").value.replace(/\s+/g, " ").trim(), d = $("gonder-durum");
    if (ad.length < 2) { d.className = "gonder-durum kotu"; d.textContent = HATA.ad; return; }
    $("gonder-dugme").disabled = true;
    d.className = "gonder-durum"; d.textContent = "Gönderiliyor…";
    fetch(API, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ad: ad, yanitlar: yanitlar.map(function (y) { return { i: y.i, s: y.s, ms: y.ms }; }) })
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) { return { ok: r.ok, kod: r.status, j: j }; });
    }).then(function (s) {
      if (!s.ok) {
        d.className = "gonder-durum kotu";
        d.textContent = s.kod === 429 ? HATA.cok : (HATA[s.j.hata] || "Skor kaydedilemedi. Daha sonra yeniden deneyin.");
        $("gonder-dugme").disabled = false;
        return;
      }
      gonderildi = true; benim = s.j.ad || ad; durum.rumuz = benim; yaz();
      tablolar = { ay: s.j.ay || [], tum: s.j.tum || [] };
      $("rumuz").disabled = true;
      d.className = "gonder-durum iyi";
      d.textContent = "Kaydedildi. Bu ay " + (s.j.sira && s.j.sira.ay ? s.j.sira.ay + ". sıradasınız" : "ilk 100'ün dışındasınız") +
        (s.j.sira && s.j.sira.tum ? "; tüm zamanlarda " + s.j.sira.tum + ". sıra." : ".") +
        (s.j.eski ? " Aynı rumuzla daha yüksek bir puanınız olduğu için tabloda o puan duruyor." : "");
      var en = Math.min(s.j.sira && s.j.sira.ay || 99, s.j.sira && s.j.sira.tum || 99);
      if (en <= 3) {
        var m = el("span", "unvan-mesaj");
        m.appendChild(rozet(en - 1, 32));
        var kapsam = s.j.sira.tum === en ? (s.j.sira.ay === en ? "bu ay ve tüm zamanlarda" : "tüm zamanlarda") : "bu ay";
        m.appendChild(el("span", null, "Ünvanınız: " + UNVAN[en - 1] + " (" + kapsam + " " + en + ". sıra)"));
        d.appendChild(m);
      }
      tabloCiz();
    }).catch(function () {
      d.className = "gonder-durum kotu";
      d.textContent = "Skor tablosuna ulaşılamadı. Bağlantınızı denetleyip yeniden deneyin.";
      $("gonder-dugme").disabled = false;
    });
  });

  /* ── Olaylar ── */
  $("basla").addEventListener("click", basla);
  $("yeniden").addEventListener("click", basla);
  $("sonraki").addEventListener("click", sonraki);
  $("eve").addEventListener("click", function () { test = null; rekorYaz(); havuzGrafikCiz(); goster("giris"); tabloAl(); });
  if ($("yazdir")) {
    $("yazdir").addEventListener("click", function () { window.print(); });
  }
  Array.prototype.forEach.call(document.querySelectorAll("[data-dokum]"), function (b) {
    b.addEventListener("click", function () { dokumFiltreUygula(b.dataset.dokum); });
  });
  document.addEventListener("keydown", function (e) {
    if ($("oyun").hidden || e.ctrlKey || e.metaKey || e.altKey) return;
    var k = e.key.toLowerCase();
    if (!kilit) {
      var n = "1234".indexOf(k);
      if (n < 0) n = "abcd".indexOf(k);
      if (n >= 0 && k.length === 1) { e.preventDefault(); yanitla(n); }
    } else if (k === "enter" && document.activeElement !== $("sonraki")) {
      e.preventDefault(); sonraki();
    }
  });
  window.addEventListener("beforeunload", function (e) {
    if (test && !$("oyun").hidden) { e.preventDefault(); e.returnValue = ""; }
  });

  function rekorYaz() {
    var r = $("rekor");
    if (durum.rekor > 0) { r.hidden = false; r.textContent = "Bu cihazdaki en iyi puanınız: " + sayi(durum.rekor); }
  }
  rekorYaz();
  havuzGrafikCiz();
  tabloAl();
})();
