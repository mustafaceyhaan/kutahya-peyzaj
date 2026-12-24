/* Kütahya Peyzaj: etkileşim ve hareket.
   GSAP + ScrollTrigger + SplitText + Lenis (assets/js/vendor). Azaltılmış hareket tercihinde animasyonlar kapanır. */
(() => {
  const d = document;
  const html = d.documentElement;
  const G = window.gsap;
  const ST = window.ScrollTrigger;
  const Split = window.SplitText;
  const azHareket = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const ince = matchMedia("(hover: hover) and (pointer: fine)").matches;
  window.__kp = true;
  const betikAdresi = d.currentScript?.src || "";

  if (!G || !ST) { html.classList.remove("js"); temelEtkilesim(null); return; }
  G.registerPlugin(ST);
  if (Split) G.registerPlugin(Split);
  ST.config({ ignoreMobileResize: true });

  // ---------- yumuşak kaydırma ----------
  let lenis = null;
  if (!azHareket && window.Lenis) {
    lenis = new window.Lenis({ lerp: 0.11, anchors: { offset: -80 } });
    lenis.on("scroll", ST.update);
    G.ticker.add((t) => lenis.raf(t * 1000));
    G.ticker.lagSmoothing(0);
  }

  temelEtkilesim(lenis);
  let girisP = 0; // açılış sahnesinin ilerlemesi (0-1)
  let girisAc = null; // PEYZAJ harfinin içinden videoya geçiş (kendiliğinden oynar)

  const hazir = Promise.race([d.fonts ? d.fonts.ready : Promise.resolve(), new Promise((r) => setTimeout(r, 1800))]);
  hazir.then(baslat);

  // bir parça hata verse de gerisi çalışsın, açılış perdesi ekranda takılı kalmasın
  const dene = (...isler) => isler.forEach((is) => { try { is(); } catch (e) { console.error(e); } });
  // telefonda 3B bahçe, açılış videosu bitmeden ya da ekrana dokunulmadan yüklenmez (ikisi birden eski telefonları zorluyor)
  let girisSonu;
  const girisBitti = new Promise((r) => { girisSonu = r; });

  function baslat() {
    dene(girisMaskesi, girisVideosu, girisCimi, kurulanBahce);
    if (azHareket) {
      d.querySelectorAll("[data-bol]").forEach((el) => el.classList.add("bolundu"));
      ustTemasi();
      return;
    }
    dene(perdeVeGiris, satirlar, kelimeler, belirenler, yigin, cark, altYazi, onizleme, miknatis, ustTemasi);
    ST.refresh();
    capayaGit();
    addEventListener("load", capayaGit, { once: true });
  }

  // #kurum adresiyle gelince: başlık ölçüsü ve giriş animasyonu oturduktan sonra doğru yere hizala
  function capayaGit() {
    const el = location.hash.length > 1 && d.getElementById(decodeURIComponent(location.hash.slice(1)));
    if (!el || d.querySelector("[data-giris]")) return;
    let y = 0;
    for (let e = el; e; e = e.offsetParent) y += e.offsetTop;
    y = Math.max(0, y - (parseFloat(getComputedStyle(el).scrollMarginTop) || 0));
    if (lenis) lenis.scrollTo(y, { immediate: true, force: true });
    else scrollTo(0, y);
  }

  // ---------- açılış perdesi ve giriş ----------
  function perdeVeGiris() {
    const perde = d.querySelector(".perde");
    const baslik = d.querySelector('[data-bol="giris"]');
    const yan = d.querySelector("[data-giris-yan]");
    const girisAnim = () => {
      const tl = G.timeline();
      if (baslik && Split) {
        const s = Split.create(baslik, { type: "lines", mask: "lines", linesClass: "satir" });
        baslik.classList.add("bolundu");
        tl.from(s.lines, { yPercent: 110, duration: 1.2, ease: "expo.out", stagger: 0.1 }, 0);
      } else if (baslik) baslik.classList.add("bolundu");
      if (yan) tl.from(yan.children, { y: 30, opacity: 0, duration: 1, ease: "expo.out", stagger: 0.1 }, 0.25);
      const maske = d.querySelector("[data-maske]");
      if (maske) tl.from(maske, { yPercent: 6, opacity: 0, duration: 1.4, ease: "expo.out" }, 0.1);
      if (girisAc) G.delayedCall(1, girisAc); // PEYZAJ okunacak kadar durur, sonra video açılır
      return tl;
    };
    if (perde && !html.classList.contains("perde-gordu")) {
      try { sessionStorage.setItem("kp-perde", "1"); } catch (_) { /* gizli mod */ }
      lenis?.stop();
      const tl = G.timeline();
      tl.from(perde.querySelector(".k-tepe"), { scaleY: 0, transformOrigin: "50% 100%", duration: 0.7, ease: "expo.out" })
        .from(perde.querySelector(".k-govde"), { scaleY: 0, transformOrigin: "0% 100%", duration: 0.7, ease: "expo.out" }, "-=.5")
        .from(perde.querySelector(".k-yaprak"), { scale: 0, transformOrigin: "0% 100%", duration: 0.7, ease: "back.out(1.8)" }, "-=.35")
        .from(perde.querySelectorAll(".perde-yazi span"), { yPercent: 110, duration: 0.8, ease: "expo.out", stagger: 0.03 }, "-=.6")
        .to(perde.querySelector(".perde-ic"), { y: -40, opacity: 0, duration: 0.5, ease: "power2.in" }, "+=.25")
        .to(perde, { yPercent: -100, duration: 1, ease: "expo.inOut", onComplete: () => { perde.remove(); lenis?.start(); } }, "-=.2")
        .add(girisAnim, "-=.55");
      tl.timeScale(1.5); // perde hızı
      setTimeout(() => { if (perde.isConnected) { perde.remove(); lenis?.start(); } }, 7000); // takılırsa zorla kaldır
    } else {
      perde?.remove();
      if (baslik) girisAnim();
    }
  }

  // ---------- açılış videosu: yalnızca ekrandayken döner, azaltılmış harekette kapak fotoğrafı kalır ----------
  function girisVideosu() {
    const v = d.querySelector("video[data-giris-gorsel]");
    if (!v) return;
    if (azHareket) { v.removeAttribute("autoplay"); v.pause(); v.currentTime = 0; return; }
    v.muted = true;
    const oynat = () => v.play().catch(() => { /* düşük güç modu: kapak fotoğrafı görünür */ });
    new IntersectionObserver(([g]) => (g.isIntersecting ? oynat() : v.pause())).observe(v);
    addEventListener("pointerdown", () => { if (v.paused && v.getBoundingClientRect().bottom > 0) oynat(); }, { once: true });
  }

  // ---------- giriş: harflerin içinden video, harf kendiliğinden büyüyüp ekranı açar ----------
  function girisMaskesi() {
    const giris = d.querySelector("[data-giris]");
    if (!giris) return;
    const svg = giris.querySelector("[data-maske]");
    const yazi = svg.querySelector("[data-maske-yazi]");
    const olcu = svg.querySelector("[data-maske-olcu]");
    const alanlar = svg.querySelectorAll("[data-maske-alan]");
    const maskeEl = svg.querySelector("mask");
    const baslik = giris.querySelector(".giris-baslik");
    const yan = giris.querySelector("[data-giris-yan]");
    const ic = giris.querySelector(".giris-ic");
    const gorsel = giris.querySelector("[data-giris-gorsel]");
    const CAP = 0.715; // Mona Sans büyük harf yüksekliği (em)
    let olcek = 40;

    const yerlesim = () => {
      const W = giris.clientWidth, H = giris.clientHeight;
      const pad = parseFloat(getComputedStyle(ic).paddingLeft) || 24;
      svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
      svg.setAttribute("preserveAspectRatio", "none");
      maskeEl.setAttribute("width", W); maskeEl.setAttribute("height", H);
      alanlar.forEach((r) => { r.setAttribute("width", W); r.setAttribute("height", H); });

      const ofs = (el) => { let y = 0; for (let e = el; e && e !== giris; e = e.offsetParent) y += e.offsetTop; return y; };
      const bosluk = Math.max(14, H * 0.025);
      const ustSinir = ofs(baslik) + baslik.offsetHeight + bosluk;
      const altSinir = ofs(yan) - bosluk;
      // yazı ekranın tam ortasında durur; ortaya sığmayacak kadar basık ekranda iki bloğun ortasına kayar
      let merkez = H / 2;
      let yari = Math.min(merkez - ustSinir, altSinir - merkez);
      if (yari < H * 0.09) { merkez = (ustSinir + altSinir) / 2; yari = Math.max(24, (altSinir - ustSinir) / 2); }
      const genis = W - pad * 2;
      const yukseklik = yari * 2;

      const ns = "http://www.w3.org/2000/svg";
      const kur = (el) => { el.textContent = ""; el.setAttribute("font-size", 100); return satirlar.map((s) => { const t = d.createElementNS(ns, "tspan"); t.textContent = s; t.setAttribute("x", pad); t.setAttribute("y", 0); el.appendChild(t); return t; }); };
      // tek satır mı iki satır mı: harfleri hangisi daha büyük gösteriyorsa
      const ara = 0.07;
      const boyut = (liste) => {
        olcu.textContent = "";
        olcu.setAttribute("font-size", 100);
        const w = Math.max(...liste.map((s) => { const t = d.createElementNS("http://www.w3.org/2000/svg", "tspan"); t.textContent = s; olcu.appendChild(t); return t.getComputedTextLength(); })) || 400;
        return Math.min((genis / w) * 100, yukseklik / (liste.length * CAP + (liste.length - 1) * ara));
      };
      const tek = boyut(["PEYZAJ"]);
      const cift = boyut(["PEY", "ZAJ"]);
      const satirlar = cift > tek * 1.12 ? ["PEY", "ZAJ"] : ["PEYZAJ"];
      const fs = satirlar.length > 1 ? cift : tek;
      const n = satirlar.length;
      const alt = merkez + ((n * CAP + (n - 1) * ara) * fs) / 2;
      const tspanlar = kur(yazi);
      const olculer = kur(olcu);
      [yazi, olcu].forEach((el) => el.setAttribute("font-size", fs.toFixed(2)));
      tspanlar.forEach((t, i) => {
        const o = olculer[i];
        const y = (alt - (n - 1 - i) * (CAP + ara) * fs).toFixed(2);
        let x = pad;
        if (n > 1) { [t, o].forEach((e) => { e.setAttribute("textLength", genis.toFixed(2)); e.setAttribute("lengthAdjust", "spacing"); }); }
        else x = (W - o.getComputedTextLength()) / 2;
        [t, o].forEach((e) => { e.setAttribute("x", x.toFixed(2)); e.setAttribute("y", y); });
      });
      // büyüme merkezi: ilk harfin (P) gövdesi
      const ilk = olculer[0];
      let ex;
      try { ex = ilk.getExtentOfChar(0); } catch (_) { ex = { x: pad, width: fs * 0.8 }; }
      const tabanY = parseFloat(ilk.getAttribute("y"));
      const ox = ex.x + fs * 0.16;
      const oy = tabanY - CAP * fs * 0.5;
      svg.style.transformOrigin = `${ox}px ${oy}px`;
      olcek = (2.6 * Math.max(W, H)) / (fs * 0.17);
    };
    yerlesim();
    if (azHareket) { let zaman; addEventListener("resize", () => { clearTimeout(zaman); zaman = setTimeout(yerlesim, 160); }); }

    if (azHareket) return;

    const sonraki = giris.nextElementSibling;
    if (sonraki) {
      const durum = (s) => html.classList.toggle("giriste", !s.isActive);
      html.classList.add("giriste");
      ST.create({ trigger: sonraki, start: "top 75%", end: "max", onToggle: durum, onRefresh: durum });
    }
    const kaydir = giris.querySelector("[data-giris-kaydir]");
    G.set(gorsel, { scale: 1.16 });
    let bitti = false;
    ST.addEventListener("refreshInit", () => { if (!bitti) yerlesim(); });
    kaydir.addEventListener("click", (e) => { if (!lenis) return; e.preventDefault(); e.stopPropagation(); lenis.scrollTo(sonraki, { duration: 1.4 }); });
    girisAc = () => {
      const tl = G.timeline({
        onUpdate() { girisP = Math.min(1, this.time() / 2.4); },
        onComplete() { bitti = true; svg.style.display = "none"; girisP = 1; girisSonu(); },
      });
      tl.to(baslik, { y: -90, opacity: 0, ease: "power1.in", duration: 0.8 }, 0)
        .to(yan, { y: -40, autoAlpha: 0, ease: "power1.in", duration: 0.6 }, 0)
        .to(svg, { scale: () => olcek, ease: "power3.in", duration: 2.4 }, 0)
        .to(gorsel, { scale: 1, ease: "power2.inOut", duration: 2.7 }, 0)
        .to(svg, { opacity: 0, duration: 0.15, ease: "none" }, 2.25)
        .to(giris.querySelector(".giris-perdah"), { opacity: 1, duration: 0.8, ease: "power1.out" }, 1.3)
        .fromTo(kaydir, { y: 24 }, { y: 0, autoAlpha: 1, duration: 0.9, ease: "expo.out" }, 2.4);
      // sayfa aşağıdayken açıldıysa (geri tuşu) sahneyi oynatma, son haline geç
      tl.timeScale(1.5); // videoya geçiş hızı
      if (scrollY > innerHeight * 0.5) tl.progress(1);
      return tl;
    };
  }

  // ---------- satır satır beliren başlıklar ----------
  function satirlar() {
    if (!Split) { d.querySelectorAll("[data-bol]").forEach((el) => el.classList.add("bolundu")); return; }
    d.querySelectorAll("[data-bol]:not([data-bol='giris'])").forEach((el) => {
      Split.create(el, {
        type: "lines", mask: "lines", linesClass: "satir", autoSplit: true,
        onSplit(self) {
          el.classList.add("bolundu");
          return G.from(self.lines, { yPercent: 112, duration: 1.15, ease: "expo.out", stagger: 0.09, scrollTrigger: { trigger: el, start: "top 88%", once: true } });
        },
      });
    });
  }

  // ---------- manifesto: kaydırdıkça kelimeler aydınlanır ----------
  function kelimeler() {
    const el = d.querySelector("[data-kelime]");
    if (!el || !Split) return;
    Split.create(el, {
      type: "words", wordsClass: "kelime",
    }).words.forEach(() => {});
    G.fromTo(el.querySelectorAll(".kelime"), { opacity: 0.13 }, { opacity: 1, ease: "none", stagger: 0.1, scrollTrigger: { trigger: el, start: "top 78%", end: "bottom 52%", scrub: true } });
    el.querySelectorAll(".kapsul").forEach((k) => {
      G.fromTo(k, { width: 0, marginLeft: 0, marginRight: 0 }, { width: "2.3em", marginLeft: "0.06em", marginRight: "0.06em", ease: "power2.out", scrollTrigger: { trigger: k, start: "top 82%", end: "top 55%", scrub: true } });
    });
  }

  // ---------- girişte rüzgarda sallanan çim ve laleler ----------
  function girisCimi() {
    const tuval = d.querySelector("[data-giris-cim]");
    const giris = tuval?.closest("[data-giris]");
    if (!giris) return;
    import(betikAdresi.replace("site.js", "cim.js")).then((m) => {
      const c = m.kur(tuval, { dar: Math.min(innerWidth, innerHeight) < 700 });
      if (!c) return;
      if (azHareket) { c.buyut(1); c.ciz(2, 16); new ResizeObserver(() => { c.boyut(); c.ciz(2, 16); }).observe(tuval); return; }
      new ResizeObserver(c.boyut).observe(tuval);
      const o = { b: 0 };
      G.to(o, { b: 1, duration: 1.1, delay: d.querySelector(".perde") ? 1.5 : 0, ease: "power1.out", onUpdate: () => c.buyut(o.b) });
      let ac = 0;
      G.ticker.add((sn, ms) => {
        if (d.hidden) return;
        ac += (Math.min(1, girisP / 0.7) - ac) * (1 - Math.exp(-ms / 160));
        tuval.style.visibility = ac < 0.985 ? "" : "hidden";
        if (ac < 0.985) { c.ac(ac); c.ciz(sn, Math.min(ms, 60)); }
      });
      giris.addEventListener("pointermove", (e) => { const k = tuval.getBoundingClientRect(); c.dokun(e.clientX - k.left, e.clientY - k.top); }, { passive: true });
      giris.addEventListener("pointerdown", (e) => { const k = tuval.getBoundingClientRect(); c.dokun(e.clientX - k.left, e.clientY - k.top); }, { passive: true });
    }).catch(() => tuval.remove());
  }

  // ---------- kaydırdıkça kurulan 3B bahçe: kitaplık yalnızca bölüm yaklaşınca yüklenir ----------
  function kurulanBahce() {
    const kok = d.querySelector("[data-kurulum]");
    if (!kok) return;
    const kutu = kok.querySelector(".kurulum-sahne");
    const tuval = kutu.querySelector("canvas");
    const gece = kok.querySelector(".kurulum-gece");
    const adimlar = [...kok.querySelectorAll(".kurulum-adim li")];
    const SINIR = [0, 0.135, 0.3, 0.47, 0.645, 0.83]; // adımların başladığı yer
    const destek = (() => { try { return !!d.createElement("canvas").getContext("webgl2"); } catch (_) { return false; } })();
    if (!destek || azHareket) kok.classList.add("kurulum--sade");
    if (destek && azHareket) kok.classList.add("kurulum--durgun");
    if (!destek) return;
    let bahce = null, istendi = false, gorunur = false, p = 0;
    const yukle = () => {
      if (istendi) return;
      istendi = true;
      import(betikAdresi.replace("site.js", "bahce.js")).then(async (m) => {
        const b = m.kur(kutu, { dar: Math.min(innerWidth, innerHeight) < 700 });
        if (azHareket) { b.aninda(0.8); b.boyut(); b.ciz(1, 16); b.ciz(1, 16); }
        else { b.aninda(p); try { await b.hazirla(); } catch (_) { /* derleme ilk karede olur */ } }
        bahce = b;
        tuval.classList.add("hazir");
        new ResizeObserver(() => { b.boyut(); if (azHareket) b.ciz(1, 16); }).observe(kutu);
      }).catch(() => { kok.classList.remove("kurulum--durgun"); kok.classList.add("kurulum--sade"); ST.refresh(); });
    };
    addEventListener("touchstart", girisSonu, { once: true, passive: true });
    setTimeout(girisSonu, 9000);
    new IntersectionObserver(([g]) => { if (g.isIntersecting) { if (ince || azHareket) yukle(); else girisBitti.then(yukle); } }, { rootMargin: "250% 0px" }).observe(kok);
    if (azHareket) return;

    const ust = d.querySelector("[data-ust]");
    let adim = 0, aksam = false;
    const tr = ST.create({
      trigger: kok, start: "top top", end: "bottom bottom",
      onUpdate: (s) => {
        p = s.progress;
        bahce?.ilerle(p);
        const n = SINIR.reduce((a, x, i) => (p >= x ? i : a), 0);
        if (n !== adim) { adimlar[adim].classList.remove("etkin"); adimlar[n].classList.add("etkin"); adim = n; }
        gece.style.opacity = G.utils.clamp(0, 1, (p - 0.84) / 0.085);
        const k = p > 0.88;
        if (k !== aksam) { aksam = k; kok.classList.toggle("aksam", k); kok.dataset.tema = k ? "koyu" : "acik"; if (s.isActive) ust.dataset.tema = kok.dataset.tema; }
      },
    });
    ST.create({ trigger: kok, start: "top bottom", end: "bottom top", onToggle: (s) => { gorunur = s.isActive; }, onRefresh: (s) => { gorunur = s.isActive; } });
    G.ticker.add((sn, ms) => { if (gorunur && bahce && !d.hidden) bahce.ciz(sn, Math.min(ms, 60)); });
    adimlar.forEach((li, i) => li.querySelector("button").addEventListener("click", () => {
      const y = tr.start + (tr.end - tr.start) * (i ? SINIR[i] + 0.09 : 0.05);
      if (lenis) lenis.scrollTo(y, { duration: 1.8 }); else scrollTo({ top: y, behavior: "smooth" });
    }));
    // sürükleyince bahçe döner, bırakınca yerine gelir
    let x0 = null;
    tuval.addEventListener("pointerdown", (e) => { x0 = e.clientX; });
    addEventListener("pointermove", (e) => {
      if (x0 !== null) bahce?.cevir(((x0 - e.clientX) / innerWidth) * 2.4);
      else if (ince && gorunur) bahce?.cevir((0.5 - e.clientX / innerWidth) * 0.16);
    });
    const birak = () => { if (x0 !== null) { x0 = null; bahce?.cevir(0); } };
    addEventListener("pointerup", birak);
    addEventListener("pointercancel", birak);
  }

  // ---------- genel beliren öğeler ----------
  function belirenler() {
    ST.batch("[data-belir]", {
      start: "top 90%", once: true,
      onEnter: (b) => G.to(b, { opacity: 1, y: 0, duration: 1.1, ease: "expo.out", stagger: 0.08, overwrite: true }),
    });
  }

  // ---------- hizmet kartları üst üste biner ----------
  function yigin() {
    const kartlar = G.utils.toArray(".yigin-kart");
    if (kartlar.length < 2 || innerHeight < 620) return;
    kartlar.forEach((k, i) => {
      if (i === kartlar.length - 1) return;
      const sonraki = kartlar[i + 1];
      G.to(k, {
        scale: 0.93, "--k": 0.42, ease: "none",
        scrollTrigger: { trigger: sonraki, start: "top bottom", end: () => `top ${parseFloat(getComputedStyle(sonraki).top) || 90}px`, scrub: true, invalidateOnRefresh: true },
      });
    });
  }

  // ---------- referans çarkı: isimler yatay eksende sürekli döner, kaydırınca hızlanır ----------
  function cark() {
    const kok = d.querySelector("[data-cark]");
    if (!kok) return;
    const liste = kok.querySelector(".cark-liste");
    const adlar = [...liste.children];
    const dur = kok.querySelector(".cark-dur");
    const TEMEL = 9; // saniyede derece
    let R = 300, aci = 0, hiz = TEMEL, durdu = false, ustunde = false, gorunur = false, acilar = [];
    let tutuldu = false, bekle = 0; // elle çevirme: tutulurken ve bırakınca kısa süre kendi dönüşü bekler
    kok.classList.add("cark--3b");
    dur.hidden = false;
    // her isim çarkta kendi yüksekliği kadar yer tutar; iki satıra bölünen uzun isimler de sıkışmaz
    const yerlestir = () => {
      const ara = parseFloat(getComputedStyle(liste).fontSize) * 0.42;
      const boy = adlar.map((a) => a.offsetHeight + ara);
      const toplam = boy.reduce((a, b) => a + b, 0);
      R = toplam / (2 * Math.PI);
      liste.parentElement.style.height = `${Math.round(R * 1.86)}px`;
      let y = 0;
      acilar = boy.map((b) => { const m = ((y + b / 2) / toplam) * 360; y += b; return m; });
      ciz();
    };
    const ciz = () => {
      adlar.forEach((el, i) => {
        const a = (((acilar[i] - aci) % 360) + 540) % 360 - 180; // 0 = tam karşıda
        const u = Math.abs(a);
        el.style.transform = `translateY(-50%) translateZ(${-R}px) rotateX(${-a}deg) translateZ(${R}px)`;
        el.style.opacity = u > 78 ? 0 : (0.16 + 0.84 * Math.exp(-((u / 13) ** 2))) * Math.min(1, (78 - u) / 26);
      });
    };
    yerlestir();
    new ResizeObserver(yerlestir).observe(kok);
    G.ticker.add((_, ms) => {
      if (!gorunur || tutuldu) return;
      bekle = Math.max(0, bekle - ms);
      hiz += ((durdu || ustunde || bekle ? 0 : TEMEL) - hiz) * Math.min(1, ms / (bekle ? 520 : 420));
      if (Math.abs(hiz) < 0.1) return;
      aci += (hiz * Math.min(ms, 60)) / 1000;
      ciz();
    });
    ST.create({
      trigger: kok, start: "top bottom", end: "bottom top",
      onToggle: (s) => { gorunur = s.isActive; },
      onRefresh: (s) => { gorunur = s.isActive; },
      onUpdate: (s) => { if (!durdu && !tutuldu && !bekle) hiz = G.utils.clamp(TEMEL, 80, Math.max(hiz, Math.abs(s.getVelocity()) / 40)); },
    });
    // sağ alttaki arama düğmesi, bu düğmeler onun köşesinden geçerken çekilir
    ST.create({ trigger: kok.querySelector(".cark-dugmeler"), start: "top bottom", end: "bottom bottom-=150", toggleClass: { targets: html, className: "ara-cekil" } });
    dur.addEventListener("click", () => {
      durdu = !durdu;
      dur.setAttribute("aria-pressed", String(durdu));
      dur.setAttribute("aria-label", durdu ? "Listeyi döndür" : "Listeyi durdur");
    });
    if (ince) {
      liste.addEventListener("pointerover", () => { ustunde = true; });
      liste.addEventListener("pointerleave", () => { ustunde = false; });
    }

    // elle çevirme: parmakla ya da fareyle tutup yukarı aşağı sürükle, bırakınca hızıyla süzülür
    const sahne = liste.parentElement;
    let sonY = 0, sonT = 0, ivme = 0;
    const tut = (y, t) => { tutuldu = true; sonY = y; sonT = t; ivme = hiz = 0; kok.classList.add("cark--tutuldu"); };
    const cevir = (y, t) => {
      const fark = ((sonY - y) / R) * (180 / Math.PI);
      const sure = Math.max(1, t - sonT);
      ivme += ((fark / sure) * 1000 - ivme) * Math.min(1, sure / 50);
      aci += fark; sonY = y; sonT = t;
      ciz();
    };
    const birak = (t) => {
      if (!tutuldu) return;
      tutuldu = false; bekle = 2200;
      hiz = t - sonT > 90 ? 0 : G.utils.clamp(-260, 260, ivme);
      kok.classList.remove("cark--tutuldu");
    };
    // Dokunmatikte sayfa kilitlenmesin: sayfa kayarken, çark ekranın ortasında değilken ve sağ kenar şeridinde parmak sayfayı kaydırır.
    let parmak = null;
    sahne.addEventListener("touchstart", (e) => {
      const k = sahne.getBoundingClientRect(), orta = (k.top + k.height / 2) / innerHeight, t = e.changedTouches[0];
      const olur = e.touches.length === 1 && !ST.isScrolling() && orta > 0.2 && orta < 0.8 && t.clientX < innerWidth * 0.8;
      if (!olur) { parmak = null; birak(e.timeStamp); return; }
      parmak = t.identifier;
      tut(t.clientY, e.timeStamp);
    }, { passive: true });
    sahne.addEventListener("touchmove", (e) => {
      const t = [...e.changedTouches].find((x) => x.identifier === parmak);
      if (!t) return;
      if (!e.cancelable) { parmak = null; birak(e.timeStamp); return; } // tarayıcı sayfayı kaydırmaya başlamış
      e.preventDefault();
      cevir(t.clientY, e.timeStamp);
    }, { passive: false });
    ["touchend", "touchcancel"].forEach((ad) => sahne.addEventListener(ad, (e) => { parmak = null; birak(e.timeStamp); }));

    sahne.addEventListener("pointerdown", (e) => {
      if (e.pointerType !== "mouse" || e.button !== 0) return;
      sahne.setPointerCapture(e.pointerId);
      tut(e.clientY, e.timeStamp);
    });
    sahne.addEventListener("pointermove", (e) => { if (tutuldu && e.pointerType === "mouse") cevir(e.clientY, e.timeStamp); });
    ["pointerup", "lostpointercapture"].forEach((ad) => sahne.addEventListener(ad, (e) => { if (e.pointerType === "mouse") birak(e.timeStamp); }));
  }

  // ---------- alttaki dev yazı harf harf yükselir ----------
  function altYazi() {
    const el = d.querySelector("[data-harf]");
    if (!el || !Split) return;
    const s = Split.create(el, { type: "chars" });
    G.from(s.chars, { yPercent: 105, duration: 1.1, ease: "expo.out", stagger: 0.035, scrollTrigger: { trigger: el, start: "top 98%", once: true } });
  }

  // ---------- yazı listesinde imleci izleyen önizleme ----------
  function onizleme() {
    const kutu = d.querySelector(".onizle");
    const liste = d.querySelector("[data-onizle]");
    if (!kutu || !liste || !ince) return;
    const img = kutu.querySelector("img");
    const xT = G.quickTo(kutu, "x", { duration: 0.7, ease: "power3" });
    const yT = G.quickTo(kutu, "y", { duration: 0.7, ease: "power3" });
    liste.querySelectorAll("a").forEach((a) => {
      a.addEventListener("pointerenter", () => { if (img.getAttribute("src") !== a.dataset.gorsel) img.src = a.dataset.gorsel; kutu.classList.add("acik"); });
      a.addEventListener("pointerleave", () => kutu.classList.remove("acik"));
    });
    liste.addEventListener("pointermove", (e) => { xT(e.clientX + 28); yT(e.clientY - kutu.offsetHeight / 2); });
  }

  // ---------- mıknatıs düğmeler ----------
  function miknatis() {
    if (!ince) return;
    d.querySelectorAll("[data-miknatis]").forEach((b) => {
      const xT = G.quickTo(b, "x", { duration: 0.8, ease: "elastic.out(1, .45)" });
      const yT = G.quickTo(b, "y", { duration: 0.8, ease: "elastic.out(1, .45)" });
      const guc = 0.22;
      b.addEventListener("pointermove", (e) => { const r = b.getBoundingClientRect(); xT((e.clientX - r.left - r.width / 2) * guc); yT((e.clientY - r.top - r.height / 2) * guc); });
      b.addEventListener("pointerleave", () => { xT(0); yT(0); });
    });
  }

  // ---------- üst menü: zemine göre renk, aşağı inerken gizlen ----------
  function ustTemasi() {
    const ust = d.querySelector("[data-ust]");
    if (!ust) return;
    d.querySelectorAll("main [data-tema], footer[data-tema]").forEach((b) => {
      ST.create({ trigger: b, start: "top 40px", end: "bottom 40px", onToggle: (s) => { if (s.isActive) ust.dataset.tema = b.dataset.tema; } });
    });
    ST.create({
      start: 0, end: "max",
      onUpdate: (s) => {
        const y = s.scroll();
        ust.classList.toggle("dolu", y > 30);
        if (html.classList.contains("menu-acik")) return;
        if (y > 400 && s.direction === 1) ust.classList.add("gizli");
        else if (s.direction === -1 || y < 400) ust.classList.remove("gizli");
      },
    });
  }

  // ---------- animasyondan bağımsız etkileşimler ----------
  function temelEtkilesim(lenis) {
    // Basınca sayfanın süzülmesi durur, düğme imlecin altından kaçmaz. Yine de kaçarsa (mıknatıs, basılma küçülmesi) tıklama tamamlanır.
    const TIK = "a[href], button";
    let basili = null, bx = 0, by = 0;
    d.addEventListener("pointerdown", (e) => {
      if (lenis && !lenis.isStopped) lenis.scrollTo(lenis.scroll, { immediate: true });
      basili = e.pointerType === "mouse" && e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey ? e.target.closest?.(TIK) : null;
      bx = e.clientX; by = e.clientY;
    }, true);
    d.addEventListener("pointerup", (e) => {
      const el = basili; basili = null;
      if (el && !el.contains(e.target) && Math.hypot(e.clientX - bx, e.clientY - by) < 10) el.click();
    }, true);

    // mobil menü
    const ac = d.querySelector(".menu-ac");
    const ck = d.getElementById("cekmece");
    const kapat = d.querySelector(".cekmece-kapat");
    const menu = (acik) => {
      if (!ck) return;
      ck.toggleAttribute("inert", !acik);
      ck.setAttribute("aria-hidden", String(!acik));
      ac?.setAttribute("aria-expanded", String(acik));
      html.classList.toggle("menu-acik", acik);
      if (acik) { lenis?.stop(); setTimeout(() => ck.querySelector(".cekmece-menu a")?.focus({ preventScroll: true }), 350); }
      else { lenis?.start(); ac?.focus({ preventScroll: true }); }
    };
    ac?.addEventListener("click", () => menu(true));
    kapat?.addEventListener("click", () => menu(false));
    d.addEventListener("keydown", (e) => { if (e.key === "Escape" && html.classList.contains("menu-acik")) menu(false); });
    ck?.querySelectorAll("a").forEach((a) => a.addEventListener("click", () => menu(false)));

    galeri(lenis);
  }

  // ---------- galeri: fotoğrafı büyütme (düğme, ok tuşları, parmakla kaydırma) ----------
  function galeri(lenis) {
    const kutu = d.querySelector("[data-buyut]");
    const kareler = [...d.querySelectorAll("[data-kare]")];
    if (!kutu?.showModal || !kareler.length) return;
    const foto = kutu.querySelector("img");
    let i = 0, x0 = null;
    const yukle = (n) => { const r = new Image(); r.src = kareler[(n + kareler.length) % kareler.length].href; };
    const goster = (n) => {
      i = (n + kareler.length) % kareler.length;
      const k = kareler[i].querySelector("img");
      foto.width = k.getAttribute("width"); foto.height = k.getAttribute("height");
      foto.src = kareler[i].href; foto.alt = k.alt;
      yukle(i + 1); yukle(i - 1);
    };
    kareler.forEach((k, n) => k.addEventListener("click", (e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey) return; // yeni sekmede açmak isteyene karışma
      e.preventDefault();
      if (kutu.open) return;
      goster(n); kutu.showModal(); lenis?.stop();
    }));
    kutu.addEventListener("close", () => { lenis?.start(); foto.removeAttribute("src"); kareler[i].focus({ preventScroll: true }); });
    kutu.addEventListener("click", (e) => {
      const yon = e.target.closest("[data-yon]");
      if (yon) goster(i + Number(yon.dataset.yon));
      else if (e.target === kutu || e.target.closest("[data-kapat]")) kutu.close();
    });
    kutu.addEventListener("keydown", (e) => { if (e.key === "ArrowRight") goster(i + 1); else if (e.key === "ArrowLeft") goster(i - 1); });
    foto.addEventListener("pointerdown", (e) => { x0 = e.isPrimary ? e.clientX : null; });
    foto.addEventListener("pointercancel", () => { x0 = null; });
    foto.addEventListener("pointerup", (e) => {
      if (x0 === null) return;
      const fark = e.clientX - x0; x0 = null;
      if (Math.abs(fark) > 45) goster(i + (fark < 0 ? 1 : -1));
    });
  }
})();
