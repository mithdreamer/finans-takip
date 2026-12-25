// Finans Takip: veri modeli ve hesaplar. Arayüzden bağımsızdır (DOM kullanmaz).
// Tutarlar kuruş cinsinden tam sayı, tarihler "YYYY-AA-GG" metnidir.
(function (kok) {
  "use strict";

  const SURUM = 1;
  const PERIYOT = {
    hafta: { ad: "Haftalık", aylik: 52 / 12 },
    ay: { ad: "Aylık", ay: 1, aylik: 1 },
    uc: { ad: "3 aylık", ay: 3, aylik: 1 / 3 },
    yil: { ad: "Yıllık", ay: 12, aylik: 1 / 12 },
    tek: { ad: "Tek sefer", aylik: 0 },
  };

  // ---- Tarih ----
  // Tek dokunuşla eklenen hazır planlar: [ad, kategori, tip, tutarı değişken mi]. Fiyatlar sık değiştiği için yazılmaz.
  const HAZIR = {
    abonelik: [
      ...["Netflix", "Amazon Prime", "Disney+", "HBO Max", "YouTube Premium", "Apple TV", "TOD", "Gain", "Exxen"].map((a) => [a, "abonelik", "Dizi ve film"]),
      ...["Spotify", "Apple Music", "YouTube Music"].map((a) => [a, "abonelik", "Müzik"]),
      ...["iCloud+", "Google One", "OneDrive"].map((a) => [a, "abonelik", "Bulut depolama"]),
      ...["ChatGPT", "Claude", "Microsoft 365", "Canva", "Adobe"].map((a) => [a, "abonelik", "Yazılım"]),
      ...["PlayStation Plus", "Xbox Game Pass"].map((a) => [a, "abonelik", "Oyun"]), ["Spor salonu", "abonelik", "Spor salonu"],
    ],
    sabit: [["Ev kirası", "ev", "Kira"], ["Aidat", "ev", "Aidat"], ["Elektrik", "fatura", "Elektrik", true], ["Su", "fatura", "Su", true], ["Doğalgaz", "fatura", "Doğalgaz", true],
      ["İnternet", "fatura", "İnternet"], ["Cep telefonu", "fatura", "Telefon", true], ["Okul", "egitim", "Okul"], ["Kurs", "egitim", "Kurs"], ["Sağlık sigortası", "saglik", "Sigorta"], ["Otopark", "ulasim", "Otopark"]],
  };
  HAZIR.kart = ["Bonus", "Maximum", "World", "Axess", "Bankkart", "Paraf", "CardFinans", "Vakıfbank Worldcard", "Enpara", "ING", "TEB", "Şekerbank", "Miles&Smiles", "Shop&Fly", "Troy"].map((a) => [a]);
  const iki = (n) => String(n).padStart(2, "0");
  const iso = (y, a, g) => `${y}-${iki(a)}-${iki(g)}`;
  const bugun = () => { const d = new Date(); return iso(d.getFullYear(), d.getMonth() + 1, d.getDate()); };
  const parca = (t) => t.split("-").map(Number);
  const aySonu = (y, a) => new Date(Date.UTC(y, a, 0)).getUTCDate();
  const gunNo = (t) => { const [y, a, g] = parca(t); return Date.UTC(y, a - 1, g) / 864e5; };
  const gunEkle = (t, n) => new Date((gunNo(t) + n) * 864e5).toISOString().slice(0, 10);
  const fark = (a, b) => gunNo(b) - gunNo(a);
  // Ayda olmayan gün ayın son gününe çekilir (31 Ocak + 1 ay = 28 Şubat).
  function ayEkle(t, n, gun) {
    const [y, a, g] = parca(t);
    const top = y * 12 + a - 1 + n, yy = Math.floor(top / 12), aa = (top % 12) + 1;
    return iso(yy, aa, Math.min(gun || g, aySonu(yy, aa)));
  }
  const tarihMi = (t) => /^\d{4}-\d{2}-\d{2}$/.test(t || "") && !isNaN(Date.parse(t)) && gunEkle(t, 0) === t;

  // ---- Para ----
  // "1.250,50", "1250,5", "1250.50" ve "1.250" biçimlerini kuruşa çevirir; geçersizse null.
  function kurus(metin) {
    let s = String(metin == null ? "" : metin).replace(/[\s₺]/g, "");
    if (s.includes(",")) s = s.replace(/\./g, "").replace(",", ".");
    else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, "");
    if (!/^\d+(\.\d{1,2})?$/.test(s)) return null;
    return Math.round(parseFloat(s) * 100);
  }

  const kimlik = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

  function bos() {
    const k = (id, ad, simge, tur, tipler) => ({ id, ad, simge, tur, tipler, gizli: false });
    return {
      surum: SURUM,
      kayitlar: [], planlar: [], kartlar: [], kisiler: [],
      ayar: { tema: "oto", kisi: "", yaklasan: 30, krediBitis: 60 },
      kategoriler: [
        k("market", "Market", "🛒", "gider", ["Gıda", "Temizlik", "Kişisel bakım"]),
        k("yemek", "Yeme içme", "🍽️", "gider", ["Restoran", "Kahve", "Paket servis"]),
        k("ulasim", "Ulaşım", "🚌", "gider", ["Yakıt", "Toplu taşıma", "Taksi", "Otopark", "Bakım"]),
        k("ev", "Ev", "🏠", "gider", ["Kira", "Aidat", "Eşya", "Tamirat"]),
        k("fatura", "Faturalar", "🧾", "gider", ["Elektrik", "Su", "Doğalgaz", "İnternet", "Telefon"]),
        k("abonelik", "Abonelik", "🔁", "gider", ["Dizi ve film", "Müzik", "Yazılım", "Bulut depolama", "Spor salonu", "Oyun"]),
        k("saglik", "Sağlık", "💊", "gider", ["İlaç", "Muayene", "Sigorta"]),
        k("giyim", "Giyim", "👕", "gider", ["Kıyafet", "Ayakkabı"]),
        k("egitim", "Eğitim", "🎓", "gider", ["Kurs", "Kitap", "Okul"]),
        k("eglence", "Eğlence", "🎬", "gider", ["Etkinlik", "Tatil", "Hobi"]),
        k("vergi", "Vergi", "🏛️", "gider", ["Gelir vergisi", "MTV", "Emlak vergisi", "Ceza"]),
        k("kredi", "Kredi taksiti", "🏦", "gider", ["İhtiyaç", "Taşıt", "Konut"]),
        k("kart", "Kart ödemesi", "💳", "gider", []),
        k("avans", "Nakit avans", "💸", "gider", []),
        k("diger", "Diğer", "📦", "gider", []),
        k("maas", "Maaş", "💼", "gelir", ["Aylık", "İkramiye", "Prim"]),
        k("ek", "Ek gelir", "✨", "gelir", ["Serbest iş", "Satış"]),
        k("kiragelir", "Kira geliri", "🔑", "gelir", []),
        k("digergelir", "Diğer gelir", "➕", "gelir", []),
      ],
    };
  }

  // ---- Planlar (abonelik, sabit gider, kredi, düzenli gelir, nakit avans) ----
  // Günü gelen her ödeme bir kez kayda dönüşür. Böylece plan sonradan değişse de geçmiş bozulmaz.
  // Taksitleri eşit olmayan planlarda her taksitin tarihi ve tutarı program listesindedir.
  const planTutar = (p, i) => (p.program ? p.program[i].tutar : p.tutar);
  function olayTarihi(p, i) {
    if (p.program) return p.program[i].tarih;
    if (p.periyot === "hafta") return gunEkle(p.baslangic, 7 * i);
    if (p.periyot === "tek") return p.baslangic;
    return ayEkle(p.baslangic, PERIYOT[p.periyot].ay * i);
  }
  function olaylar(p, son) {
    const sonuc = [];
    if (p.durduruldu) return sonuc;
    const sinir = p.periyot === "tek" ? 1 : p.taksit || 6000;
    for (let i = 0; i < sinir; i++) {
      const t = olayTarihi(p, i);
      if (p.program && t > son) continue;          // elle düzenlenen tarihler sırasız olabilir
      if (t > son || (p.bitis && t > p.bitis)) break;
      if (t >= p.itibaren && !p.islenen.includes(i)) sonuc.push({ i, tarih: t });
    }
    return sonuc;
  }
  // Tutarı her dönem değişen plan (elektrik gibi) kendiliğinden ödendi sayılmaz; öderken gerçek tutar sorulur.
  const otoMu = (p) => kartMi(p.yontem) || !!(p.otomatik && !p.degisken);
  const kartMi = (yontem) => String(yontem || "").startsWith("kart:");
  function plandanKayit(p, o, durum) {
    return {
      id: kimlik(), tur: p.tur === "gelir" ? "gelir" : "gider", tarih: o.tarih, tutar: planTutar(p, o.i),
      kat: p.kat, tip: p.tip || "", aciklama: p.ad + (p.taksit ? ` ${o.i + 1}/${p.taksit}` : ""),
      yontem: p.yontem, durum, plan: p.id, sira: o.i, kisi: p.kisi || "",
    };
  }
  function planIsle(d, gun) {
    let n = 0;
    for (const p of d.planlar) for (const o of olaylar(p, gun)) {
      const oto = p.tur === "gelir" || otoMu(p);
      d.kayitlar.push(plandanKayit(p, o, oto ? "odendi" : "bekliyor"));
      p.islenen.push(o.i);
      n++;
    }
    return n + ekstreEsitle(d);
  }
  function planOde(d, planId, sira) {
    const p = d.planlar.find((x) => x.id === planId);
    if (!p || p.islenen.includes(sira)) return;
    const r = plandanKayit(p, { i: sira, tarih: olayTarihi(p, sira) }, "odendi");
    d.kayitlar.push(r);
    p.islenen.push(sira);
    return r;
  }
  // Takvimi değişen planın işlenmiş dönemi yeniden üretmemesi için başlangıç sınırını ileri alır.
  function planGuncelle(d, p, yeni, gun) {
    const takvim = ["baslangic", "periyot"].some((a) => yeni[a] !== undefined && yeni[a] !== p[a]);
    // Eski fiyattan ödeme yapılmışsa fiyat değişimini hatırla.
    if (yeni.tutar && p.tutar && yeni.tutar !== p.tutar && !p.program && d.kayitlar.some((r) => r.plan === p.id)) p.eski = { tutar: p.tutar, tarih: gun };
    Object.assign(p, yeni);
    if (!takvim) return;
    const son = d.kayitlar.filter((r) => r.plan === p.id).map((r) => r.tarih).sort().pop();
    p.islenen = [];
    if (son) p.itibaren = p.periyot === "hafta" ? gunEkle(son, 1) : ayEkle(son, 1, 1);
    else if (p.itibaren > p.baslangic) p.itibaren = gun;
  }
  const aylikKarsilik = (p) => Math.round(p.tutar * PERIYOT[p.periyot].aylik);
  const sonTaksit = (p) => (p.program ? p.program.map((x) => x.tarih).sort().pop() : olayTarihi(p, p.taksit - 1));
  function krediDurum(d, p, gun) {
    const bitis = sonTaksit(p);
    let kalan = 0, kalanTutar = 0;
    for (let i = 0; i < p.taksit; i++) if (olayTarihi(p, i) > gun && !p.islenen.includes(i)) { kalan++; kalanTutar += planTutar(p, i); }
    for (const r of d.kayitlar) if (r.plan === p.id && r.durum === "bekliyor") { kalan++; kalanTutar += r.tutar; }
    return { bitis, kalan, odenen: p.taksit - kalan, kalanTutar };
  }

  // ---- Kartlar ----
  // detayli: harcamalar tek tek girilir, borç ödemesi gider sayılmaz (yoksa iki kez sayılırdı).
  // detaysız: harcamalar girilmez, ekstre ödemesinin kendisi gider sayılır.
  function kartDurum(d, k, gun) {
    const bu = ayEkle(gun, 0, k.kesim), kesim = bu <= gun ? bu : ayEkle(gun, -1, k.kesim);
    let sonOdeme = ayEkle(kesim, 0, k.odeme);
    if (sonOdeme <= kesim) sonOdeme = ayEkle(kesim, 1, k.odeme);
    let harcama = k.devir || 0, kesilen = k.devir || 0, guncel = k.devir || 0, odenen = 0, odendi = false;
    for (const r of (d.tum || d).kayitlar) {
      if (r.tur === "kart" && r.kart === k.id) { odenen += r.tutar; if (r.tarih > kesim) odendi = true; }
      else if (r.tur === "gider" && r.yontem === "kart:" + k.id) {
        harcama += r.tutar;
        if (r.tarih <= kesim) kesilen += r.tutar;
        if (r.tarih <= gun) guncel += r.tutar;
      }
    }
    const bu_ = ayEkle(gun, 0, k.kesim);
    return {
      kesim, sonOdeme, odendi, sonrakiKesim: bu_ > gun ? bu_ : ayEkle(gun, 1, k.kesim),
      ekstre: Math.max(0, kesilen - odenen), borc: guncel - odenen, kullanilan: harcama - odenen,
    };
  }

  // Taksitli alışverişin kaçıncı taksiti olduğu; tek çekimde null.
  function taksitBilgi(d, r) {
    if (r.taksitSayi) return { no: r.taksitNo, say: r.taksitSayi };
    if (!r.grup) return null;
    const l = (d.tum || d).kayitlar.filter((x) => x.grup === r.grup).sort((a, b) => (a.tarih < b.tarih ? -1 : 1));
    return { no: l.indexOf(r) + 1, say: l.length };
  }
  function donemGunleri(k, ay) {
    const sonOdeme = ayEkle(ay + "-01", 0, k.odeme);
    let kesim = ayEkle(ay + "-01", 0, k.kesim);
    if (kesim >= sonOdeme) kesim = ayEkle(ay + "-01", -1, k.kesim);
    return { sonOdeme, kesim, bas: ayEkle(kesim, -1, k.kesim) };   // bas dahil değildir
  }
  // Toplamı girilen ekstrenin (kart.ekstreler[ay]) henüz ayrıntısı girilmemiş kısmını tek kayıtta tutar.
  // Harcama ve taksit girildikçe bu kayıt küçülür; toplam aynı kaldığı için hiçbir şey iki kez sayılmaz.
  function ekstreEsitle(d) {
    let n = 0;
    for (const k of d.kartlar) {
      const eks = k.ekstreler || {}, yon = "kart:" + k.id;
      const once = d.kayitlar.length;
      d.kayitlar = d.kayitlar.filter((r) => !(r.ekstre && r.yontem === yon && !eks[r.ekstre]));
      n += once - d.kayitlar.length;
      for (const ay of Object.keys(eks)) {
        const { kesim, bas } = donemGunleri(k, ay), id = `ekstre-${k.id}-${ay}`;
        const girilen = d.kayitlar.reduce((t, r) => t + (r.tur === "gider" && r.yontem === yon && !r.ekstre && r.tarih > bas && r.tarih <= kesim ? r.tutar : 0), 0);
        const tutar = Math.max(0, eks[ay] - girilen), var_ = d.kayitlar.find((r) => r.id === id);
        if (!tutar) { if (var_) { d.kayitlar = d.kayitlar.filter((r) => r !== var_); n++; } continue; }
        const y = { id, tur: "gider", ekstre: ay, tarih: kesim, tutar, kat: "kart", tip: "", aciklama: `${k.ad} ekstresi (ayrıntısı girilmemiş)`, yontem: yon, durum: "odendi", kisi: k.kisi || "", not: "" };
        if (!var_) { d.kayitlar.push(y); n++; }
        else if (Object.keys(y).some((a) => var_[a] !== y[a])) { Object.assign(var_, y); n++; }
      }
    }
    return n;
  }
  // Ekstrede "3/6" gibi görünen, önceden başlamış taksit: bu ekstreden sonuncusuna kadar kayıtlar.
  function suregelenTaksit(k, ay, kayit, no, say) {
    const { kesim } = donemGunleri(k, ay), grup = kimlik();
    return Array.from({ length: say - no + 1 }, (_, i) => ({ ...kayit, id: kimlik(), grup, taksitNo: no + i, taksitSayi: say, tur: "gider", durum: "odendi",
      yontem: "kart:" + k.id, tarih: ayEkle(kesim, i, k.kesim), aciklama: `${kayit.aciklama} ${no + i}/${say}` }));
  }
  // Son ödeme günü verilen aya düşen ekstre: dönemi, harcamaları, tek çekim ve taksit toplamları.
  function kartDonem(d, k, ay, gun) {
    const tum = d.tum || d, { sonOdeme, kesim, bas } = donemGunleri(k, ay), yon = "kart:" + k.id, icinde = (t) => t > bas && t <= kesim;
    const l = tum.kayitlar.filter((r) => r.tur === "gider" && r.yontem === yon && icinde(r.tarih));
    for (const p of tum.planlar) if (p.tur !== "gelir" && p.yontem === yon) for (const o of olaylar(p, kesim)) if (icinde(o.tarih)) l.push({ ...plandanKayit(p, o, "planli"), id: p.id });
    l.sort((a, b) => (a.tarih < b.tarih ? 1 : a.tarih > b.tarih ? -1 : 0));
    const s = { ay, bas: gunEkle(bas, 1), kesim, sonOdeme, kayitlar: l, toplam: 0, tek: 0, taksitli: 0, belirsiz: 0, kalan: 0 };
    for (const r of l) { s.toplam += r.tutar; s[r.ekstre ? "belirsiz" : r.grup ? "taksitli" : "tek"] += r.tutar; }
    s.ekstre = (k.ekstreler || {})[ay] || 0;
    // Yalnızca en son kesilen ekstrenin borcu istenir; daha eskilerin kalanı ona devreder.
    const son = kartDurum(d, k, gun);
    s.durum = kesim > gun ? "acik" : kesim < son.kesim ? "eski" : (k.detayli ? son.ekstre > 0 : !son.odendi) ? "bekliyor" : "odendi";
    if (s.durum === "bekliyor") s.kalan = son.ekstre;
    return s;
  }
  // Bugün yapılan harcamanın yazılacağı ekstrenin son ödeme ayı.
  function acikDonem(k, gun) {
    const bu = ayEkle(gun, 0, k.kesim), kesim = bu >= gun ? bu : ayEkle(gun, 1, k.kesim), so = ayEkle(kesim, 0, k.odeme);
    return (so > kesim ? so : ayEkle(kesim, 1, k.odeme)).slice(0, 7);
  }
  // Ayın giderleri nasıl ödendi: nakit, banka ve her kart için tek çekim/taksit.
  function yontemler(d, ay) {
    const m = {};
    for (const r of d.kayitlar) {
      if (r.tarih.slice(0, 7) !== ay || !giderMi(d, r)) continue;
      const y = r.tur === "kart" ? "kart:" + r.kart : r.yontem || "banka", x = (m[y] ||= { yontem: y, toplam: 0, tek: 0, taksitli: 0, belirsiz: 0 });
      x.toplam += r.tutar;
      if (r.tur === "gider") x[r.ekstre ? "belirsiz" : r.grup ? "taksitli" : "tek"] += r.tutar;
    }
    return Object.values(m).sort((a, b) => b.toplam - a.toplam);
  }

  // ---- Özet ----
  // Tek kişinin görünümü. Kart hesapları için verinin tümüne "tum" ile erişilir.
  function kisiSuz(d, kisi) {
    if (!kisi) return d;
    const s = (l) => l.filter((x) => x.kisi === kisi);
    return { ...d, tum: d, kayitlar: s(d.kayitlar), planlar: s(d.planlar), kartlar: s(d.kartlar) };
  }
  // Bir ayın henüz günü gelmemiş plan ödemeleri (kaydedilmez, yalnızca gösterilir).
  function planli(d, ay) {
    const l = [];
    for (const p of d.planlar) for (const o of olaylar(p, ayEkle(ay + "-01", 0, 31)))
      if (o.tarih.slice(0, 7) === ay) l.push({ ...plandanKayit(p, o, "planli"), id: p.id });
    return l;
  }
  function giderMi(d, r) {
    if (r.tur === "gider") return true;
    if (r.tur !== "kart") return false;
    const k = (d.tum || d).kartlar.find((x) => x.id === r.kart);
    return k ? !k.detayli : !r.detayli;
  }
  function ozet(d, ay, gun) {
    const s = { gelir: 0, gider: 0, odenmemis: 0, planliGider: 0, planliGelir: 0, kat: {} };
    for (const r of d.kayitlar) {
      if (r.tarih.slice(0, 7) !== ay) continue;
      if (r.tur === "gelir") s.gelir += r.tutar;
      else if (giderMi(d, r)) {
        s.gider += r.tutar;
        if (r.durum === "bekliyor") s.odenmemis += r.tutar;
        const k = r.tur === "kart" ? "kart" : r.kat;
        s.kat[k] = (s.kat[k] || 0) + r.tutar;
      }
    }
    if (ayEkle(ay + "-01", 0, 31) > gun) for (const r of planli(d, ay)) s[r.tur === "gelir" ? "planliGelir" : "planliGider"] += r.tutar;
    s.net = s.gelir - s.gider;
    s.tahmini = s.net + s.planliGelir - s.planliGider;
    return s;
  }

  // Kaydı veya planlı ödemesi olan bütün aylar, ilk kayıttan son taksite kadar (en az 12 ay ileri).
  function aylar(d, gun) {
    const m = {}, al = (t) => (m[t.slice(0, 7)] ||= { ay: t.slice(0, 7), odenen: 0, kalan: 0, geciken: 0, gelir: 0 });
    al(gun);
    let son = ayEkle(gun, 12, 31);
    for (const p of d.planlar) if (p.taksit && !p.durduruldu) { const s = ayEkle(sonTaksit(p), 0, 31); if (s > son) son = s; }
    for (const r of d.kayitlar) {
      const x = al(r.tarih);
      if (r.tur === "gelir") x.gelir += r.tutar;
      else if (r.durum === "bekliyor") { x.kalan += r.tutar; if (r.tarih < gun) x.geciken += r.tutar; }
      else if (giderMi(d, r)) x.odenen += r.tutar;
    }
    for (const p of d.planlar) for (const o of olaylar(p, son)) al(o.tarih)[p.tur === "gelir" ? "gelir" : "kalan"] += planTutar(p, o.i);
    return Object.values(m).sort((a, b) => (a.ay < b.ay ? -1 : 1));
  }

  function yaklasan(d, gun) {
    const son = gunEkle(gun, d.ayar.yaklasan), l = [];
    for (const r of d.kayitlar) if (r.tur === "gider" && r.durum === "bekliyor" && r.tarih <= son)
      l.push({ cins: "kayit", id: r.id, tarih: r.tarih, ad: r.aciklama, tutar: r.tutar, kat: r.kat, kisi: r.kisi });
    for (const p of d.planlar) {
      if (p.tur !== "gelir") for (const o of olaylar(p, son))
        l.push({ cins: "plan", id: p.id, sira: o.i, tarih: o.tarih, tutar: planTutar(p, o.i), kat: p.kat, kisi: p.kisi, oto: otoMu(p),
          ad: p.ad + (p.taksit ? ` ${o.i + 1}/${p.taksit}` : "") });
      if (p.tur === "kredi" && !p.durduruldu) {
        const b = sonTaksit(p);
        if (b > son && b <= gunEkle(gun, d.ayar.krediBitis))
          l.push({ cins: "bilgi", id: p.id, tarih: b, ad: p.ad + " bitiyor", tutar: 0, kat: p.kat, kisi: p.kisi });
      }
    }
    for (const k of d.kartlar) {
      const s = kartDurum(d, k, gun);
      if (k.detayli ? s.ekstre > 0 : !s.odendi && s.sonOdeme >= gun)
        if (s.sonOdeme <= son) l.push({ cins: "kart", id: k.id, tarih: s.sonOdeme, ad: k.ad + " ekstresi", tutar: s.ekstre, kat: "kart", kisi: k.kisi });
    }
    return l.sort((a, b) => (a.tarih < b.tarih ? -1 : a.tarih > b.tarih ? 1 : 0));
  }

  // Sık girilen giderler (son 90 günde en az iki kez): tek dokunuşla forma doldurmak için.
  function sik(d, gun) {
    const m = {}, bas = gunEkle(gun, -90);
    for (const r of d.kayitlar) {
      if (r.tur !== "gider" || r.plan || r.grup || r.ekstre || r.tarih < bas || r.tarih > gun) continue;
      const a = [r.kat, r.tip, (r.aciklama || "").toLocaleLowerCase("tr")].join("|"), x = (m[a] ||= { n: 0, son: r });
      x.n++;
      if (r.tarih >= x.son.tarih) x.son = r;
    }
    return Object.values(m).filter((x) => x.n > 1).sort((a, b) => b.n - a.n).slice(0, 5).map((x) => x.son);
  }

  // Hatırlatılacak ödeme günleri (12 ay). Tutar verilmez; takvim ve kilit ekranı başkalarına görünebilir.
  function odemeGunleri(d, gun) {
    const gunler = {}, son = ayEkle(gun, 12), koy = (t, ad) => { if (t >= gun && t <= son) (gunler[t] ||= []).push(ad); };
    for (const r of d.kayitlar) if (r.tur === "gider" && r.durum === "bekliyor") koy(r.tarih, r.aciklama || r.tip || "Ödeme");
    for (const p of d.planlar) if (p.tur !== "gelir") for (const o of olaylar(p, son)) koy(o.tarih, p.ad + (p.taksit ? ` ${o.i + 1}/${p.taksit}` : ""));
    for (const k of d.kartlar) for (let i = 0; i <= 12; i++) koy(ayEkle(gun, i, k.odeme), k.ad + " son ödeme");
    return gunler;
  }
  function ics(d, gun) {
    const gunler = odemeGunleri(d, gun);
    const kac = (s) => s.replace(/[\\;,]/g, "\\$&").replace(/\s+/g, " "), g = (t) => t.replace(/-/g, "");
    // Satırlar en çok 75 bayt olabilir; uzunlar bölünür.
    const bol = (s) => { let c = "", n = 0; for (const h of s) { const b = h.codePointAt(0) < 128 ? 1 : h.codePointAt(0) < 2048 ? 2 : h.length > 1 ? 4 : 3; if (n + b > 73) { c += "\r\n "; n = 1; } c += h; n += b; } return c; };
    const l = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Finans Takip//TR", "CALSCALE:GREGORIAN"];
    for (const t of Object.keys(gunler).sort()) {
      const a = gunler[t];
      l.push("BEGIN:VEVENT", `UID:${g(t)}@finans-takip`, `DTSTAMP:${g(gun)}T000000Z`, `DTSTART;VALUE=DATE:${g(t)}`, `DTEND;VALUE=DATE:${g(gunEkle(t, 1))}`,
        `SUMMARY:${kac(a.length > 1 ? `${a.length} ödeme: ${a.join(", ")}` : `Ödeme: ${a[0]}`)}`, "TRANSP:TRANSPARENT",
        "BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:Yarın ödeme günü", "TRIGGER:-PT15H", "END:VALARM", "END:VEVENT");
    }
    return { gun: Object.keys(gunler).length, metin: [...l, "END:VCALENDAR", ""].map(bol).join("\r\n") };
  }

  // Taksitli alışveriş: toplamı böler, kuruş farkı ilk taksite eklenir.
  function taksitlendir(kayit, n) {
    if (!(n > 1)) return [{ ...kayit, id: kimlik() }];
    const pay = Math.floor(kayit.tutar / n), grup = kimlik();
    return Array.from({ length: n }, (_, i) => ({
      ...kayit, id: kimlik(), grup, taksitNo: i + 1, taksitSayi: n, tarih: ayEkle(kayit.tarih, i),
      tutar: i ? pay : kayit.tutar - pay * (n - 1), aciklama: kayit.aciklama ? `${kayit.aciklama} ${i + 1}/${n}` : "",
    }));
  }

  // Yedekteki eksikleri ekler; var olan kayıt ve planlara (işaretler dahil) dokunmaz. Eklenen sayısını verir.
  function ekle(d, y) {
    const kisi = {};
    for (const k of y.kisiler) {
      const ayni = d.kisiler.find((x) => x.id === k.id) || d.kisiler.find((x) => x.ad.toLocaleLowerCase("tr") === k.ad.toLocaleLowerCase("tr"));
      if (!ayni) d.kisiler.push(k);
      kisi[k.id] = (ayni || k).id;
    }
    const yok = (l, x) => !l.some((v) => v.id === x.id), al = (x) => ({ ...x, kisi: kisi[x.kisi] || x.kisi || "" });
    let n = 0;
    for (const k of y.kategoriler) if (yok(d.kategoriler, k)) d.kategoriler.push(k);
    for (const a of ["kartlar", "planlar"]) for (const x of y[a]) if (yok(d[a], x)) { d[a].push(al(x)); n++; }
    for (const r of y.kayitlar) {
      // Planın aynı dönemi burada başka kimlikle kayda dönüşmüş olabilir.
      if (!yok(d.kayitlar, r) || (r.plan && d.kayitlar.some((x) => x.plan === r.plan && x.tarih === r.tarih))) continue;
      d.kayitlar.push(al(r)); n++;
      const p = r.plan && d.planlar.find((x) => x.id === r.plan);
      if (p && !p.islenen.includes(r.sira) && !(p.program && !p.program[r.sira]) && olayTarihi(p, r.sira) === r.tarih) p.islenen.push(r.sira);
    }
    return n;
  }

  // Yedekten gelen veriyi denetler. Bozuksa hata fırlatır, mevcut veri etkilenmez.
  function dogrula(d) {
    const hata = (m) => { throw new Error(m); };
    if (!d || typeof d !== "object" || d.surum !== SURUM) hata("Bu dosya Finans Takip yedeği değil.");
    for (const a of ["kayitlar", "planlar", "kartlar", "kategoriler"]) if (!Array.isArray(d[a])) hata(`Yedekte '${a}' bölümü eksik.`);
    const para = (n) => Number.isSafeInteger(n) && n >= 0;
    const gun = (n) => Number.isInteger(n) && n >= 1 && n <= 31;
    if (!d.kayitlar.every((r) => r && r.id && tarihMi(r.tarih) && para(r.tutar) && ["gider", "gelir", "kart"].includes(r.tur) && (r.odeme === undefined || tarihMi(r.odeme)))) hata("Yedekte bozuk bir kayıt var.");
    if (!d.planlar.every((p) => p && p.id && tarihMi(p.baslangic) && tarihMi(p.itibaren) && para(p.tutar) && PERIYOT[p.periyot] && Array.isArray(p.islenen) &&
      (p.tur !== "kredi" || (Number.isInteger(p.taksit) && p.taksit > 0 && p.taksit <= 600)) &&
      (!p.eski || (para(p.eski.tutar) && p.eski.tutar > 0)) && (!p.program || (p.program.length === p.taksit && p.program.every((x) => tarihMi(x.tarih) && para(x.tutar)))))) hata("Yedekte bozuk bir plan var.");
    if (!d.kartlar.every((k) => k && k.id && gun(k.kesim) && gun(k.odeme) && (!k.ekstreler || Object.entries(k.ekstreler).every(([a, t]) => tarihMi(a + "-01") && para(t))))) hata("Yedekte bozuk bir kart var.");
    if (!d.kategoriler.every((k) => k && k.id && Array.isArray(k.tipler) && (k.butce === undefined || para(k.butce)))) hata("Yedekte bozuk bir kategori var.");
    if (d.kisiler === undefined) d.kisiler = [];
    if (!Array.isArray(d.kisiler) || !d.kisiler.every((k) => k && k.id && k.ad)) hata("Yedekte bozuk bir kişi var.");
    const v = bos();
    for (const k of v.kategoriler) if (!d.kategoriler.some((x) => x.id === k.id)) d.kategoriler.push(k);
    d.ayar = { ...v.ayar, ...(d.ayar || {}) };
    return d;
  }

  function csv(d) {
    const h = (v) => `"${String(v == null ? "" : v).replace(/"/g, '""')}"`;
    const kat = (id) => (d.kategoriler.find((k) => k.id === id) || {}).ad || "";
    const yon = (y) => kartMi(y) ? (d.kartlar.find((k) => "kart:" + k.id === y) || {}).ad || "Kart" : y === "nakit" ? "Nakit" : "Banka hesabı";
    const sat = [...d.kayitlar].sort((a, b) => (a.tarih < b.tarih ? -1 : 1)).map((r) => {
      const [y, a, g] = r.tarih.split("-");
      return [`${g}.${a}.${y}`, r.tur === "gelir" ? "Gelir" : r.tur === "kart" ? "Kart borcu ödemesi" : "Gider", kat(r.kat), r.tip, r.aciklama,
        (r.tutar / 100).toFixed(2).replace(".", ","), yon(r.yontem), r.durum === "bekliyor" ? "Bekliyor" : "Ödendi", (d.kisiler.find((k) => k.id === r.kisi) || {}).ad, r.not].map(h).join(";");
    });
    return "\ufeff" + ["Tarih;Tür;Kategori;Tip;Açıklama;Tutar (TL);Ödeme yöntemi;Durum;Kişi;Not", ...sat].join("\r\n");
  }

  // Denemek için örnek veri
  function ornek(gun) {
    const d = bos(), ay = (n, g) => ayEkle(gun, n, g);
    const plan = (o) => d.planlar.push({ id: kimlik(), periyot: "ay", yontem: "banka", tip: "", otomatik: false, durduruldu: false, islenen: [], itibaren: o.baslangic, ...o });
    d.kartlar.push({ id: "ornek1", ad: "Örnek Kart", banka: "Banka A", limit: 5000000, kesim: 5, odeme: 15, devir: 0, detayli: true });
    plan({ tur: "gelir", ad: "Maaş", tutar: 6000000, kat: "maas", tip: "Aylık", baslangic: ay(-2, 1) });
    plan({ tur: "sabit", ad: "Ev kirası", tutar: 2000000, kat: "ev", tip: "Kira", baslangic: ay(-2, 5), otomatik: true });
    plan({ tur: "sabit", ad: "İnternet", tutar: 60000, kat: "fatura", tip: "İnternet", baslangic: ay(-2, 28), otomatik: true });
    plan({ tur: "abonelik", ad: "Dizi platformu", tutar: 23000, kat: "abonelik", tip: "Dizi ve film", baslangic: ay(-2, 12), yontem: "kart:ornek1" });
    plan({ tur: "abonelik", ad: "Müzik", tutar: 10000, kat: "abonelik", tip: "Müzik", baslangic: ay(-2, 20), yontem: "kart:ornek1" });
    plan({ tur: "abonelik", ad: "Bulut depolama", tutar: 120000, kat: "abonelik", tip: "Bulut depolama", periyot: "yil", baslangic: gunEkle(gun, 18), yontem: "banka" });
    plan({ tur: "kredi", ad: "İhtiyaç kredisi", tutar: 450000, kat: "kredi", tip: "İhtiyaç", taksit: 12, baslangic: ay(-9, 10), otomatik: true });
    const k = (n, tutar, kat, tip, aciklama, yontem) => d.kayitlar.push({ id: kimlik(), tur: "gider", tarih: gunEkle(gun, -n), tutar, kat, tip, aciklama, yontem, durum: "odendi" });
    k(0, 84250, "market", "Gıda", "Haftalık alışveriş", "kart:ornek1"); k(1, 14500, "yemek", "Kahve", "", "nakit");
    k(3, 150000, "ulasim", "Yakıt", "", "kart:ornek1"); k(6, 62000, "yemek", "Restoran", "Akşam yemeği", "kart:ornek1");
    k(9, 91500, "market", "Gıda", "", "banka"); k(15, 38000, "saglik", "İlaç", "", "nakit"); k(33, 120000, "giyim", "Ayakkabı", "", "kart:ornek1");
    planIsle(d, gun);
    return d;
  }

  const V = { SURUM, PERIYOT, HAZIR, otoMu, sik, ekstreEsitle, suregelenTaksit, taksitBilgi, kartDonem, acikDonem, yontemler, odemeGunleri, ics, bugun, gunEkle, ayEkle, fark, tarihMi, kurus, kimlik, bos, ornek, olayTarihi, planTutar, planli, kisiSuz, olaylar, planIsle, planOde,
    planGuncelle, aylikKarsilik, krediDurum, kartMi, kartDurum, giderMi, ozet, yaklasan, taksitlendir, aylar, ekle, dogrula, csv };
  if (typeof module !== "undefined" && module.exports) module.exports = V;
  else kok.V = V;
})(this);
