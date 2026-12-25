// Finans Takip: arayüz. Hesapların tümü veri.js içindedir.
(function () {
  "use strict";
  const ANAHTAR = "finans-takip";
  const $ = (s, k = document) => k.querySelector(s);
  const sayfa = $("#sayfa");
  const AYLAR = ["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"];
  const esc = (v) => String(v == null ? "" : v).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

  // ---- Durum ve saklama ----
  let D, yazilabilir = true, taslak = null, geri = null, zaman;
  const G = { hepsiAcik: false, eskiAcik: false, ekran: "ozet", ay: V.bugun().slice(0, 7), tur: "hepsi", kat: "", ara: "" };

  function yukle() {
    let ham = null;
    try { ham = localStorage.getItem(ANAHTAR); } catch { yazilabilir = false; }
    if (!ham) return V.bos();
    try { return V.dogrula(JSON.parse(ham)); }
    catch {
      // Okunamayan veriyi ezmeden kenara koy.
      try { localStorage.setItem(ANAHTAR + "-bozuk-" + Date.now(), ham); } catch { yazilabilir = false; }
      setTimeout(() => bildir("Kayıtlı veri okunamadı. Bir kopyası tarayıcıda saklandı."));
      return V.bos();
    }
  }
  function kaydet() {
    try { localStorage.setItem(ANAHTAR, JSON.stringify(D)); yazilabilir = true; }
    catch { yazilabilir = false; }
    ciz();
    hatirlat();
  }
  // Telefon paketinde bildirimleri güncel planlara göre yeniden kurar.
  const hatirlat = () => { if (window.Cihaz) Cihaz.planla(D.ayar.bildirim ? V.odemeGunleri(D, V.bugun()) : {}); };
  // Değişikliği uygular ve geri alma seçeneği sunar.
  function degistir(mesaj, is) {
    const once = JSON.stringify(D);
    is();
    V.planIsle(D, V.bugun());
    kaydet();
    bildir(mesaj, once);
  }
  function bildir(mesaj, once) {
    geri = once || null;
    $("#bildirim").innerHTML = `<div><span>${esc(mesaj)}</span>${once ? '<button data-a="geri-al">Geri al</button>' : ""}</div>`;
    clearTimeout(zaman);
    zaman = setTimeout(() => { $("#bildirim").innerHTML = ""; geri = null; }, 7000);
  }

  // ---- Biçim ----
  const pb = new Intl.NumberFormat("tr-TR", { minimumFractionDigits: 2 });
  const tl = (k) => `${(k < 0 ? "−" : "") + pb.format(Math.abs(k) / 100).replace(/,00$/, "")} ₺`;
  const para = (k, sinif = "") => `<span class="para ${sinif}">${tl(k)}</span>`;
  const girdi = (k) => (k == null ? "" : (k / 100).toFixed(2).replace(".", ",").replace(/,00$/, ""));
  const ayAdi = (ay) => `${AYLAR[+ay.slice(5) - 1]} ${ay.slice(0, 4)}`;
  const tarih = (t) => `${+t.slice(8)} ${AYLAR[+t.slice(5, 7) - 1]}${t.slice(0, 4) === V.bugun().slice(0, 4) ? "" : " " + t.slice(0, 4)}`;
  const kisaTarih = (t) => `${+t.slice(8)} ${AYLAR[+t.slice(5, 7) - 1].slice(0, 3)}`;
  function gunAdi(t) {
    const f = V.fark(V.bugun(), t);
    return f === 0 ? "Bugün" : f === -1 ? "Dün" : f === 1 ? "Yarın" : tarih(t);
  }
  const kat = (id) => D.kategoriler.find((k) => k.id === id) || { ad: "Kategorisiz", simge: "❔", tipler: [] };
  const kart = (id) => D.kartlar.find((k) => k.id === id);
  function yontemAdi(y) {
    if (V.kartMi(y)) return (kart(y.slice(5)) || {}).ad || "Silinmiş kart";
    return y === "nakit" ? "Nakit" : "Banka hesabı";
  }
  // Seçili kişinin görünümü; kişi seçilmediyse verinin tümü.
  const S = () => V.kisiSuz(D, D.ayar.kisi);
  const kisiAdi = (id) => (D.kisiler.find((k) => k.id === id) || {}).ad || "";
  const kisiEtiketi = (id) => (D.kisiler.length > 1 && !D.ayar.kisi ? kisiAdi(id) : "");
  const kisiSecici = () => (D.kisiler.length < 2 ? "" : `<div class="bolum kisiler" role="group" aria-label="Kişi">${[{ id: "", ad: "Hepsi" }, ...D.kisiler].map((k) =>
    `<button class="cip" data-a="kisi-sec" data-id="${esc(k.id)}" aria-pressed="${D.ayar.kisi === k.id}">${esc(k.ad)}</button>`).join("")}</div>`);
  const simge = (s) => `<span class="simge" aria-hidden="true">${esc(s)}</span>`;

  // ---- Ekranlar ----
  const aySecici = () => `<div class="ay"><button class="yuvar" data-a="ay" data-n="-1" aria-label="Önceki ay">‹</button>
    <button class="ay-ad" data-a="ay-sec" aria-label="${ayAdi(G.ay)}, ay seç">${ayAdi(G.ay)}</button><button class="yuvar" data-a="ay" data-n="1" aria-label="Sonraki ay">›</button></div>`;

  function ekranOzet() {
    if (!D.kayitlar.length && !D.planlar.length && !D.kartlar.length) return `<div class="ust"><h1>Finans Takip</h1></div>
      <section class="blok bos"><h2>Henüz kayıt yok</h2><p>Netflix, kira, elektrik gibi tekrar edenleri bir kez ekle, her ay kendiliğinden listelensin.</p>
      <button class="dugme" data-a="hazir" data-t="abonelik">Aboneliklerini ekle</button><button class="dugme ikinci" data-a="hazir" data-t="sabit">Kira ve faturalarını ekle</button><button class="dugme ikinci" data-a="hazir" data-t="kart">Kredi kartlarını tanımla</button><button class="dugme ikinci" data-a="kayit">Harcama ekle</button>
      <button class="dugme ikinci" data-a="ornek">Örnek verilerle dene</button></section>`;
    const gun = V.bugun(), d = S(), s = V.ozet(d, G.ay, gun), y = V.yaklasan(d, gun), gelecek = G.ay > gun.slice(0, 7);
    const aylar = Array.from({ length: 12 }, (_, i) => V.ayEkle(gun.slice(0, 7) + "-01", i + 1).slice(0, 7)).map((a) => [a, V.ozet(d, a, gun)]).filter(([, o]) => o.planliGider + o.odenmemis > 0);
    const katlar = Object.entries(s.kat).sort((a, b) => b[1] - a[1]);
    const planli = !gelecek && (s.planliGelir || s.planliGider), net = gelecek ? s.tahmini : s.net;
    const yy = D.ayar.sonYedek, yedekGun = yy ? V.fark(yy, gun) : 999;
    return `<div class="ust"><h1>Özet</h1>${aySecici()}</div>${kisiSecici()}
    ${D.kayitlar.length + D.planlar.length >= 10 && yedekGun > 30 ? `<section class="blok uyari"><span>${yy ? `Son yedeğin ${yedekGun} gün önce.` : "Henüz yedek almadın."} Telefon değişirse kayıtların kaybolur.</span><button class="kucuk" data-a="yedek">Yedekle</button></section>` : ""}
    <section class="blok"><p class="soluk">${gelecek ? "Tahmini net" : "Net"}</p><p class="net para ${net < 0 ? "gider" : ""}">${tl(net)}</p>
      ${planli ? `<p class="soluk">Planlı ödeme ve gelirlerle ay sonu tahmini: <span class="para">${tl(s.tahmini)}</span></p>` : ""}
      <div class="ikili"><div><span class="soluk">Gelir</span><b>${para(s.gelir, "gelir")}</b>${s.planliGelir ? `<span class="soluk">${tl(s.planliGelir)} bekleniyor</span>` : ""}</div>
      <div><span class="soluk">Gider</span><b>${para(s.gider, "gider")}</b>${s.odenmemis ? `<span class="soluk">${tl(s.odenmemis)} ödenmedi</span><br>` : ""}${s.planliGider ? `<span class="soluk">${tl(s.planliGider)} planlı</span>` : ""}</div></div>
      <button class="dugme ikinci ust-bosluk" data-a="ay-git" data-ay="${G.ay}">${AYLAR[+G.ay.slice(5) - 1]} ödemelerini işaretle</button></section>
    <section class="blok"><h2>Yaklaşan ödemeler</h2>${y.length ? (G.hepsiAcik ? y : y.slice(0, 5)).map(yaklasanSatir).join("") + (y.length > 5 ? `<button class="dugme ikinci" data-a="hepsi">${G.hepsiAcik ? "Daha az göster" : `Tümünü göster (${y.length})`}</button>` : "") : `<p class="soluk">Önümüzdeki ${D.ayar.yaklasan} günde ödeme yok.</p>`}</section>
    ${aylar.length ? `<section class="blok"><h2>Gelecek ayların ödemeleri</h2>${aylar.map(([a, o]) => `<button class="satir ince" data-a="ay-git" data-ay="${a}"><span class="orta"><span>${ayAdi(a)}</span></span><span class="sag">${para(o.planliGider + o.odenmemis)}</span></button>`).join("")}</section>` : ""}
    ${yontemBlok(d)}
    <section class="blok"><h2>Nereye gitti?</h2>${katlar.length ? katlar.map(([id, t]) => {
      const k = kat(id), yuzde = Math.round((t / s.gider) * 100), b = D.ayar.kisi ? 0 : k.butce, asti = b && t > b;   // bütçe herkesin toplamı içindir
      return `<button class="satir" data-a="kat-git" data-id="${esc(id)}">${simge(k.simge)}<span class="orta"><span>${esc(k.ad)}</span><span class="cubuk ${asti ? "asti" : ""}"><i style="width:${Math.min(100, (t / (b || katlar[0][1])) * 100)}%"></i></span>${b ? `<span class="soluk ${asti ? "gecikti" : ""}">${asti ? `Bütçeyi ${tl(t - b)} aştı` : `Bütçeden ${tl(b - t)} kaldı`}</span>` : ""}</span>
        <span class="sag">${para(t)}<small>%${yuzde}</small></span></button>`;
    }).join("") : '<p class="soluk">Bu ay gider yok.</p>'}</section>`;
  }

  function yontemBlok(d) {
    const l = V.yontemler(d, G.ay);
    if (!l.length) return "";
    return `<section class="blok"><h2>Nasıl ödendi?</h2>${l.map((x) => {
      const k = V.kartMi(x.yontem) && kart(x.yontem.slice(5)), alt = [x.tek && x.taksitli ? `Tek çekim ${tl(x.tek)}` : "", x.taksitli ? `Taksit ${tl(x.taksitli)}` : "", x.belirsiz ? `Ayrıntısı girilmemiş ${tl(x.belirsiz)}` : ""].filter(Boolean).join(" · ");
      const ic = `${simge(V.kartMi(x.yontem) ? "💳" : x.yontem === "nakit" ? "💵" : "🏦")}<span class="orta"><span>${esc(yontemAdi(x.yontem))}</span>${V.kartMi(x.yontem) ? `<span class="soluk">${alt || "Tek çekim"}</span>` : ""}</span><span class="sag">${para(x.toplam)}</span>`;
      return k ? `<button class="satir sar" data-a="kart-ozet" data-id="${esc(k.id)}">${ic}</button>` : `<div class="satir">${ic}</div>`;
    }).join("")}</section>`;
  }
  // Aylık ekranda son ödemesi o aya düşen kart ekstreleri.
  function ekstreBlok() {
    if (!["hepsi", "bekliyor", "kartla"].includes(G.tur) || G.kat || G.ara.trim()) return "";
    const l = S().kartlar.map((k) => [k, V.kartDonem(D, k, G.ay, V.bugun())]).filter(([k, e]) => (e.durum !== "eski" && (G.tur !== "bekliyor" || e.durum === "bekliyor") && (!k.detayli || e.toplam || e.kalan)) || (e.durum === "eski" && e.toplam && G.tur !== "bekliyor"));
    if (!l.length) return "";
    return `<h2 class="gun"><span>Kart ekstreleri</span></h2><div class="blok">${l.map(([k, e]) => `<div class="satir sar">${simge("💳")}<button class="ic" data-a="kart-ozet" data-id="${esc(k.id)}" data-ay="${G.ay}"><span class="orta"><span>${esc(k.ad)}</span><span class="soluk">Son ödeme ${tarih(e.sonOdeme)}${kisiEtiketi(k.kisi) ? " · " + esc(kisiEtiketi(k.kisi)) : ""}</span></span>
      <span class="sag">${k.detayli ? para(e.kalan || e.toplam) : ""}<small class="${e.durum === "bekliyor" && e.sonOdeme < V.bugun() ? "gecikti" : ""}">${EKSTRE[e.durum]}</small></span></button>${e.durum === "bekliyor" ? `<button class="kucuk" data-a="kart-ode" data-id="${esc(k.id)}" aria-label="${esc(k.ad)} ekstresini öde">Öde</button>` : ""}</div>`).join("")}
      <p class="soluk alt-not">Kart harcamaları yapıldıkça gidere yazılır; ekstre yukarıdaki toplama ayrıca eklenmez.</p></div>`;
  }
  const EKSTRE = { acik: "Henüz kesilmedi", bekliyor: "Ödenecek", odendi: "Ödendi", eski: "Geçmiş ekstre" };

  function yaklasanSatir(x) {
    const f = V.fark(V.bugun(), x.tarih);
    const ne = f < 0 ? `<span class="soluk gecikti">${-f} gün gecikti</span>` : `<span class="soluk ${f <= 3 ? "etiket" : ""}">${f === 0 ? "Bugün" : f === 1 ? "Yarın" : `${kisaTarih(x.tarih)}, ${f} gün`}${x.oto ? ", otomatik" : ""}</span>`, kim = kisiEtiketi(x.kisi);
    const dugme = x.cins === "bilgi" || x.oto ? "" : x.cins === "kart" ? `<button class="kucuk" data-a="kart-ode" data-id="${esc(x.id)}">Öde</button>`
      : `<button class="kucuk" data-a="isaretle" data-c="${x.cins}" data-id="${esc(x.id)}" data-s="${x.sira ?? ""}" aria-label="${esc(x.ad)} ödendi olarak işaretle">Ödendi</button>`;
    return `<div class="satir sar">${simge(kat(x.kat).simge)}<span class="orta"><span>${esc(x.ad || kat(x.kat).ad)}</span><span>${ne}${kim ? `<span class="soluk"> · ${esc(kim)}</span>` : ""}</span></span>
      <span class="sag yigin">${x.tutar ? para(x.tutar) : ""}${dugme}</span></div>`;
  }

  function ekranHareket() {
    const turler = [["hepsi", "Hepsi"], ["bekliyor", "Ödenmemiş"], ["odendi", "Ödenmiş"], ["kartla", "Kartla"], ["gelir", "Gelir"]];
    const l = ayKayitlari().filter((r) => r.tur !== "gelir" && V.giderMi(D, r)), top = (x) => x.reduce((t, r) => t + r.tutar, 0);
    const odenen = l.filter((r) => r.durum === "odendi"), kalan = l.filter((r) => r.durum !== "odendi"), to = top(odenen), tk = top(kalan);
    return `<div class="ust"><h1>Aylık</h1>${aySecici()}</div>${kisiSecici()}
      <section class="blok"><div class="ikili ilk"><div><span class="soluk">Kalan</span><b class="buyuk">${para(tk)}</b><span class="soluk">${kalan.length} ödeme</span></div>
        <div><span class="soluk">Ödenen</span><b class="buyuk">${para(to, "gelir")}</b><span class="soluk">${odenen.length} ödeme</span></div></div>
        ${l.length ? `<span class="cubuk"><i style="width:${to + tk ? (to / (to + tk)) * 100 : 0}%"></i></span>` : ""}
        <button class="dugme ikinci ust-bosluk" data-a="ay-sec">Geçmiş ve gelecek aylar</button></section>
      <input class="ara" type="search" placeholder="Bu ayda ara" aria-label="Bu ayda ara" value="${esc(G.ara)}">
      <div class="kaydir">${turler.map(([k, a]) => `<button class="cip" data-a="tur" data-t="${k}" aria-pressed="${G.tur === k}">${a}</button>`).join("")}
      ${G.kat ? `<button class="cip" data-a="kat-temizle" aria-pressed="true" aria-label="${esc(kat(G.kat).ad)} süzgecini kaldır">${esc(kat(G.kat).ad)} ✕</button>` : ""}</div>
      <div id="liste">${hareketListe()}</div>`;
  }
  const ayKayitlari = () => { const d = S(); return [...d.kayitlar.filter((r) => r.tarih.slice(0, 7) === G.ay), ...V.planli(d, G.ay)]; };
  function hareketListe() {
    const q = G.ara.trim().toLocaleLowerCase("tr"), sirala = (l) => l.sort((a, b) => (a.tarih < b.tarih ? -1 : a.tarih > b.tarih ? 1 : 0));
    const uyar = (r) => (G.tur !== "kartla" || (r.tur === "gider" && V.kartMi(r.yontem))) && (!G.kat || (r.tur === "kart" ? "kart" : r.kat) === G.kat)
      && (!q || [r.aciklama, r.tip, r.not, kat(r.kat).ad, yontemAdi(r.yontem)].join(" ").toLocaleLowerCase("tr").includes(q));
    const l = sirala(ayKayitlari().filter(uyar)), acik = (k) => G.tur === "hepsi" || G.tur === k || (G.tur === "kartla" && k !== "gelir");
    const toplam = (x) => tl(x.reduce((t, r) => t + (r.tur === "gelir" || V.giderMi(D, r) ? r.tutar : 0), 0));
    const bolum = (ad, x) => (x.length ? `<h2 class="gun"><span>${ad}</span><span class="para">${toplam(x)}</span></h2><div class="blok">${x.map(hareketSatir).join("")}</div>` : "");
    const eski = G.ay === V.bugun().slice(0, 7) && acik("bekliyor") ? sirala(S().kayitlar.filter((r) => r.tur !== "gelir" && r.durum === "bekliyor" && r.tarih.slice(0, 7) < G.ay && uyar(r))) : [];
    const ic = (acik("bekliyor") ? bolum("Ödenecekler", l.filter((r) => r.tur !== "gelir" && r.durum !== "odendi")) : "")
      + (eski.length ? `<button class="gun" data-a="eski" aria-expanded="${G.eskiAcik}"><span>${G.eskiAcik ? "▾" : "▸"} Önceki aylardan ödenmemiş (${eski.length})</span><span class="para">${toplam(eski)}</span></button>${G.eskiAcik ? `<div class="blok">${eski.map(hareketSatir).join("")}</div>` : ""}` : "")
      + ekstreBlok()
      + (acik("odendi") ? bolum("Ödenenler", l.filter((r) => r.tur !== "gelir" && r.durum === "odendi")) : "")
      + (acik("gelir") ? bolum("Gelirler", l.filter((r) => r.tur === "gelir")) : "");
    return ic || '<div class="blok bos">Bu seçimde kayıt yok.</div>';
  }
  function hareketSatir(r) {
    const k = kat(r.kat), ad = r.aciklama || r.tip || k.ad, planli = r.durum === "planli", odendi = r.durum === "odendi";
    const oto = planli && V.otoMu(D.planlar.find((p) => p.id === r.id));
    // Kartla yapılan harcama ve kart borcu ödemesi zaten ödenmiştir, işaretlenmez.
    const kutu = r.tur === "gider" && !V.kartMi(r.yontem) && !oto;
    const alt = [k.ad, r.tip, V.kartMi(r.yontem) || r.yontem === "nakit" ? yontemAdi(r.yontem) : "", cekim(r), kisiEtiketi(r.kisi), r.not, r.odeme && odendi ? `${kisaTarih(r.odeme)} işaretlendi` : ""].filter((x) => x && x !== ad).map(esc).join(" · ");
    const durum = oto ? "<small>Otomatik</small>" : planli && r.tur === "gelir" ? "<small>Bekleniyor</small>" : !odendi && r.tarih < V.bugun() ? '<small class="gecikti">Gecikti</small>'
      : r.tur === "kart" && !V.giderMi(D, r) ? "<small>Borç ödemesi</small>" : "";
    const isaretle = `<button class="kutu" role="checkbox" aria-checked="${odendi}" data-a="isaretle" data-c="${planli ? "plan" : "kayit"}" data-id="${esc(r.id)}" data-s="${r.sira ?? ""}" aria-label="${esc(ad)} ödendi"><span>${odendi ? "✓" : ""}</span></button>`;
    return `<div class="satir sar">${kutu ? isaretle : simge(k.simge)}<button class="ic" data-a="${planli ? "plan" : "kayit"}" data-id="${esc(r.id)}"><span class="orta"><span>${esc(ad)}</span><span class="soluk">${tarih(r.tarih)} · ${alt}</span></span>
      <span class="sag">${r.tutar || odendi ? para(r.tutar, r.tur === "gelir" ? "gelir" : "") : "<small>Tutar girilecek</small>"}${durum}</span></button></div>`;
  }

  const cekim = (r) => { if (r.tur !== "gider" || !V.kartMi(r.yontem) || r.plan || r.ekstre) return ""; const t = V.taksitBilgi(D, r); return t ? `Taksit ${t.no}/${t.say}` : "Tek çekim"; };

  const PLAN = {
    abonelik: { ad: "Abonelikler", tek: "Abonelik", simge: "🔁", kat: "abonelik", bos: "Dizi, müzik, spor salonu gibi düzenli ödemelerin." },
    sabit: { ad: "Sabit giderler", tek: "Sabit gider", simge: "🏠", kat: "ev", bos: "Kira, aidat, fatura gibi her dönem tekrarlananlar." },
    kredi: { ad: "Krediler ve taksitler", tek: "Kredi veya taksit", simge: "🏦", kat: "kredi", bos: "Banka kredisi, kurs gibi taksit sayısı belli olan ödemelerin." },
    gelir: { ad: "Düzenli gelirler", tek: "Düzenli gelir", simge: "💼", kat: "maas", bos: "Maaş, kira geliri gibi düzenli gelirlerin." },
    avans: { ad: "Nakit avanslar", tek: "Nakit avans", simge: "💸", kat: "avans", bos: "Geri ödeme tarihi olan nakit avansların." },
  };
  function sonraki(p) { return V.olaylar(p, V.ayEkle(V.bugun(), 13))[0]; }
  function planSatir(p) {
    const s = sonraki(p), per = V.PERIYOT[p.periyot];
    let alt = p.durduruldu ? "Durduruldu" : s ? `Sıradaki: ${gunAdi(s.tarih)}` : "Tamamlandı", cubuk = "", kim = kisiEtiketi(p.kisi), sag = p.periyot === "tek" ? "" : per.ad;
    if (p.tur === "kredi") {
      const k = V.krediDurum(D, p, V.bugun());
      alt = p.durduruldu ? "Durduruldu" : k.kalan ? `${k.kalan} taksit kaldı, son: ${tarih(k.bitis)}` : "Bitti";
      cubuk = `<span class="cubuk"><i style="width:${(k.odenen / p.taksit) * 100}%"></i></span>`;
    }
    if (p.tur === "abonelik" && p.eski && p.tutar > p.eski.tutar) alt += ` · %${Math.round((p.tutar / p.eski.tutar - 1) * 100)} zam (önce ${tl(p.eski.tutar)})`;
    if (p.degisken) sag = "Değişken";
    return `<button class="satir sar" data-a="plan" data-id="${esc(p.id)}">${simge(kat(p.kat).simge)}<span class="orta"><span>${esc(p.ad)}</span><span class="soluk">${alt}${kim ? ` · ${esc(kim)}` : ""}</span>${cubuk}</span>
      <span class="sag">${p.degisken && !p.tutar ? "" : para(p.program ? V.planTutar(p, s ? s.i : p.taksit - 1) : p.tutar)}<small>${p.program ? "Değişken" : sag}</small></span></button>`;
  }
  function ekranPlanlar() {
    const bolum = (tur) => {
      const b = PLAN[tur], l = S().planlar.filter((p) => p.tur === tur), a = l.filter((p) => !p.durduruldu && sonraki(p));
      const ay = a.reduce((t, p) => t + V.aylikKarsilik(p), 0);
      const top = tur === "kredi" ? (() => { const t = l.reduce((x, p) => x + V.krediDurum(D, p, V.bugun()).kalanTutar, 0); return t ? `Kalan toplam ${tl(t)}` : ""; })()
        : tur === "avans" || !ay ? "" : `Ayda ${tl(ay)}, yılda ${tl(a.reduce((t, p) => t + Math.round(p.tutar * V.PERIYOT[p.periyot].aylik * 12), 0))}`;
      return `<section class="blok"><div class="baslik"><h2>${b.ad}</h2><button class="kucuk" data-a="${V.HAZIR[tur] ? "hazir" : "plan"}" data-t="${tur}" aria-label="${b.tek} ekle">Ekle</button></div>
        ${top ? `<p class="soluk">${top}</p>` : ""}${l.length ? l.map(planSatir).join("") : `<p class="soluk">${b.bos}</p>`}</section>`;
    };
    const kartlar = `<section class="blok"><div class="baslik"><h2>Kredi kartları</h2><button class="kucuk" data-a="hazir" data-t="kart" aria-label="Kredi kartı ekle">Ekle</button></div>
      ${S().kartlar.length ? S().kartlar.map((k) => {
        const s = V.kartDurum(D, k, V.bugun());
        return `<div class="satir sar">${simge("💳")}<button class="orta" data-a="kart-ozet" data-id="${esc(k.id)}"><span>${esc(k.ad)}</span>
          <span class="soluk">Kesim ${kisaTarih(s.sonrakiKesim)} · Son ödeme ${kisaTarih(V.kartDonem(D, k, V.acikDonem(k, V.bugun()), V.bugun()).sonOdeme)}${k.detayli && k.limit ? ` · Kullanılabilir ${tl(k.limit - s.kullanilan)}` : ""}</span></button>
          ${k.detayli ? `<span class="sag">${para(s.borc)}<small>güncel borç</small></span>` : ""}<button class="kucuk" data-a="kart-ode" data-id="${esc(k.id)}" aria-label="${esc(k.ad)} borcunu öde">Öde</button></div>`;
      }).join("") : '<p class="soluk">Kartını bir kez tanımla; harcamaların doğru ekstreye yazılsın, son ödeme gününü hatırlatalım.</p>'}</section>`;
    return `<div class="ust"><h1>Planlar</h1></div>${kisiSecici()}${bolum("abonelik")}${bolum("sabit")}${kartlar}${["kredi", "gelir", "avans"].map(bolum).join("")}`;
  }

  function ekranAyar() {
    const l = (tur) => D.kategoriler.filter((k) => k.tur === tur).map((k) => `<button class="satir" data-a="kategori" data-id="${esc(k.id)}">${simge(k.simge)}
      <span class="orta"><span>${esc(k.ad)}</span><span class="soluk">${k.gizli ? "Gizli" : esc(k.tipler.join(", ")) || "Tip yok"}</span></span>${k.butce ? `<span class="sag">${para(k.butce)}<small>aylık bütçe</small></span>` : ""}</button>`).join("");
    return `<div class="ust"><h1>Ayarlar</h1></div>
      ${yazilabilir ? "" : '<p class="hata">Bu tarayıcı veriyi saklayamıyor. Sayfa kapanınca kayıtlar kaybolur; yedek indir.</p>'}
      <section class="blok"><h2>Görünüm</h2><div class="bolum">${[["oto", "Otomatik"], ["acik", "Açık"], ["koyu", "Koyu"]].map(([k, a]) =>
        `<label class="cip"><input type="radio" name="tema" value="${k}" ${D.ayar.tema === k ? "checked" : ""}><span>${a}</span></label>`).join("")}</div></section>
      <section class="blok"><h2>Verilerin</h2><p class="soluk">${window.Cihaz ? "Kayıtlar yalnızca bu telefonda durur." : "Kayıtlar yalnızca bu cihazdaki bu tarayıcıda durur."} Düzenli olarak yedek indir.</p>
        <div class="dugmeler"><button class="dugme" data-a="yedek">Yedek indir</button><button class="dugme ikinci" data-a="yukle">Yedekten yükle</button>
        <button class="dugme ikinci" data-a="csv">Excel için CSV indir</button><button class="dugme sil" data-a="sifirla">Tüm verileri sil</button></div>
        <input type="file" id="dosya" accept=".json,application/json" hidden></section>
      ${window.Cihaz ? `<section class="blok"><h2>Ödeme hatırlatması</h2><label class="anahtar"><input type="checkbox" id="bildirim-ac" ${D.ayar.bildirim ? "checked" : ""}><span>Bildirim gönder<small>Ödemeden bir gün önce saat 10.00 civarında. Tutar yazılmaz.</small></span></label></section>` : `<section class="blok"><h2>Ödeme hatırlatması</h2><p class="soluk">Gelecek 12 ayın ödeme günlerini telefonunun takvimine ekler, bir gün önce saat 09.00'da uyarır. Tutarlar yazılmaz. Planların değişince yeniden aktar.</p>
        <div class="dugmeler"><button class="dugme ikinci" data-a="takvim">Takvime aktar</button></div></section>`}
      <section class="blok"><div class="baslik"><h2>Kişiler</h2><button class="kucuk" data-a="kisi" aria-label="Kişi ekle">Ekle</button></div>
        ${D.kisiler.length ? D.kisiler.map((k) => `<button class="satir ince" data-a="kisi" data-id="${esc(k.id)}"><span class="orta"><span>${esc(k.ad)}</span></span></button>`).join("") : '<p class="soluk">Birden çok kişiyi ayrı izlemek için ekle.</p>'}</section>
      <section class="blok"><div class="baslik"><h2>Gider kategorileri ve tipleri</h2><button class="kucuk" data-a="kategori" data-t="gider" aria-label="Gider kategorisi ekle">Ekle</button></div>${l("gider")}</section>
      <section class="blok"><div class="baslik"><h2>Gelir kategorileri ve tipleri</h2><button class="kucuk" data-a="kategori" data-t="gelir" aria-label="Gelir kategorisi ekle">Ekle</button></div>${l("gelir")}</section>`;
  }

  const IKON = {
    ozet: '<path d="M4 11.5 12 5l8 6.5V20H4zM10 20v-5h4v5"/>', hareket: '<path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/>',
    planlar: '<path d="M4 6h16v14H4zM4 10h16M8 3v4M16 3v4"/>', ayar: '<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>',
  };
  function ciz() {
    const kok = document.documentElement;
    if (D.ayar.tema === "oto") delete kok.dataset.tema; else kok.dataset.tema = D.ayar.tema;
    $("#ekran").innerHTML = { ozet: ekranOzet, hareket: ekranHareket, planlar: ekranPlanlar, ayar: ekranAyar }[G.ekran]();
    const m = (e, ad) => `<button data-a="ekran" data-e="${e}" ${G.ekran === e ? 'aria-current="page"' : ""}><svg viewBox="0 0 24 24" aria-hidden="true">${IKON[e]}</svg>${ad}</button>`;
    $("#menu").innerHTML = `<div>${m("ozet", "Özet")}${m("hareket", "Aylık")}<button class="ekle" data-a="kayit" aria-label="Kayıt ekle"><span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></span></button>${m("planlar", "Planlar")}${m("ayar", "Ayarlar")}</div>`;
  }

  // ---- Form parçaları ----
  const alan = (ad, ic) => `<label class="alan"><span>${ad}</span>${ic}</label>`;
  const metin = (ad, isim, deger, ek = "") => alan(ad, `<input name="${isim}" value="${esc(deger)}" autocomplete="off" ${ek}>`);
  const tutarAlani = (ad, isim, deger, buyuk) => alan(ad, `<input name="${isim}" value="${esc(deger)}" inputmode="decimal" autocomplete="off" placeholder="0" ${buyuk ? 'class="tutar"' : ""}>`);
  const cipler = (ad, isim, secenekler, secili, sinif = "cipler") => `<fieldset class="alan"><legend>${ad}</legend><div class="${sinif}">${secenekler.map(([k, a]) =>
    `<label class="cip"><input type="radio" name="${isim}" value="${esc(k)}" ${String(k) === String(secili ?? "") ? "checked" : ""}><span>${esc(a)}</span></label>`).join("")}</div></fieldset>`;
  const anahtar = (isim, ad, aciklama, acik) => `<label class="anahtar"><input type="checkbox" name="${isim}" ${acik ? "checked" : ""}><span>${ad}<small>${aciklama}</small></span></label>`;
  const katSec = (tur, t) => {
    const l = D.kategoriler.filter((k) => k.tur === tur && (!k.gizli || k.id === t.kat));
    const tipler = kat(t.kat).tipler.slice();
    if (t.tip && !tipler.includes(t.tip)) tipler.push(t.tip);
    return cipler("Kategori", "kat", l.map((k) => [k.id, `${k.simge} ${k.ad}`]), t.kat)
      + (tipler.length ? cipler("Tip (isteğe bağlı)", "tip", [["", "Belirtme"], ...tipler.map((x) => [x, x])], t.tip || "") : "");
  };
  // Önce nakit/banka/kart, kart seçilirse hangi kart. "yol" yalnızca ekrandaki seçimdir, kaydedilmez.
  const secilirKartlar = (y) => D.kartlar.filter((k) => k.detayli || "kart:" + k.id === y);
  const yontemSec = (y) => {
    const k = V.kartMi(y), l = secilirKartlar(y);
    return cipler("Nasıl ödeniyor?", "yol", [["nakit", "Nakit"], ["banka", "Banka"], ["kart", "Kredi kartı"]], k ? "kart" : y, "bolum")
      + (!k ? "" : (l.length ? cipler("Hangi kart?", "yontem", l.map((x) => ["kart:" + x.id, "💳 " + x.ad]), y) : "")
        + `<div class="alan"><button type="button" class="kucuk" data-a="kart-tanimla">${l.length ? "Başka kart tanımla" : "Kredi kartını tanımla"}</button></div>`);
  };
  const yontemOku = (y) => { iste(!V.kartMi(y) || kart(y.slice(5)), "Hangi kartla ödendiğini seç ya da kartını tanımla."); return y; };
  const suregelenNotu = (t) => {
    const no = Number(t.no), n = Number(t.say), k = V.kurus(t.tutar);
    if (!k || !t.no || !t.say || !Number.isInteger(no) || !Number.isInteger(n) || no < 1 || no > n || n > 60) return "Kalan taksitler sonraki ekstrelere kendiliğinden yazılır.";
    return n === no ? "Bu son taksit." : `Bundan sonra ${n - no} taksit, ${tl(k * (n - no))} kalıyor. Son: ${ayAdi(V.ayEkle(t.ay + "-01", n - no).slice(0, 7))} ekstresi.`;
  };
  const taksitNotu = (t) => {
    const n = Number(t.taksit), k = V.kurus(t.tutar);
    return k && Number.isInteger(n) && n > 1 && n <= 60 && V.tarihMi(t.tarih) ? `Ayda ${tl(Math.floor(k / n))}, son taksit ${tarih(V.ayEkle(t.tarih, n - 1))}.` : "Toplam tutarı yaz; aylara uygulama böler.";
  };
  const kisiSec = (k) => (D.kisiler.length ? cipler("Kimin?", "kisi", D.kisiler.map((x) => [x.id, x.ad]), k) : "");
  const kisiVar = () => D.ayar.kisi || D.ayar.sonKisi || (D.kisiler[0] || {}).id || "";
  const formAlt = (sil, ek = "", sonra = "") => `<p class="hata" role="alert" hidden></p>${ek || sil ? `<div class="dugmeler">${ek}${sil ? `<button type="button" class="dugme sil" data-a="${sil}">Sil</button>` : ""}</div>` : ""}<div class="sabit ${sonra ? "cift" : ""}"><button class="dugme">Kaydet</button>${sonra ? `<button class="dugme ikinci" data-sonra="1">${sonra}</button>` : ""}</div>`;

  // ---- Form çizimi: taslak + çizici. Seçim değişince form yeniden çizilir. ----
  function formAc(t) { taslak = t; formCiz(); if (!sayfa.open) sayfa.showModal(); sayfa.scrollTop = 0; const o = $("[data-odak]", sayfa); if (o && t.yeni) o.focus(); }
  function formCiz() {
    const f = FORMLAR[taslak.form], konum = sayfa.scrollTop, o = document.activeElement;
    const odak = sayfa.contains(o) && o.name ? [o.name, o.type === "radio" ? o.value : null] : null;
    sayfa.setAttribute("aria-label", f.baslik(taslak));
    sayfa.innerHTML = `<form novalidate><div class="sayfa-ust"><h1>${f.baslik(taslak)}</h1><button type="button" class="yuvar" data-a="kapat" aria-label="Kapat">✕</button></div>${f.ciz(taslak)}</form>`;
    sayfa.scrollTop = konum;
    if (odak) { const h = [...sayfa.querySelectorAll("[name]")].find((x) => x.name === odak[0] && (odak[1] === null || x.value === odak[1])); if (h) h.focus({ preventScroll: true }); }
  }
  function formOku() {
    for (const e of sayfa.querySelectorAll("[name]")) {
      if (e.type === "checkbox") taslak[e.name] = e.checked;
      else if (e.type !== "radio" || e.checked) taslak[e.name] = e.value;
    }
  }
  class Hata extends Error {}
  const iste = (kosul, mesaj) => { if (!kosul) throw new Hata(mesaj); };
  const tutarOku = (v, ad = "Tutar") => { const k = V.kurus(v); iste(k > 0 && k < 1e13, `${ad} alanına geçerli bir tutar yaz, örneğin 1.250,50.`); return k; };
  const tutarBos = (v, ad) => (String(v || "").trim() ? (V.kurus(v) === 0 ? 0 : tutarOku(v, ad)) : 0);
  const sayiOku = (v, alt, ust, ad) => { const n = Number(v); iste(Number.isInteger(n) && n >= alt && n <= ust, `${ad} ${alt} ile ${ust} arasında olmalı.`); return n; };
  const tarihOku = (v, ad = "Tarih") => { iste(V.tarihMi(v), `${ad} alanını doldur.`); return v; };

  const FORMLAR = {
    kayit: {
      baslik: (t) => (t.id ? "Kaydı düzenle" : "Yeni kayıt"),
      ciz: (t) => {
        const b = V.bugun(), dun = V.gunEkle(b, -1), g = t.tur === "gider";
        const sk = t.id || !g ? [] : V.sik(S(), b);
        return (t.bilgi ? `<p class="gelir" role="status">✓ ${esc(t.bilgi)}</p>` : "")
          + cipler("Tür", "tur", [["gider", "Gider"], ["gelir", "Gelir"]], t.tur, "bolum")
          + (sk.length ? `<div class="alan"><span>Sık girdiklerin</span><div class="cipler">${sk.map((r) => `<button type="button" class="cip" data-a="sik" data-id="${esc(r.id)}">${esc(kat(r.kat).simge)} ${esc(r.aciklama || r.tip || kat(r.kat).ad)}</button>`).join("")}</div></div>` : "")
          + tutarAlani("Tutar (₺)", "tutar", t.tutar, true).replace("<input", "<input data-odak")
          + (g ? yontemSec(t.yontem) : "")
          + (g && !t.id && V.kartMi(t.yontem) ? cipler("Tek çekim mi, taksitli mi?", "cekim", [["tek", "Tek çekim"], ["taksitli", "Taksitli"]], t.cekim || "tek", "bolum")
            + (t.cekim === "taksitli" ? `<div class="alan"><span>Taksit sayısı</span><div class="cipler">${[2, 3, 6, 9, 12].map((n) => `<button type="button" class="cip" data-a="taksit-sec" data-n="${n}" aria-pressed="${String(t.taksit) === String(n)}">${n}</button>`).join("")}<input class="dar" name="taksit" value="${esc(t.taksit || "")}" inputmode="numeric" autocomplete="off" aria-label="Taksit sayısı"></div></div><p class="soluk" id="taksit-notu" style="margin-top:8px">${taksitNotu(t)}</p>` : "") : "")
          + (t.id && cekim(t) ? `<p class="soluk" style="margin-top:12px">${cekim(t)}</p>` : "")
          + kisiSec(t.kisi)
          + katSec(t.tur, t)
          + metin("Açıklama (isteğe bağlı)", "aciklama", t.aciklama, 'maxlength="80"')
          + `<div class="alan"><div class="cipler">${[[b, "Bugün"], [dun, "Dün"]].map(([d, a]) => `<button type="button" class="cip" data-a="gun" data-g="${d}" aria-pressed="${t.tarih === d}">${a}</button>`).join("")}</div></div>`
          + metin("Tarih", "tarih", t.tarih, 'type="date"')
          + (g && !V.kartMi(t.yontem) ? anahtar("bekliyor", "Henüz ödenmedi", "Yaklaşan ödemelerde görünür.", t.bekliyor) : "")
          + metin("Not (isteğe bağlı)", "not", t.not, 'maxlength="200"')
          + formAlt(t.id && "kayit-sil", t.grup ? '<button type="button" class="dugme ikinci" data-a="grup-sil">Bu alışverişin tüm taksitlerini sil</button>' : "", t.id ? "" : "Kaydet, yenisini gir");
      },
      kaydet: (t) => {
        iste(D.kategoriler.some((k) => k.id === t.kat && k.tur === t.tur), "Bir kategori seç.");
        const g = t.tur === "gider", kartla = g && V.kartMi(t.yontem);
        const r = { tur: t.tur, tutar: tutarOku(t.tutar), kat: t.kat, tip: t.tip || "", aciklama: t.aciklama.trim(), tarih: tarihOku(t.tarih),
          yontem: g ? yontemOku(t.yontem) : "banka", durum: g && !kartla && t.bekliyor ? "bekliyor" : "odendi", not: t.not.trim(), kisi: t.kisi || "" };
        const n = kartla && !t.id && t.cekim === "taksitli" ? sayiOku(t.taksit, 2, 60, "Taksit sayısı") : 1;
        iste(r.tutar >= n, "Tutar bu kadar taksite bölünemez.");
        degistir(t.id ? "Kayıt güncellendi" : n > 1 ? `${n} taksit eklendi` : "Kayıt eklendi", () => {
          if (t.id) { const x = Object.assign(D.kayitlar.find((y) => y.id === t.id), r); if (r.durum !== "odendi") delete x.odeme; }
          else D.kayitlar.push(...V.taksitlendir(r, n));
          G.ay = r.tarih.slice(0, 7);
        });
      },
    },

    plan: {
      baslik: (t) => (t.id ? `${PLAN[t.tur].tek} düzenle` : `Yeni ${PLAN[t.tur].tek.toLocaleLowerCase("tr")}`),
      ciz: (t) => {
        const pr = t.program;
        const kr = t.tur === "kredi", av = t.tur === "avans", ge = t.tur === "gelir", oncesi = !t.id && V.tarihMi(t.baslangic) && t.baslangic < V.bugun();
        return metin(av ? "Nereden alındı?" : "Ad", "ad", t.ad, `maxlength="60" ${t.hazir ? "" : "data-odak"} placeholder="${{ abonelik: "Örneğin müzik üyeliği", sabit: "Örneğin ev kirası", kredi: "Örneğin ihtiyaç kredisi", gelir: "Örneğin maaş", avans: "Örneğin kart adı" }[t.tur]}"`)
          + kisiSec(t.kisi)
          + (pr ? `<fieldset class="alan"><legend>Kalan taksitler (tarih ve tutar)</legend>${pr.map((x, i) => t.islenen.includes(i) ? "" : `<div class="yanyana taksit"><input type="date" name="pt${i}" value="${esc(t["pt" + i] ?? x.tarih)}" aria-label="${i + 1}. taksit tarihi"><input name="pk${i}" value="${esc(t["pk" + i] ?? girdi(x.tutar))}" inputmode="decimal" autocomplete="off" aria-label="${i + 1}. taksit tutarı"></div>`).join("")}</fieldset>`
            : av && !t.id ? `<div class="yanyana">${tutarAlani("Alınan tutar (₺)", "tutar", t.tutar)}${tutarAlani("Faiz ve komisyon (₺)", "komisyon", t.komisyon)}</div>`
            : tutarAlani(kr ? "Aylık taksit (₺)" : av ? "Geri ödenecek toplam (₺)" : t.degisken && !V.kartMi(t.yontem) ? "Tahmini tutar (₺, boş kalabilir)" : "Tutar (₺)", "tutar", t.tutar, true).replace("<input", t.hazir ? "<input data-odak" : "<input"))
          + ((t.tur === "sabit" || t.tur === "abonelik") && !V.kartMi(t.yontem) ? anahtar("degisken", "Tutarı her dönem değişiyor", "Fatura gibi. Ödendi işaretlerken gerçek tutarı sorar.", t.degisken) : "")
          + (kr || av ? "" : cipler("Ne sıklıkla?", "periyot", ["ay", "yil", "uc", "hafta"].map((k) => [k, V.PERIYOT[k].ad]), t.periyot))
          + (pr ? "" : metin(kr ? "İlk taksit tarihi" : av ? "Geri ödeme tarihi" : t.tur === "abonelik" ? "Ödeme günü (ilk veya sıradaki)" : "Başlangıç tarihi", "baslangic", t.baslangic, 'type="date"'))
          + (oncesi && !av ? anahtar("gecmis", "Geçmiş dönemleri de kaydet", ge ? "Başlangıçtan bugüne her dönem için gelir eklenir." : "Başlangıçtan bugüne her dönem ödenmiş gider olarak eklenir.", t.gecmis) : "")
          + (kr && !pr ? metin("Toplam taksit sayısı", "taksit", t.taksit, 'inputmode="numeric"') : "")
          + (av ? "" : katSec(ge ? "gelir" : "gider", t))
          + (ge ? "" : yontemSec(t.yontem))
          + (ge || t.degisken || V.kartMi(t.yontem) ? "" : anahtar("otomatik", "Otomatik ödeniyor", "Günü gelince kendiliğinden ödendi sayılır.", t.otomatik))
          + (kr || av ? "" : metin("Bitiş tarihi (isteğe bağlı)", "bitis", t.bitis, 'type="date"'))
          + (t.id ? '<p class="soluk" style="margin-top:16px">Değişiklikler gelecek ödemelere yansır, geçmiş kayıtlar aynı kalır.</p>' : "")
          + formAlt(t.id && "plan-sil", t.id && !av ? `<button type="button" class="dugme ikinci" data-a="plan-durdur">${t.durduruldu ? "Devam ettir" : "Durdur"}</button>` : "", !t.id && V.HAZIR[t.tur] ? "Kaydet, sıradakini ekle" : "");
      },
      kaydet: (t) => {
        const kr = t.tur === "kredi", av = t.tur === "avans", gun = V.bugun();
        iste(t.ad.trim(), "Bir ad yaz.");
        const dg = !!t.degisken && !kr && !av && t.tur !== "gelir" && !V.kartMi(t.yontem);
        const p = { ad: t.ad.trim(), degisken: dg, kisi: t.kisi || "", tutar: (dg ? tutarBos(t.tutar, "Tutar") : tutarOku(t.tutar)) + (av && !t.id ? tutarBos(t.komisyon, "Faiz ve komisyon") : 0), periyot: t.periyot, baslangic: tarihOku(t.baslangic),
          kat: t.kat, tip: t.tip || "", yontem: yontemOku(t.yontem), otomatik: !!t.otomatik && !dg, bitis: kr || av ? "" : t.bitis || "" };
        if (t.program) p.program = t.program.map((x, i) => (t.islenen.includes(i) ? x : { tarih: tarihOku(t["pt" + i], `${i + 1}. taksit tarihi`), tutar: tutarOku(t["pk" + i], `${i + 1}. taksit tutarı`) }));
        else if (kr) p.taksit = sayiOku(t.taksit, 1, 600, "Taksit sayısı");
        iste(!p.bitis || (V.tarihMi(p.bitis) && p.bitis >= p.baslangic), "Bitiş tarihi başlangıçtan önce olamaz.");
        iste(D.kategoriler.some((k) => k.id === p.kat && k.tur === (t.tur === "gelir" ? "gelir" : "gider")), "Bir kategori seç.");
        degistir(t.id ? "Plan güncellendi" : `${PLAN[t.tur].tek} eklendi`, () => {
          if (t.id) return V.planGuncelle(D, D.planlar.find((x) => x.id === t.id), p, gun);
          const y = { id: V.kimlik(), tur: t.tur, durduruldu: false, islenen: [], ...p, itibaren: av || p.baslangic >= gun || t.gecmis ? p.baslangic : gun };
          D.planlar.push(y);
          // Geçmiş dönemler ödenmiş sayılır; bugünkü ödeme kendi kuralıyla işlenir.
          if (t.gecmis && !av) for (const o of V.olaylar(y, V.gunEkle(gun, -1))) V.planOde(D, y.id, o.i);
        });
      },
    },

    kart: {
      baslik: (t) => (t.id ? "Kartı düzenle" : "Yeni kredi kartı"),
      ciz: (t) => metin("Kart adı", "ad", t.ad, `maxlength="40" ${t.hazir ? "" : "data-odak"}`) + kisiSec(t.kisi) + metin("Banka (isteğe bağlı)", "banka", t.banka, 'maxlength="40"')
        + `<div class="yanyana">${metin("Hesap kesim günü", "kesim", t.kesim, `inputmode="numeric" placeholder="1-31" ${t.hazir ? "data-odak" : ""}`)}${metin("Son ödeme günü", "odeme", t.odeme, 'inputmode="numeric" placeholder="1-31"')}</div>`
        + `<div class="yanyana">${tutarAlani("Limit (₺)", "limit", t.limit)}${tutarAlani("Şu anki borç (₺)", "devir", t.devir)}</div>`.replace("Şu anki borç", t.id ? "Açılış borcu" : "Şu anki borç")
        + anahtar("detayli", "Harcamaları tek tek gireceğim", "Kapalıysa yalnızca ödediğin ekstre tutarı gider sayılır.", t.detayli)
        + '<p class="soluk" style="margin-top:12px">Günleri ekstrende bulursun: her ayın kaçında kesiliyor, son ödeme ayın kaçı. Kart numarası gerekmez, yazma.</p>'
        + formAlt(t.id && "kart-sil", "", t.id || t.donus ? "" : "Kaydet, sıradakini ekle"),
      kaydet: (t) => {
        iste(t.ad.trim(), "Kart adını yaz.");
        const k = { ad: t.ad.trim(), kisi: t.kisi || "", banka: t.banka.trim(), kesim: sayiOku(t.kesim, 1, 31, "Hesap kesim günü"), odeme: sayiOku(t.odeme, 1, 31, "Son ödeme günü"),
          limit: tutarBos(t.limit, "Limit"), devir: tutarBos(t.devir, "Borç"), detayli: !!t.detayli };
        degistir(t.id ? "Kart güncellendi" : "Kart eklendi", () => { if (t.id) Object.assign(kart(t.id), k); else D.kartlar.push({ id: V.kimlik(), ...k }); });
      },
    },

    kartode: {
      baslik: (t) => (t.id ? "Kart ödemesini düzenle" : `${esc(t.kartAd)} borcunu öde`),
      ciz: (t) => (t.bilgi ? `<p class="soluk">${t.bilgi}</p>` : "") + tutarAlani("Ödenen tutar (₺)", "tutar", t.tutar, true).replace("<input", "<input data-odak") + metin("Tarih", "tarih", t.tarih, 'type="date"')
        + cipler("Nereden ödendi?", "yontem", [["banka", "Banka hesabı"], ["nakit", "Nakit"]], t.yontem)
        + `<p class="soluk" style="margin-top:16px">${t.detayli ? "Harcamalar zaten gider olarak kayıtlı olduğu için bu ödeme gidere tekrar eklenmez." : "Bu tutar gider olarak kaydedilir."}</p>` + formAlt(t.id && "kayit-sil"),
      kaydet: (t) => {
        const r = { tur: "kart", kart: t.kart, kisi: t.kisi || "", detayli: t.detayli, kat: "kart", tip: "", aciklama: `${t.kartAd} ödemesi`, tutar: tutarOku(t.tutar), tarih: tarihOku(t.tarih), yontem: t.yontem, durum: "odendi", not: "" };
        degistir("Kart ödemesi kaydedildi", () => { if (t.id) Object.assign(D.kayitlar.find((x) => x.id === t.id), r); else D.kayitlar.push({ id: V.kimlik(), ...r }); });
      },
    },

    kategori: {
      baslik: (t) => (t.id ? "Kategoriyi düzenle" : `Yeni ${t.tur} kategorisi`),
      ciz: (t) => metin("Kategori adı", "ad", t.ad, 'maxlength="30" data-odak') + metin("Simge (emoji)", "simge", t.simge, 'maxlength="8"')
        + metin("Tipler (virgülle ayır)", "tipler", t.tipler, 'placeholder="Örneğin Elektrik, Su, Doğalgaz"')
        + (t.tur === "gider" ? tutarAlani("Aylık bütçe (₺, isteğe bağlı)", "butce", t.butce) : "")
        + (t.id ? anahtar("gizli", "Seçeneklerde gizle", "Eski kayıtlar kategorisiyle kalır.", t.gizli) : "") + formAlt(t.silinir && "kategori-sil"),
      kaydet: (t) => {
        const ad = t.ad.trim();
        iste(ad, "Kategori adını yaz.");
        iste(!D.kategoriler.some((k) => k.id !== t.id && k.tur === t.tur && k.ad.toLocaleLowerCase("tr") === ad.toLocaleLowerCase("tr")), "Bu adda bir kategori zaten var.");
        const k = { ad, simge: t.simge.trim() || "🏷️", tipler: [...new Set(t.tipler.split(",").map((x) => x.trim()).filter(Boolean))], gizli: !!t.gizli, butce: t.tur === "gider" ? tutarBos(t.butce, "Aylık bütçe") : 0 };
        degistir("Kategori kaydedildi", () => { if (t.id) Object.assign(kat(t.id), k); else D.kategoriler.push({ id: V.kimlik(), tur: t.tur, ...k }); });
      },
    },

    kisi: {
      baslik: (t) => (t.id ? "Kişiyi düzenle" : "Yeni kişi"),
      ciz: (t) => metin("Ad", "ad", t.ad, 'maxlength="20" data-odak') + formAlt(t.id && "kisi-sil"),
      kaydet: (t) => {
        const ad = t.ad.trim();
        iste(ad, "Bir ad yaz.");
        iste(!D.kisiler.some((k) => k.id !== t.id && k.ad.toLocaleLowerCase("tr") === ad.toLocaleLowerCase("tr")), "Bu adda biri zaten var.");
        degistir("Kişi kaydedildi", () => {
          if (t.id) { D.kisiler.find((k) => k.id === t.id).ad = ad; return; }
          const id = V.kimlik(), ilk = !D.kisiler.length;
          D.kisiler.push({ id, ad });
          // İlk eklenen kişi, o ana kadarki kayıtların sahibi olur.
          if (ilk) for (const x of [...D.kayitlar, ...D.planlar, ...D.kartlar]) x.kisi = id;
        });
      },
    },

    kartozet: {
      baslik: (t) => esc(kart(t.id).ad),
      ciz: (t) => {
        const k = kart(t.id), gun = V.bugun(), e = V.kartDonem(D, k, t.ay, gun), s = V.kartDurum(D, k, gun);
        const ileri = D.kayitlar.filter((r) => r.yontem === "kart:" + k.id && r.grup && r.tarih > e.kesim).reduce((x, r) => x + r.tutar, 0);
        return `<div class="ay orta-hiza"><button type="button" class="yuvar" data-a="donem" data-n="-1" aria-label="Önceki ekstre">‹</button><strong class="ay-ad">${ayAdi(t.ay)} ekstresi</strong><button type="button" class="yuvar" data-a="donem" data-n="1" aria-label="Sonraki ekstre">›</button></div>
          ${k.detayli ? `<p class="net para">${tl(e.toplam)}</p>` : ""}<p class="soluk">${kisaTarih(e.bas)} – ${kisaTarih(e.kesim)} harcamaları · ${EKSTRE[e.durum]}</p>
          <div class="ikili"><div><span class="soluk">Tek çekim</span><b>${para(e.tek)}</b></div><div><span class="soluk">Taksitler</span><b>${para(e.taksitli)}</b></div>
          <div><span class="soluk">Hesap kesim</span><b>${tarih(e.kesim)}</b></div><div><span class="soluk">Son ödeme</span><b>${tarih(e.sonOdeme)}</b></div>
          ${ileri ? `<div><span class="soluk">Sonraki aylara kalan taksit</span><b>${para(ileri)}</b></div>` : ""}${k.detayli ? `<div><span class="soluk">Güncel borç</span><b>${para(s.borc)}</b></div>` : ""}</div>
          ${e.kalan && e.kalan !== e.toplam ? `<p class="soluk" style="margin-top:12px">Önceki dönemden kalan ve ödemelerle birlikte ödenecek tutar: <span class="para">${tl(e.kalan)}</span></p>` : ""}
          ${e.ekstre ? `<div class="ekstre"><span class="soluk">Ekstre tutarı ${tl(e.ekstre)}</span><span class="cubuk"><i style="width:${Math.min(100, ((e.toplam - e.belirsiz) / e.ekstre) * 100)}%"></i></span><span class="soluk ${e.toplam > e.ekstre ? "gecikti" : ""}">${e.belirsiz ? `${tl(e.belirsiz)} ayrıntısı girilmedi` : e.toplam > e.ekstre ? `Girdiklerin ekstreyi ${tl(e.toplam - e.ekstre)} aşıyor` : "Ayrıntıların tamamı girildi"}</span></div>` : ""}
          ${k.detayli ? `<div class="dugmeler"><button type="button" class="dugme ${e.ekstre || e.durum === "acik" ? "ikinci" : ""}" data-a="ekstre">${e.ekstre ? "Ekstre tutarını değiştir" : "Bu ekstrenin tutarını gir"}</button>
            <div class="yanyana"><button type="button" class="dugme ikinci" data-a="ekstre-taksit">Taksit ekle</button><button type="button" class="dugme ikinci" data-a="ekstre-harcama">Harcama ekle</button></div></div>` : ""}
          <div class="dugmeler">${e.durum === "bekliyor" ? `<button type="button" class="dugme" data-a="kart-ode" data-id="${esc(k.id)}">Ekstreyi öde</button>` : ""}<button type="button" class="dugme ikinci" data-a="kart" data-id="${esc(k.id)}">Kart bilgilerini düzenle</button></div>
          <h2 class="gun"><span>Bu ekstrenin harcamaları</span></h2>${e.kayitlar.length ? e.kayitlar.map(hareketSatir).join("").replace(/<button class="ic"/g, '<button type="button" class="ic"') : `<p class="soluk">${k.detayli ? "Bu dönemde harcama yok." : "Bu kartta harcamalar tek tek girilmiyor. Görmek için kart bilgilerinden aç."}</p>`}<div class="alt-pay"></div>`;
      },
      kaydet: () => {},
    },

    ekstre: {
      baslik: (t) => `${esc(kart(t.id).ad)} ekstresi`,
      ciz: (t) => {
        const k = kart(t.id), e = V.kartDonem(D, k, t.ay, V.bugun()), acik = V.acikDonem(k, V.bugun()), son = V.kartDurum(D, k, V.bugun()).sonOdeme.slice(0, 7);
        return cipler("Hangi ekstre?", "ay", [...new Set([son, acik, t.ay])].sort().map((a) => [a, ayAdi(a)]), t.ay)
          + `<p class="soluk" style="margin-top:8px">${tarih(e.bas)} – ${tarih(e.kesim)} harcamaları, son ödeme ${tarih(e.sonOdeme)}.</p>`
          + tutarAlani("Ekstrenin toplam tutarı (₺)", "tutar", t.tutar, true).replace("<input", "<input data-odak")
          + '<p class="soluk" style="margin-top:8px">İçindeki taksit ve harcamaları sonra tek tek girebilirsin. Girdikçe bu toplamdan düşülür, iki kez sayılmaz.</p>'
          + (!e.ekstre && e.durum !== "acik" ? anahtar("odendi", "Bu ekstreyi ödedim", "Son ödeme gününe ödeme olarak yazılır.", t.odendi ?? e.durum === "eski") : "")
          + (k.devir ? anahtar("devirSil", `Kart tanımındaki ${tl(k.devir)} borcu sil`, "Bu ekstre o borcu zaten içeriyorsa açık kalsın; yoksa iki kez sayılır.", t.devirSil ?? true) : "")
          + formAlt(e.ekstre && "ekstre-sil");
      },
      kaydet: (t) => {
        const tutar = tutarOku(t.tutar), e = V.kartDonem(D, kart(t.id), t.ay, V.bugun()), yeni = !e.ekstre, b = V.bugun();
        degistir("Ekstre kaydedildi", () => {
          const k = kart(t.id);
          k.ekstreler = { ...k.ekstreler, [t.ay]: tutar };
          if (t.devirSil && k.devir) k.devir = 0;
          if (yeni && t.odendi && e.durum !== "acik") D.kayitlar.push({ id: V.kimlik(), tur: "kart", kart: k.id, detayli: true, kat: "kart", tip: "", aciklama: `${k.ad} ödemesi`, tutar, tarih: e.sonOdeme < b ? e.sonOdeme : b, yontem: "banka", durum: "odendi", not: "", kisi: k.kisi || "" });
        });
      },
    },

    ekstaksit: {
      baslik: () => "Ekstredeki taksit",
      ciz: (t) => (t.bilgi ? `<p class="gelir" role="status">✓ ${esc(t.bilgi)}</p>` : "")
        + `<p class="soluk">${esc(kart(t.id).ad)}, ${ayAdi(t.ay)} ekstresi. Ekstrede nasıl yazıyorsa öyle gir.</p>`
        + metin("Ne aldın?", "aciklama", t.aciklama, 'maxlength="60" data-odak placeholder="Örneğin televizyon"')
        + tutarAlani("Bu ayki taksit tutarı (₺)", "tutar", t.tutar)
        + `<div class="yanyana">${metin("Kaçıncı taksit?", "no", t.no, 'inputmode="numeric" placeholder="3"')}${metin("Toplam kaç taksit?", "say", t.say, 'inputmode="numeric" placeholder="6"')}</div>`
        + `<p class="soluk" id="taksit-notu" style="margin-top:8px">${suregelenNotu(t)}</p>`
        + katSec("gider", t) + formAlt("", "", "Kaydet, sıradakini gir"),
      kaydet: (t) => {
        iste(t.aciklama.trim(), "Ne aldığını yaz.");
        const tutar = tutarOku(t.tutar, "Taksit tutarı"), say_ = sayiOku(t.say, 2, 60, "Toplam taksit"), no = sayiOku(t.no, 1, say_, "Kaçıncı taksit");
        iste(D.kategoriler.some((k) => k.id === t.kat && k.tur === "gider"), "Bir kategori seç.");
        const k = kart(t.id);
        degistir(`${say_ - no + 1} taksit eklendi`, () => D.kayitlar.push(...V.suregelenTaksit(k, t.ay, { tutar, kat: t.kat, tip: t.tip || "", aciklama: t.aciklama.trim(), not: "", kisi: k.kisi || "" }, no, say_)));
      },
    },

    hazir: {
      baslik: (t) => ({ abonelik: "Abonelik ekle", sabit: "Sabit gider ekle", kart: "Kredi kartı tanımla" })[t.tur],
      ciz: (t) => {
        const var_ = new Set((t.tur === "kart" ? S().kartlar : S().planlar).map((p) => p.ad.toLocaleLowerCase("tr"))), l = V.HAZIR[t.tur], ekli = (a) => var_.has(a.toLocaleLowerCase("tr"));
        const grup = (x) => (t.tur === "kart" ? "Kartın hangisi?" : t.tur === "abonelik" ? x[2] : kat(x[1]).ad), gruplar = [...new Set(l.map(grup))];
        return `<p class="soluk">Birine dokun, yalnızca ${t.tur === "kart" ? "kesim ve son ödeme gününü" : "tutarı ve ödeme gününü"} gir. İşaretli olanlar zaten ekli.</p>${gruplar.map((g) => `<div class="alan"><span>${esc(g)}</span><div class="cipler">${l.map((x, i) =>
          (grup(x) === g ? `<button type="button" class="cip" data-a="hazir-sec" data-n="${i}" aria-pressed="${ekli(x[0])}">${ekli(x[0]) ? "✓ " : ""}${esc(x[0])}</button>` : "")).join("")}</div></div>`).join("")}
          <div class="sabit"><button type="button" class="dugme ikinci" data-a="${t.tur === "kart" ? "kart" : "plan"}" data-t="${t.tur}">Listede yok, kendim yazacağım</button></div>`;
      },
      kaydet: () => {},
    },

    fatura: {
      baslik: () => "Ne kadar ödedin?",
      ciz: (t) => `<p>${esc(t.ad)}</p>` + tutarAlani("Ödenen tutar (₺)", "tutar", t.tutar, true).replace("<input", "<input data-odak") + formAlt(),
      kaydet: (t) => isaretKoy(t.hedef, tutarOku(t.tutar)),
    },

    aysec: {
      baslik: () => "Ay seç",
      ciz: () => {
        let yil = "";
        return V.aylar(S(), V.bugun()).map((x) => {
          const bas = x.ay.slice(0, 4) === yil ? "" : `<h2 class="gun"><span>${(yil = x.ay.slice(0, 4))}</span></h2>`, top = x.odenen + x.kalan;
          const durum = !top ? "Ödeme yok" : !x.kalan ? "Hepsi ödendi" : x.geciken ? `${tl(x.geciken)} gecikti` : `${tl(x.kalan)} ödenecek`;
          return `${bas}<button type="button" class="satir ince" data-a="ay-git" data-ay="${x.ay}" ${x.ay === G.ay ? 'aria-current="true"' : ""}><span class="orta"><span>${ayAdi(x.ay)}</span><span class="soluk ${x.geciken ? "gecikti" : ""}">${durum}</span></span><span class="sag">${para(top)}</span></button>`;
        }).join("");
      },
    },

    onay: {
      baslik: (t) => t.baslik,
      ciz: (t) => `<p>${t.metin}</p><div class="dugmeler"><button class="dugme ${t.sil ? "sil" : ""}">${t.evet}</button>${t.degis ? '<button type="button" class="dugme sil" data-a="yedek-degistir">Hepsini değiştir</button>' : ""}<button type="button" class="dugme ikinci" data-a="kapat">Vazgeç</button></div>`,
      kaydet: (t) => t.is(),
    },
  };

  // Kaydı veya sıradaki plan ödemesini ödendi yapar. Vade tarihi değişmez; işaretin konduğu gün "odeme" alanında saklanır.
  function isaretKoy(h, tutar) {
    degistir("Ödendi olarak işaretlendi", () => {
      const x = h.c === "kayit" ? D.kayitlar.find((r) => r.id === h.id) : V.planOde(D, h.id, +h.s);
      if (!x) return;
      x.durum = "odendi"; x.odeme = V.bugun();
      if (!tutar) return;
      x.tutar = tutar;
      const p = D.planlar.find((y) => y.id === x.plan);
      if (p && p.degisken) p.tutar = tutar;   // son fatura, sıradakinin tahmini olur
    });
  }

  // ---- Dosya ----
  // Telefonda paylaşım penceresini açar; desteklenmiyorsa indirir.
  function ver(ad, icerik, tur) {
    if (window.Cihaz) return Cihaz.ver(ad, icerik).catch(() => bildir("Dosya paylaşılamadı."));
    const f = new File([icerik], ad, { type: tur });
    if (matchMedia("(pointer: coarse)").matches && navigator.canShare && navigator.canShare({ files: [f] }))
      return navigator.share({ files: [f] }).catch((h) => { if (h.name !== "AbortError") indir(ad, icerik, tur); });
    indir(ad, icerik, tur);
  }
  function indir(ad, icerik, tur) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([icerik], { type: tur }));
    a.download = ad;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }
  const say = (d) => `${d.kayitlar.length} kayıt, ${d.planlar.length} plan ve ${d.kartlar.length} kart`;

  // ---- Eylemler ----
  const sonYontem = () => { const y = D.ayar.sonYontem || "banka"; return V.kartMi(y) && !kart(y.slice(5)) ? "banka" : y; };
  const E = {
    ekran: (b) => { G.ekran = b.dataset.e; G.kat = ""; G.ara = ""; ciz(); scrollTo(0, 0); },
    ay: (b) => { G.ay = V.ayEkle(G.ay + "-01", +b.dataset.n).slice(0, 7); ciz(); $(`[data-a=ay][data-n="${b.dataset.n}"]`).focus(); },
    tur: (b) => { G.tur = b.dataset.t; ciz(); },
    "kat-git": (b) => { Object.assign(G, { ekran: "hareket", kat: b.dataset.id, tur: "hepsi", ara: "" }); ciz(); scrollTo(0, 0); },
    "kat-temizle": () => { G.kat = ""; ciz(); },
    "kisi-sec": (b) => { D.ayar.kisi = b.dataset.id; kaydet(); },
    "ay-sec": () => { formAc({ form: "aysec" }); const s = $("[aria-current]", sayfa); if (s) { s.scrollIntoView({ block: "center" }); s.focus({ preventScroll: true }); } },
    eski: () => { G.eskiAcik = !G.eskiAcik; ciz(); $("[data-a=eski]").focus({ preventScroll: true }); },
    "yedek-degistir": () => { const f = taslak.degis; sayfa.close(); f(); },
    "ay-git": (b) => {
      if (sayfa.open) { sayfa.close(); G.ay = b.dataset.ay; ciz(); return scrollTo(0, 0); }   // ay listesinden: aynı ekranda kal
      Object.assign(G, { ekran: "hareket", ay: b.dataset.ay, tur: "hepsi", kat: "", ara: "" }); ciz(); scrollTo(0, 0);
    },
    kisi: (b) => { const k = D.kisiler.find((x) => x.id === b.dataset.id); formAc(k ? { ...k, form: "kisi" } : { form: "kisi", yeni: true, ad: "" }); },
    "kisi-sil": () => {
      const id = taslak.id;
      if ([...D.kayitlar, ...D.planlar, ...D.kartlar].some((x) => x.kisi === id)) return formHata("Bu kişinin kayıtları var. Silmek için önce kayıtlarını, planlarını ve kartlarını başka kişiye aktar.");
      sayfa.close(); degistir("Kişi silindi", () => { D.kisiler = D.kisiler.filter((k) => k.id !== id); if (D.ayar.kisi === id) D.ayar.kisi = ""; if (D.ayar.sonKisi === id) D.ayar.sonKisi = ""; });
    },
    hepsi: () => { G.hepsiAcik = !G.hepsiAcik; ciz(); },
    kapat: () => (taslak.donus ? formAc(taslak.donus) : taslak.kartAy ? formAc({ form: "kartozet", id: taslak.kartId || taslak.id, ay: taslak.kartAy }) : sayfa.close()),
    "kart-ozet": (b) => formAc({ form: "kartozet", id: b.dataset.id, ay: b.dataset.ay || V.acikDonem(kart(b.dataset.id), V.bugun()) }),
    ekstre: () => {
      const { id, ay } = taslak, v = (kart(id).ekstreler || {})[ay];
      formAc({ form: "ekstre", yeni: true, id, ay, tutar: v ? girdi(v) : "", kartAy: ay });
    },
    "ekstre-sil": () => {
      const { id, ay } = taslak;
      degistir("Ekstre tutarı silindi, girdiğin harcamalar kaldı", () => { const k = kart(id); k.ekstreler = { ...k.ekstreler }; delete k.ekstreler[ay]; });
      formAc({ form: "kartozet", id, ay });
    },
    "ekstre-taksit": () => { const { id, ay } = taslak; formAc({ form: "ekstaksit", yeni: true, id, ay, kartAy: ay, aciklama: "", tutar: "", no: "", say: "", kat: "", tip: "" }); },
    "ekstre-harcama": () => {
      const { id, ay } = taslak, e = V.kartDonem(D, kart(id), ay, V.bugun()), b = V.bugun();
      E.kayit({ dataset: {} });
      formAc({ ...taslak, yontem: "kart:" + id, kisi: kart(id).kisi || taslak.kisi, tarih: b >= e.bas && b <= e.kesim ? b : e.kesim, kartId: id, kartAy: ay });
    },
    donem: (b) => { taslak.ay = V.ayEkle(taslak.ay + "-01", +b.dataset.n).slice(0, 7); formCiz(); $(`[data-a=donem][data-n="${b.dataset.n}"]`, sayfa).focus(); },
    // Harcama yarım kalmasın: kart tanımlanınca forma geri dönülür.
    "kart-tanimla": () => { formOku(); const donus = { ...taslak, yeni: false }; E.kart({ dataset: {} }); taslak.donus = donus; formCiz(); $("[data-odak]", sayfa).focus(); },
    "taksit-sec": (b) => { formOku(); taslak.taksit = b.dataset.n; formCiz(); },
    gun: (b) => { formOku(); taslak.tarih = b.dataset.g; formCiz(); },
    ornek: () => { D = V.ornek(V.bugun()); kaydet(); bildir("Örnek veriler yüklendi. Ayarlar'dan silebilirsin."); },
    "geri-al": () => { if (!geri) return; D = JSON.parse(geri); geri = null; $("#bildirim").innerHTML = ""; kaydet(); },
    kayit: (b) => {
      const r = b.dataset.id && D.kayitlar.find((x) => x.id === b.dataset.id);
      if (!r) return formAc({ form: "kayit", yeni: true, tur: "gider", tutar: "", kat: "", tip: "", aciklama: "", tarih: V.bugun(), yontem: sonYontem(), cekim: "tek", taksit: "3", not: "", kisi: kisiVar() });
      if (r.ekstre && kart(r.yontem.slice(5))) return E["kart-ozet"]({ dataset: { id: r.yontem.slice(5), ay: r.ekstre } });
      if (r.tur === "kart") { const k = kart(r.kart); return formAc({ ...r, form: "kartode", tutar: girdi(r.tutar), kartAd: k ? k.ad : r.aciklama.replace(/ ödemesi$/, ""), detayli: k ? k.detayli : r.detayli }); }
      formAc({ not: "", ...r, form: "kayit", tutar: girdi(r.tutar), bekliyor: r.durum === "bekliyor" });
    },
    "kayit-sil": () => { const id = taslak.id; sayfa.close(); degistir("Kayıt silindi", () => { D.kayitlar = D.kayitlar.filter((r) => r.id !== id); }); },
    "grup-sil": () => { const g = taslak.grup; sayfa.close(); degistir("Tüm taksitler silindi", () => { D.kayitlar = D.kayitlar.filter((r) => r.grup !== g); }); },
    isaretle: (b) => {
      const h = { ...b.dataset }, r = h.c === "kayit" && D.kayitlar.find((x) => x.id === h.id);
      if (r && r.durum === "odendi") return degistir("Ödenmedi olarak işaretlendi", () => { r.durum = "bekliyor"; delete r.odeme; });
      const p = D.planlar.find((x) => x.id === (r ? r.plan : h.id));
      if (p && p.degisken) return formAc({ form: "fatura", yeni: true, hedef: h, ad: r ? r.aciklama : p.ad, tutar: girdi((r && r.tutar) || p.tutar || null) });
      isaretKoy(h);
    },
    hazir: (b) => formAc({ form: "hazir", tur: b.dataset.t }),
    "hazir-sec": (b) => {
      const tur = taslak.tur, [ad, k, tip, degisken] = V.HAZIR[tur][+b.dataset.n];
      if (tur === "kart") { E.kart({ dataset: {} }); return formAc({ ...taslak, ad, hazir: true }); }
      E.plan({ dataset: { t: tur } });
      formAc({ ...taslak, ad, kat: k, tip, degisken: !!degisken, hazir: true });
    },
    sik: (b) => {
      const r = D.kayitlar.find((x) => x.id === b.dataset.id);
      formOku();
      Object.assign(taslak, { kat: r.kat, tip: r.tip, aciklama: r.aciklama, yontem: r.yontem, tutar: String(taslak.tutar).trim() ? taslak.tutar : girdi(r.tutar) });
      formCiz();
    },
    takvim: () => { const t = V.ics(S(), V.bugun()); if (!t.gun) return bildir("Takvime eklenecek ödeme yok."); ver("finans-takip-odemeler.ics", t.metin, "text/calendar"); },
    plan: (b) => {
      const p = b.dataset.id && D.planlar.find((x) => x.id === b.dataset.id);
      if (p) return formAc({ ...p, form: "plan", tutar: girdi(p.tutar) });
      const tur = b.dataset.t;
      formAc({ form: "plan", yeni: true, tur, kisi: kisiVar(), ad: "", tutar: "", periyot: tur === "avans" ? "tek" : "ay", baslangic: V.bugun(), kat: PLAN[tur].kat, tip: "", yontem: "banka", otomatik: false, gecmis: tur === "kredi", taksit: "", bitis: "", komisyon: "" });
    },
    "plan-durdur": () => { const id = taslak.id, d = taslak.durduruldu; sayfa.close(); degistir(d ? "Plan devam ediyor" : "Plan durduruldu", () => {
      const p = D.planlar.find((x) => x.id === id); p.durduruldu = !d;
      if (d && p.itibaren < V.bugun()) p.itibaren = V.bugun();   // durduğu süre için kayıt üretme
    }); },
    "plan-sil": () => { const id = taslak.id; sayfa.close(); degistir("Plan silindi, geçmiş kayıtlar kaldı", () => { D.planlar = D.planlar.filter((p) => p.id !== id); }); },
    kart: (b) => {
      const k = b.dataset.id && kart(b.dataset.id);
      formAc(k ? { ...k, form: "kart", limit: girdi(k.limit), devir: girdi(k.devir) } : { form: "kart", yeni: true, kisi: kisiVar(), ad: "", banka: "", kesim: "", odeme: "", limit: "", devir: "", detayli: true });
    },
    "kart-ode": (b) => {
      const k = kart(b.dataset.id), s = V.kartDurum(D, k, V.bugun());
      formAc({ form: "kartode", yeni: true, kart: k.id, kisi: k.kisi, kartAd: k.ad, detayli: k.detayli, tutar: k.detayli && s.ekstre ? girdi(s.ekstre) : "", tarih: V.bugun(), yontem: "banka",
        bilgi: k.detayli ? `Kesilen ekstreden kalan ${tl(s.ekstre)}, güncel borç ${tl(s.borc)}.` : "" });
    },
    "kart-sil": () => {
      const id = taslak.id;
      if (D.planlar.some((p) => p.yontem === "kart:" + id)) return formHata("Bu karttan ödenen planlar var. Önce onların ödeme yöntemini değiştir.");
      sayfa.close(); degistir("Kart silindi, geçmiş kayıtlar kaldı", () => {
        const k = kart(id);
        for (const r of D.kayitlar) if (r.kart === id) r.detayli = k.detayli;
        D.kartlar = D.kartlar.filter((x) => x.id !== id);
      });
    },
    kategori: (b) => {
      const k = b.dataset.id && kat(b.dataset.id);
      if (!k) return formAc({ form: "kategori", yeni: true, tur: b.dataset.t, ad: "", simge: "", tipler: "", butce: "" });
      const kullanilan = D.kayitlar.some((r) => r.kat === k.id) || D.planlar.some((p) => p.kat === k.id) || V.bos().kategoriler.some((x) => x.id === k.id);
      formAc({ ...k, form: "kategori", butce: k.butce ? girdi(k.butce) : "", tipler: k.tipler.join(", "), silinir: !kullanilan });
    },
    "kategori-sil": () => { const id = taslak.id; sayfa.close(); degistir("Kategori silindi", () => { D.kategoriler = D.kategoriler.filter((k) => k.id !== id); }); },
    yedek: () => { D.ayar.sonYedek = V.bugun(); kaydet(); ver(`finans-takip-yedek-${V.bugun()}.json`, JSON.stringify(D, null, 1), "application/json"); },
    csv: () => indir(`finans-takip-${V.bugun()}.csv`, V.csv(D), "text/csv;charset=utf-8"),
    yukle: () => $("#dosya").click(),
    sifirla: () => formAc({ form: "onay", baslik: "Tüm veriler silinsin mi?", metin: `${say(D)} silinecek. Yedeğin yoksa önce yedek indir.`, evet: "Hepsini sil", sil: true,
      is: () => degistir("Tüm veriler silindi", () => { D = V.bos(); }) }),
  };
  function formHata(m) { const h = $(".hata", sayfa); h.textContent = m; h.hidden = false; h.scrollIntoView({ block: "center" }); }

  document.addEventListener("click", (e) => {
    if (e.target === sayfa) return sayfa.close();
    const b = e.target.closest("[data-a]");
    if (b) E[b.dataset.a](b);
  });
  sayfa.addEventListener("submit", (e) => {
    e.preventDefault();
    formOku();
    try { FORMLAR[taslak.form].kaydet(taslak); if (taslak.form === "kayit" && taslak.tur === "gider") { D.ayar.sonYontem = taslak.yontem; D.ayar.sonKisi = taslak.kisi; kaydet(); } sayfa.close(); }
    catch (h) { if (!(h instanceof Hata)) throw h; return formHata(h.message); }
    const o = taslak;
    if (o.form === "kart" && o.donus) return formAc({ ...o.donus, yontem: "kart:" + D.kartlar[D.kartlar.length - 1].id });
    const ardarda = e.submitter && e.submitter.dataset.sonra;
    if (o.form === "ekstaksit" && ardarda) { formAc({ ...o, id: o.id, ay: o.ay }); E["ekstre-taksit"](); taslak.bilgi = `Kaydedildi: ${o.aciklama.trim()}`; return formAc(taslak); }
    if (o.kartAy && !ardarda) return formAc({ form: "kartozet", id: o.kartId || o.id, ay: o.form === "ekstre" ? o.ay : o.kartAy });
    if (o.form === "kart" && o.yeni && !ardarda) { const k = D.kartlar[D.kartlar.length - 1]; return k.detayli ? formAc({ form: "kartozet", id: k.id, ay: V.kartDurum(D, k, V.bugun()).sonOdeme.slice(0, 7) }) : undefined; }
    if (!ardarda) return;   // art arda giriş
    if (o.form === "kart") return E.hazir({ dataset: { t: "kart" } });
    if (o.form === "plan") return E.hazir({ dataset: { t: o.tur } });
    E.kayit({ dataset: {} });
    formAc({ ...taslak, tur: o.tur, tarih: o.tarih, kartId: o.kartId, kartAy: o.kartAy, bilgi: `Kaydedildi: ${o.aciklama.trim() || o.tip || kat(o.kat).ad}, ${tl(V.kurus(o.tutar))}` });
  });
  sayfa.addEventListener("change", (e) => {
    if (!["tur", "kat", "yontem", "baslangic", "tarih", "degisken", "yol", "cekim", "ay"].includes(e.target.name)) return;
    const once = taslak.tur;
    formOku();
    if (e.target.name === "yol") { const l = secilirKartlar(""), y = D.ayar.sonYontem; taslak.yontem = taslak.yol !== "kart" ? taslak.yol : l.some((k) => "kart:" + k.id === y) ? y : l.length === 1 ? "kart:" + l[0].id : "kart:"; }
    if (e.target.name === "tur" && once !== taslak.tur) taslak.kat = "";
    if (["tur", "kat"].includes(e.target.name)) taslak.tip = "";
    formCiz();
    if (e.target.name === "kat") { const t = $("[name=tip]", sayfa); if (t) t.closest("fieldset").scrollIntoView({ block: "center" }); }
  });
  sayfa.addEventListener("input", (e) => { const n = $("#taksit-notu", sayfa); if (n && ["tutar", "taksit", "no", "say"].includes(e.target.name)) { formOku(); n.textContent = taslak.form === "ekstaksit" ? suregelenNotu(taslak) : taksitNotu(taslak); } });
  document.addEventListener("input", (e) => { if (e.target.matches(".ara")) { G.ara = e.target.value; $("#liste").innerHTML = hareketListe(); } });
  document.addEventListener("change", async (e) => {
    if (e.target.name === "tema") { D.ayar.tema = e.target.value; kaydet(); }
    if (e.target.id === "bildirim-ac") {
      const ac = e.target.checked && (await Cihaz.izin());
      if (e.target.checked && !ac) bildir("Bildirim izni kapalı. Telefon ayarlarından Finans Takip için aç.");
      D.ayar.bildirim = ac; kaydet();
    }
    if (e.target.id !== "dosya" || !e.target.files[0]) return;
    const f = e.target.files[0];
    e.target.value = "";
    try {
      const yeni = V.dogrula(JSON.parse(await f.text()));
      const degis = () => degistir("Yedek yüklendi", () => { D = yeni; }), kopya = () => JSON.parse(JSON.stringify(yeni));
      if (!D.kayitlar.length && !D.planlar.length && !D.kartlar.length) return formAc({ form: "onay", baslik: "Yedek yüklensin mi?", metin: `Yedekte ${say(yeni)} var.`, evet: "Yedeği yükle", is: degis });
      const n = V.ekle(JSON.parse(JSON.stringify(D)), kopya());
      formAc({ form: "onay", baslik: "Yedek nasıl yüklensin?", metin: `Yedekte ${say(yeni)} var. <strong>Eksikleri ekle</strong> ${n ? `buradakilere dokunmadan ${n} yeni kaydı ekler, işaretlerin kalır` : "seçeneğinde eklenecek yeni kayıt yok"}. <strong>Hepsini değiştir</strong> şu anki ${say(D)} yerine yedeği koyar.`,
        evet: "Eksikleri ekle", degis, is: () => (n ? degistir(`${n} yeni kayıt eklendi`, () => V.ekle(D, kopya())) : bildir("Eklenecek yeni kayıt yok")) });
    } catch (h) { bildir(h instanceof SyntaxError ? "Bu dosya okunamadı. Uygulamadan indirdiğin yedeği seç." : h.message); }
  });
  // Uygulama açık kalıp gün değişirse günü gelen planları işle.
  function tazele() { if (V.planIsle(D, V.bugun())) kaydet(); else { ciz(); hatirlat(); } }
  document.addEventListener("visibilitychange", () => { if (!document.hidden && !sayfa.open) tazele(); });
  // Başka sekmede yapılan değişikliği ezmemek için onu al.
  addEventListener("storage", (e) => { if (e.key === ANAHTAR && e.newValue) { D = yukle(); geri = null; if (!sayfa.open) ciz(); } });

  D = yukle();
  tazele();

  // Yayındaki sürüm internetsiz de açılır; dosyadan açılınca bu bölüm çalışmaz.
  if (!window.Cihaz && location.protocol.startsWith("http") && "serviceWorker" in navigator) {
    navigator.serviceWorker.register("sw.js").catch(() => {});
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  }
})();
