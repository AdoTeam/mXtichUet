/* ==========================================================================
   METICHBET REALISTIC MINI CAT PET - INTERACTION & AUTONOMOUS LIFE
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
  // 1. Kedi Container'ını Oluştur
  const container = document.createElement('div');
  container.id = 'metich-cat-container';

  // Gerçekçi gölgelendirmeli (SVG Radial/Linear Gradient) yuvarlak tatlı kedi çizimi
  container.innerHTML = `
    <div id="metich-cat-bubble">Mrrp... Hoş geldin! 🐾</div>

    <div id="metich-cat-stage" title="Okşamak için üzerine gel veya tıkla!">
      <svg id="metich-cat-svg" viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <!-- Gerçekçi Tüy Renk Geçişleri (Krem / Tarçın / Beyaz Göğüs) -->
          <radialGradient id="furBodyGrad" cx="45%" cy="35%" r="60%">
            <stop offset="0%" stop-color="#f5d0a9" />
            <stop offset="55%" stop-color="#d99b66" />
            <stop offset="100%" stop-color="#8c5327" />
          </radialGradient>

          <radialGradient id="furHeadGrad" cx="42%" cy="30%" r="62%">
            <stop offset="0%" stop-color="#fae0c3" />
            <stop offset="50%" stop-color="#e0a36e" />
            <stop offset="88%" stop-color="#a66634" />
            <stop offset="100%" stop-color="#78421a" />
          </radialGradient>

          <radialGradient id="whiteMuzzleGrad" cx="50%" cy="40%" r="55%">
            <stop offset="0%" stop-color="#ffffff" />
            <stop offset="75%" stop-color="#f3e5d8" />
            <stop offset="100%" stop-color="#d6bfa9" />
          </radialGradient>

          <linearGradient id="earInnerGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stop-color="#f4a6b8" />
            <stop offset="100%" stop-color="#b85c70" />
          </linearGradient>

          <!-- Gerçekçi Göz İrisi (Zümrüt / Kehribar Yeşili) -->
          <radialGradient id="catEyeGrad" cx="45%" cy="40%" r="55%">
            <stop offset="0%" stop-color="#a7f3d0" />
            <stop offset="45%" stop-color="#10b981" />
            <stop offset="85%" stop-color="#065f46" />
            <stop offset="100%" stop-color="#022c22" />
          </radialGradient>

          <filter id="softDropShadow" x="-15%" y="-15%" width="130%" height="130%">
            <feDropShadow dx="0" dy="3" stdDeviation="2.5" flood-color="#000000" flood-opacity="0.55" />
          </filter>
        </defs>

        <!-- Kuyruk -->
        <path id="cat-tail"
          d="M 68 74 C 86 72, 92 54, 83 45 C 79 41, 74 45, 77 50 C 81 56, 76 66, 65 68 Z"
          fill="url(#furBodyGrad)" filter="url(#softDropShadow)" />

        <!-- Tombul Yuvarlak Gövde -->
        <ellipse cx="50" cy="68" rx="25" ry="20" fill="url(#furBodyGrad)" filter="url(#softDropShadow)" />

        <!-- Göğüs Beyaz Tüy Lekesi -->
        <ellipse cx="50" cy="69" rx="13" ry="12" fill="url(#whiteMuzzleGrad)" opacity="0.9" />

        <!-- Ön Patiler -->
        <ellipse cx="39" cy="83" rx="6.5" ry="4.5" fill="url(#whiteMuzzleGrad)" filter="url(#softDropShadow)" />
        <ellipse cx="61" cy="83" rx="6.5" ry="4.5" fill="url(#whiteMuzzleGrad)" filter="url(#softDropShadow)" />

        <!-- KAFA GRUBU (Yemek yerken aşağı eğilir) -->
        <g id="cat-head-group" filter="url(#softDropShadow)">
          <!-- Sol Kulak -->
          <g id="cat-ear-left">
            <path d="M 25 38 L 21 15 L 41 27 Z" fill="url(#furHeadGrad)" stroke="#78421a" stroke-width="0.6" stroke-linejoin="round" />
            <path d="M 26 34 L 24 20 L 37 28 Z" fill="url(#earInnerGrad)" />
          </g>

          <!-- Sağ Kulak -->
          <g id="cat-ear-right">
            <path d="M 75 38 L 79 15 L 59 27 Z" fill="url(#furHeadGrad)" stroke="#78421a" stroke-width="0.6" stroke-linejoin="round" />
            <path d="M 74 34 L 76 20 L 63 28 Z" fill="url(#earInnerGrad)" />
          </g>

          <!-- Yuvarlak Kafa -->
          <ellipse cx="50" cy="43" rx="27" ry="23" fill="url(#furHeadGrad)" />

          <!-- Alın Tekir Çizgileri (Gerçekçilik Detayı) -->
          <path d="M 45 23 Q 50 27 55 23" fill="none" stroke="#78421a" stroke-width="1.6" stroke-linecap="round" opacity="0.55" />
          <path d="M 47 27 Q 50 30 53 27" fill="none" stroke="#78421a" stroke-width="1.4" stroke-linecap="round" opacity="0.45" />

          <!-- Yanak & Ağız Beyaz Bölgesi -->
          <ellipse cx="50" cy="51" rx="15" ry="11" fill="url(#whiteMuzzleGrad)" />

          <!-- NORMAL GÖZLER (Derinlikli İris + Göz Bebeği + Işık Parıltısı) -->
          <g class="cat-eyes-normal">
            <!-- Sol Göz -->
            <ellipse cx="38" cy="41" rx="5.6" ry="6.2" fill="#1a0905" />
            <circle cx="38" cy="41" r="5.1" fill="url(#catEyeGrad)" />
            <ellipse cx="38" cy="41" rx="2.1" ry="4.2" fill="#09090b" />
            <circle cx="36.2" cy="38.8" r="1.5" fill="#ffffff" />
            <circle cx="39.8" cy="42.8" r="0.7" fill="#ffffff" opacity="0.8" />

            <!-- Sağ Göz -->
            <ellipse cx="62" cy="41" rx="5.6" ry="6.2" fill="#1a0905" />
            <circle cx="62" cy="41" r="5.1" fill="url(#catEyeGrad)" />
            <ellipse cx="62" cy="41" rx="2.1" ry="4.2" fill="#09090b" />
            <circle cx="60.2" cy="38.8" r="1.5" fill="#ffffff" />
            <circle cx="63.8" cy="42.8" r="0.7" fill="#ffffff" opacity="0.8" />

            <!-- Göz Kırpma Kapakları -->
            <ellipse class="cat-eyelid" cx="38" cy="41" rx="6" ry="6.5" fill="#c98855" />
            <ellipse class="cat-eyelid" cx="62" cy="41" rx="6" ry="6.5" fill="#c98855" />
          </g>

          <!-- OKŞANINCA KISILAN MUTLU GÖZLER (^ ^) -->
          <g class="cat-eyes-happy">
            <path d="M 32 42 Q 38 35 44 42" fill="none" stroke="#4a250d" stroke-width="2.4" stroke-linecap="round" />
            <path d="M 56 42 Q 62 35 68 42" fill="none" stroke="#4a250d" stroke-width="2.4" stroke-linecap="round" />
          </g>

          <!-- Pembe Gerçekçi Burun -->
          <path d="M 47.2 48.5 Q 50 47.5 52.8 48.5 L 50 51.8 Z" fill="#f472b6" />
          <path d="M 48 48.5 Q 50 48 52 48.5" fill="none" stroke="#fbcfe8" stroke-width="0.7" stroke-linecap="round" />

          <!-- Ağız Çizgisi -->
          <path d="M 50 51.8 L 50 54.2 M 45.5 54.5 Q 48 56.5 50 54.2 Q 52 56.5 54.5 54.5"
            fill="none" stroke="#5c3114" stroke-width="1.3" stroke-linecap="round" />

          <!-- Yemek Yerken Açılan Minik Ağız -->
          <ellipse id="cat-mouth-chew" cx="50" cy="56" rx="2.8" ry="2.2" fill="#be185d" />

          <!-- Bıyıklar -->
          <g stroke="#ffffff" stroke-width="0.9" stroke-linecap="round" opacity="0.85">
            <line x1="36" y1="50" x2="17" y2="47" />
            <line x1="36" y1="52.5" x2="16" y2="53" />
            <line x1="37" y1="55" x2="19" y2="58" />

            <line x1="64" y1="50" x2="83" y2="47" />
            <line x1="64" y1="52.5" x2="84" y2="53" />
            <line x1="63" y1="55" x2="81" y2="58" />
          </g>
        </g>

        <!-- MAMA KABI (Acıkınca Ortaya Çıkar) -->
        <g id="cat-food-bowl">
          <!-- Mama Taneleri -->
          <circle cx="46" cy="83" r="2.2" fill="#78350f" />
          <circle cx="50" cy="82.5" r="2.4" fill="#92400e" />
          <circle cx="54" cy="83" r="2.2" fill="#78350f" />
          <circle cx="48.5" cy="84" r="2" fill="#b45309" />
          <!-- Kırmızı Mama Kabı -->
          <path d="M 38 84 L 62 84 L 65 92 L 35 92 Z" fill="#e11d48" stroke="#fda4af" stroke-width="0.7" />
        </g>
      </svg>
    </div>
  `;

  document.body.appendChild(container);

  const stage = document.getElementById('metich-cat-stage');
  const bubble = document.getElementById('metich-cat-bubble');

  let bubbleTimer = null;
  let isEating = false;
  let isPetting = false;
  let petCooldown = false;

  // Konuşma Balonu Gösterme Fonksiyonu
  function say(text, duration = 3500) {
    bubble.textContent = text;
    bubble.classList.add('visible');
    clearTimeout(bubbleTimer);
    bubbleTimer = setTimeout(() => {
      bubble.classList.remove('visible');
    }, duration);
  }

  // Kalp Efekti Oluşturma (Okşayınca)
  function spawnHeart(xOffset = 0) {
    const heart = document.createElement('span');
    heart.className = 'pet-heart';
    heart.textContent = '♥';
    heart.style.left = `${42 + xOffset + (Math.random() * 20 - 10)}px`;
    heart.style.top = `${10 + (Math.random() * 12)}px`;
    stage.appendChild(heart);

    setTimeout(() => heart.remove(), 1200);
  }

  // 1. DOĞAL GÖZ KIRPMA DÖNGÜSÜ
  setInterval(() => {
    if (!isPetting) {
      stage.classList.add('blinking');
      setTimeout(() => stage.classList.remove('blinking'), 160);
    }
  }, 3800);

  // 2. KENDİ HALİNDE TAKILMA & YEMEK YEME DÖNGÜSÜ
  function startEating() {
    if (isPetting || isEating) return;
    isEating = true;
    stage.classList.add('eating');
    say("Kıtır kıtır... Çok acıkmışım! 🍲", 4500);

    setTimeout(() => {
      stage.classList.remove('eating');
      isEating = false;
      say("Oh, doydum! Mrrp~ 😸", 2800);
    }, 5000);
  }

  // Her 22 saniyede bir kendi kendine yemek yer veya tatlı bir şey söyler
  const idleThoughts = [
    "Mrrp? Bugün çok şanslı görünüyorsun! 🐾",
    "Daily Reward'dan M Cash almayı unutma miyav~ 🎁",
    "Beni biraz okşasana... 🐱",
    "Patilerimi temizliyorum, sen oyunlara bak! ✨"
  ];

  setInterval(() => {
    if (isPetting || isEating) return;
    // %45 ihtimalle yemek yer, %55 ihtimalle kendi kendine mırıldanır
    if (Math.random() < 0.45) {
      startEating();
    } else {
      const randomLine = idleThoughts[Math.floor(Math.random() * idleThoughts.length)];
      say(randomLine, 3200);
    }
  }, 18000);

  // İlk açılışta Splash ekranından sonra selam ver
  setTimeout(() => {
    say("Miyav! Ben senin MetichBet kedinim, beni okşayabilirsin! 🐾", 4200);
  }, 3400);

  // 3. OKŞAMA ETKİLEŞİMİ (Tıklama, Basılı Tutma ve Üzerinde Fare Gezdirme)
  const purrMessages = [
    "Mrrrrr... Çok güzel okşuyorsun! 💕",
    "Prrrr~ Tam kulak arkası! 😻",
    "Miyav! Seninle oynamayı seviyorum! ✨",
    "Mrrr... Şansın bol olsun! 🍀"
  ];

  function triggerPetting(e) {
    // Yemek yiyorsa yemeyi bırakıp sevgiye odaklanır
    if (isEating) {
      stage.classList.remove('eating');
      isEating = false;
    }

    isPetting = true;
    stage.classList.add('petting');

    if (!petCooldown) {
      petCooldown = true;
      spawnHeart();
      const msg = purrMessages[Math.floor(Math.random() * purrMessages.length)];
      say(msg, 2600);
      setTimeout(() => {
        petCooldown = false;
      }, 650);
    }
  }

  function stopPetting() {
    isPetting = false;
    stage.classList.remove('petting');
  }

  // Fare ile üzerinde okşama hareketi yapıldığında
  stage.addEventListener('mousemove', (e) => {
    triggerPetting(e);
  });

  // Tıklandığında anında kalp ve mırlama
  stage.addEventListener('click', (e) => {
    triggerPetting(e);
    spawnHeart(-10);
    spawnHeart(10);
  });

  // Mobil dokunmatik ekranlarda parmakla okşama
  stage.addEventListener('touchmove', (e) => {
    triggerPetting(e);
  }, { passive: true });

  stage.addEventListener('touchstart', (e) => {
    triggerPetting(e);
    spawnHeart();
  }, { passive: true });

  // Fare veya parmak çekildiğinde normale dön
  stage.addEventListener('mouseleave', stopPetting);
  stage.addEventListener('touchend', () => {
    setTimeout(stopPetting, 800);
  });
});
