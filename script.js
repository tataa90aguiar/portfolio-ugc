/* ============================================================
   THAÍS AGUIAR · PORTFÓLIO UGC 2026
   Vanilla JS: Sticky nav, mobile menu, smart 9:16 video players
   (with graceful fallback if .mp4 files aren't uploaded yet),
   keyboard-accessible lightbox, and gentle scroll reveals.
   ============================================================ */

(function () {
  'use strict';

  /* ---------- ANALYTICS HELPER (GA4 + CLARITY) ---------- */
  function trackEvent(eventName, params) {
    try {
      if (typeof window.gtag === 'function') {
        window.gtag('event', eventName, params || {});
      }
      if (typeof window.clarity === 'function') {
        window.clarity('event', eventName);
      }
    } catch (_) {
      // Never block UI interactions if an analytics script is blocked
    }
  }

  function getPlacement(el) {
    if (el.closest('.site-header')) return 'nav';
    if (el.closest('.hero')) return 'hero';
    if (el.closest('.servicos-section')) return 'servicos';
    if (el.closest('.contato-section')) return 'contato';
    if (el.closest('.site-footer')) return 'footer';
    return 'page';
  }

  function getCaseInfo(el) {
    const card = el.closest('.case-card');
    if (!card) return { case_id: 'unknown', case_title: 'unknown' };
    const titleEl = card.querySelector('.case-title');
    return {
      case_id: card.getAttribute('data-case') || 'unknown',
      case_title: titleEl ? titleEl.textContent.trim() : 'unknown'
    };
  }

  /* ---------- STICKY HEADER & MOBILE MENU ---------- */
  const header = document.getElementById('site-header');
  const navToggle = document.getElementById('nav-toggle');
  const navMenu = document.getElementById('nav-menu');

  function updateHeader() {
    if (!header) return;
    header.classList.toggle('is-scrolled', window.scrollY > 36);
  }
  updateHeader();
  window.addEventListener('scroll', updateHeader, { passive: true });

  if (navToggle && navMenu) {
    navToggle.addEventListener('click', () => {
      const open = navToggle.getAttribute('aria-expanded') === 'true';
      navToggle.setAttribute('aria-expanded', String(!open));
      navToggle.setAttribute('aria-label', open ? 'Abrir menu de navegação' : 'Fechar menu de navegação');
      navMenu.classList.toggle('is-open', !open);
    });

    navMenu.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => {
        navToggle.setAttribute('aria-expanded', 'false');
        navMenu.classList.remove('is-open');
      });
    });
  }

  /* ---------- SMART 9:16 VIDEO PLAYERS ---------- */
  const shells = Array.from(document.querySelectorAll('[data-player]'));
  const videos = [];

  shells.forEach((shell) => {
    const video = shell.querySelector('video');
    const source = video ? video.querySelector('source') : null;
    const centerBtn = shell.querySelector('.player-center-btn');
    const muteBtn = shell.querySelector('.ctrl-mute');
    const fsBtn = shell.querySelector('.ctrl-fs');
    const progress = shell.querySelector('.ctrl-progress');

    if (!video) return;
    videos.push({ video, shell });

    const markFallback = () => {
      shell.classList.add('is-fallback');
      shell.classList.remove('is-playing', 'has-started');
    };

    const clearFallback = () => {
      shell.classList.remove('is-fallback');
    };

    // Detect missing .mp4 gracefully so page stays 100% presentable
    if (source) {
      source.addEventListener('error', markFallback);
    }
    video.addEventListener('error', markFallback);
    video.addEventListener('loadedmetadata', clearFallback);

    // Quick HEAD check for local/static hosting so fallback shows immediately before user clicks
    if (source && source.getAttribute('src')) {
      fetch(source.getAttribute('src'), { method: 'HEAD' })
        .then((res) => {
          if (!res.ok) markFallback();
        })
        .catch(() => {
          // On file:// protocol fetch may be blocked; rely on video/source error events
        });
    }

    const pauseOthers = () => {
      videos.forEach((item) => {
        if (item.video !== video && !item.video.paused) {
          item.video.pause();
        }
      });
    };

    const togglePlay = () => {
      if (shell.classList.contains('is-fallback')) return;
      if (video.paused || video.ended) {
        pauseOthers();
        video.play().catch(() => {
          markFallback();
        });
      } else {
        video.pause();
      }
    };

    if (centerBtn) {
      centerBtn.addEventListener('click', togglePlay);
    }

    video.addEventListener('click', togglePlay);

    let hasTrackedPlay = false;

    video.addEventListener('play', () => {
      shell.classList.add('is-playing', 'has-started');
      const controls = shell.querySelector('.player-controls');
      if (controls) controls.setAttribute('aria-hidden', 'false');
      if (!hasTrackedPlay) {
        hasTrackedPlay = true;
        trackEvent('video_play', getCaseInfo(shell));
      }
    });

    video.addEventListener('pause', () => {
      shell.classList.remove('is-playing');
    });

    video.addEventListener('ended', () => {
      shell.classList.remove('is-playing');
      trackEvent('video_complete', getCaseInfo(shell));
      hasTrackedPlay = false;
      video.currentTime = 0;
    });

    video.addEventListener('timeupdate', () => {
      if (progress && video.duration) {
        progress.value = String((video.currentTime / video.duration) * 100);
      }
    });

    if (progress) {
      progress.addEventListener('input', () => {
        if (video.duration) {
          video.currentTime = (Number(progress.value) / 100) * video.duration;
        }
      });
    }

    if (muteBtn) {
      muteBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        video.muted = !video.muted;
        shell.classList.toggle('is-muted', video.muted);
      });
    }

    if (fsBtn) {
      fsBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (video.requestFullscreen) {
          video.requestFullscreen();
        } else if (video.webkitEnterFullscreen) {
          video.webkitEnterFullscreen();
        }
      });
    }
  });

  /* ---------- KEYBOARD-ACCESSIBLE LIGHTBOX ---------- */
  const galleryItems = [
    { src: 'assets/img/foto-ceu-bracos.jpg', caption: 'Lifestyle · Liberdade e luz natural' },
    { src: 'assets/img/foto-sombras.jpg', caption: 'Retrato & Presença · Sombras de folhagem' },
    { src: 'assets/img/foto-carta-natal.jpg', caption: 'Produto & Detalhes · Álbum Carta Natal' },
    { src: 'assets/img/foto-espelho.jpg', caption: 'Retrato & Presença · Reflexo' },
    { src: 'assets/img/foto-gastronomia.jpg', caption: 'Gastronomia & Lifestyle · Textura e cor' },
    { src: 'assets/img/foto-make-azul.jpg', caption: 'Beleza & Detalhes · Direção de cor' },
    { src: 'assets/img/foto-lenco.jpg', caption: 'Cultura & Estilo · Estampa e textura' },
    { src: 'assets/img/hero-terracota.jpg', caption: 'Retrato Editorial · Ensaio Terracota' }
  ];

  const lightbox = document.getElementById('lightbox');
  const lbImg = document.getElementById('lightbox-img');
  const lbCaption = document.getElementById('lightbox-caption');
  const lbClose = document.getElementById('lightbox-close');
  const lbPrev = document.getElementById('lightbox-prev');
  const lbNext = document.getElementById('lightbox-next');
  let activeIndex = 0;
  let lastTrigger = null;

  function renderLightbox(index) {
    const safeIndex = (index + galleryItems.length) % galleryItems.length;
    activeIndex = safeIndex;
    const item = galleryItems[safeIndex];
    lbImg.src = item.src;
    lbImg.alt = item.caption;
    lbCaption.textContent = `${safeIndex + 1} / ${galleryItems.length} · ${item.caption}`;
  }

  function openLightbox(index, trigger) {
    if (!lightbox) return;
    lastTrigger = trigger || null;
    renderLightbox(index);
    const item = galleryItems[activeIndex];
    trackEvent('photo_lightbox_open', {
      photo_index: activeIndex + 1,
      photo_caption: item ? item.caption : ''
    });
    lightbox.hidden = false;
    document.body.style.overflow = 'hidden';
    if (lbClose) lbClose.focus();
  }

  function closeLightbox() {
    if (!lightbox || lightbox.hidden) return;
    lightbox.hidden = true;
    document.body.style.overflow = '';
    if (lastTrigger) lastTrigger.focus();
  }

  document.querySelectorAll('[data-lightbox-index]').forEach((btn) => {
    btn.addEventListener('click', () => {
      openLightbox(Number(btn.getAttribute('data-lightbox-index')), btn);
    });
  });

  if (lbClose) lbClose.addEventListener('click', closeLightbox);
  if (lbPrev) lbPrev.addEventListener('click', () => renderLightbox(activeIndex - 1));
  if (lbNext) lbNext.addEventListener('click', () => renderLightbox(activeIndex + 1));

  if (lightbox) {
    lightbox.addEventListener('click', (e) => {
      if (e.target === lightbox) closeLightbox();
    });
  }

  document.addEventListener('keydown', (e) => {
    if (!lightbox || lightbox.hidden) return;
    if (e.key === 'Escape') closeLightbox();
    if (e.key === 'ArrowLeft') renderLightbox(activeIndex - 1);
    if (e.key === 'ArrowRight') renderLightbox(activeIndex + 1);
  });

  /* ---------- PROSPECTING LINK EVENTS ---------- */
  document.querySelectorAll('a[href$="Midia-Kit-Thais-Aguiar.pdf"]').forEach((link) => {
    link.addEventListener('click', () => {
      trackEvent('midia_kit_download', { placement: getPlacement(link) });
    });
  });

  document.querySelectorAll('a[href*="wa.me/"]').forEach((link) => {
    link.addEventListener('click', () => {
      trackEvent('whatsapp_click', { placement: getPlacement(link) });
    });
  });

  document.querySelectorAll('a[href^="mailto:"]').forEach((link) => {
    link.addEventListener('click', () => {
      trackEvent('email_click', { placement: getPlacement(link) });
    });
  });

  document.querySelectorAll('a[href*="instagram.com/eusouthaisaguiar"]').forEach((link) => {
    link.addEventListener('click', () => {
      trackEvent('instagram_click', { placement: getPlacement(link) });
    });
  });

  document.querySelectorAll('.case-link, .player-fallback').forEach((link) => {
    link.addEventListener('click', () => {
      trackEvent('reel_click', getCaseInfo(link));
    });
  });

  /* ---------- GENTLE SCROLL REVEAL ---------- */
  const reveals = document.querySelectorAll('.reveal');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (reducedMotion || !('IntersectionObserver' in window)) {
    reveals.forEach((el) => el.classList.add('is-visible'));
  } else {
    const observer = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            obs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.14, rootMargin: '0px 0px -30px 0px' }
    );
    reveals.forEach((el) => observer.observe(el));
  }
})();
