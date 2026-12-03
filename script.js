/* Williana Luna — rolagem interativa (GSAP + ScrollTrigger + Lenis) */
(() => {
    const $ = (s, el = document) => el.querySelector(s);
    const $$ = (s, el = document) => [...el.querySelectorAll(s)];

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const hasGsap = window.gsap && window.ScrollTrigger;
    const motion = hasGsap; // efeitos ligados a rolagem rodam sempre; com "menos movimento" so desliga a rolagem suave
    if (motion) document.documentElement.classList.add('js-motion');

    /* ---------- Modais (vídeo com som e imagens ampliadas) ---------- */
    const videoModal = $('#videoModal');
    const modalVideo = $('#modalVideo');
    const imageModal = $('#imageModal');
    const modalImg = $('#modalImg');
    let lenis = null;

    const openModal = (m) => { m.classList.add('is-open'); m.setAttribute('aria-hidden', 'false'); lenis && lenis.stop(); };
    const closeModal = (m) => {
        m.classList.remove('is-open');
        m.setAttribute('aria-hidden', 'true');
        modalVideo.pause();
        modalVideo.removeAttribute('src');
        modalImg.src = '';
        lenis && lenis.start();
    };
    [videoModal, imageModal].forEach(m => {
        m.addEventListener('click', e => { if (e.target === m || e.target.classList.contains('modal-close')) closeModal(m); });
    });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') [videoModal, imageModal].forEach(closeModal); });

    $$('.reel').forEach(r => r.addEventListener('click', () => {
        modalVideo.src = r.dataset.full;
        openModal(videoModal);
        modalVideo.play().catch(() => {});
    }));
    $$('.brand-track img, .feed-shot').forEach(img => img.addEventListener('click', () => {
        modalImg.src = img.getAttribute('src');
        openModal(imageModal);
    }));

    /* ---------- Serviços: detalhes abrem ao tocar ---------- */
    $$('.svc').forEach(card => {
        const more = $('.svc-more', card);
        const toggle = (open) => {
            card.classList.toggle('open', open);
            more.setAttribute('aria-expanded', String(open));
        };
        more.addEventListener('click', e => { e.stopPropagation(); toggle(true); });
        $('.svc-less', card).addEventListener('click', e => { e.stopPropagation(); toggle(false); });
    });

    /* ---------- Vídeos leves: tocam só quando aparecem na tela ---------- */
    const io = new IntersectionObserver(entries => {
        entries.forEach(({ target, isIntersecting }) => {
            if (isIntersecting) {
                if (target.preload === 'none') target.preload = 'auto';
                target.play().catch(() => {});
            } else {
                target.pause();
            }
        });
    }, { rootMargin: '0px 200px', threshold: 0.15 });
    $$('.lazy-play').forEach(v => io.observe(v));

    /* ---------- Manifesto: separa as palavras ---------- */
    const words = $('.reveal-words');
    words.innerHTML = words.textContent.trim().split(/\s+/).map(w => `<span class="w">${w}</span>`).join(' ');

    /* ---------- Feeds: troca manual pelos pontinhos ---------- */
    const shots = $$('.feed-shot');
    const dots = $$('.feed-dot');
    const igUser = $('#igUser');
    const igLogo = $('#igLogo');
    const igAvatar = $('.ig-avatar');
    const showFeed = (i) => {
        shots.forEach((s, k) => s.classList.toggle('is-on', k === i));
        dots.forEach((d, k) => d.classList.toggle('is-on', k === i));
        const { name, logo } = shots[i].dataset;
        igUser.textContent = name || 'perfil da marca';
        igLogo.hidden = !logo;
        if (logo) igLogo.src = logo;
        igAvatar.classList.toggle('has-logo', !!logo);
    };
    showFeed(0);

    const nav = $('#nav');

    /* ---------- Timecode do HUD ---------- */
    const tc = $('#tc');
    const introVideo = $('#introVideo');
    if (tc && introVideo) {
        const pad = n => String(Math.floor(n)).padStart(2, '0');
        introVideo.addEventListener('timeupdate', () => {
            const t = introVideo.currentTime;
            tc.textContent = `00:${pad(t)}:${pad((t % 1) * 24)}`;
        });
    }

    /* ---------- Progresso da rolagem ---------- */
    const bar2 = $('#progressBar');
    const pct = $('#pct');
    const keep = $('#keepScrolling');
    const onScrollProgress = () => {
        const max = document.documentElement.scrollHeight - window.innerHeight;
        const p = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
        bar2.style.width = (p * 100) + '%';
        pct.textContent = String(Math.round(p * 100)).padStart(3, '0') + '%';
        keep.classList.toggle('is-hidden', p > 0.96);
    };
    window.addEventListener('scroll', onScrollProgress, { passive: true });
    onScrollProgress();

    /* ---------- Letras embaralhando (efeito tech) ---------- */
    const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%&/<>_';
    const scramble = (el) => {
        const final = el.dataset.text || (el.dataset.text = el.textContent);
        let frame = 0;
        const total = 22;
        const tick = () => {
            frame++;
            const reveal = Math.floor((frame / total) * final.length);
            el.innerHTML = final.split('').map((ch, i) => {
                if (i < reveal || ch === ' ') return ch;
                return '<span class="sc">' + GLYPHS[(Math.random() * GLYPHS.length) | 0] + '</span>';
            }).join('');
            if (frame < total) requestAnimationFrame(tick); else el.textContent = final;
        };
        tick();
    };

    /* ---------- Números que contam ---------- */
    const countUp = (el) => {
        const end = +el.dataset.count;
        const suffix = el.dataset.suffix || '';
        const len = Math.max(2, String(end).length);
        const t0 = performance.now();
        const step = (now) => {
            const k = Math.min(1, (now - t0) / 1400);
            const v = Math.round(end * (1 - Math.pow(1 - k, 3)));
            el.textContent = String(v).padStart(len, '0') + suffix;
            if (k < 1) requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
    };

    if (!motion) {
        nav.classList.add('is-solid');
        $$('[data-count]').forEach(el => el.textContent = String(el.dataset.count).padStart(2, '0') + (el.dataset.suffix || ''));
        dots.forEach((d, i) => d.addEventListener('click', () => showFeed(i)));
        return;
    }

    /* ---------- Rolagem suave ---------- */
    gsap.registerPlugin(ScrollTrigger);
    if (window.Lenis && !reduce) {
        lenis = new Lenis({ duration: 1.1, smoothWheel: true });
        lenis.on('scroll', ScrollTrigger.update);
        gsap.ticker.add(t => lenis.raf(t * 1000));
        gsap.ticker.lagSmoothing(0);
        $$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
            const target = $(a.getAttribute('href'));
            if (target) { e.preventDefault(); lenis.scrollTo(target, { offset: 0 }); }
        }));
    }
    ScrollTrigger.config({ ignoreMobileResize: true });

    /* ---------- 1. Abertura: o nome sobe e vira a navbar ---------- */
    const title = $('#introTitle');
    const navLogo = $('.nav-logo');
    const card = $('.intro-card');
    const isMobile = () => window.innerWidth <= 900;

    const titleTarget = () => {
        const n = navLogo.getBoundingClientRect();
        const s = n.width / title.offsetWidth;
        return {
            x: (n.left + n.width / 2) - (title.offsetLeft + title.offsetWidth / 2),
            y: (n.top + n.height / 2) - (title.offsetTop + title.offsetHeight / 2),
            s
        };
    };

    const intro = gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: {
            trigger: '.intro',
            start: 'top top',
            end: () => '+=' + window.innerHeight * 1.6,
            pin: '.intro-pin',
            scrub: 0.6,
            invalidateOnRefresh: true,
            onUpdate: self => {
                const done = self.progress > 0.42;
                nav.classList.toggle('is-solid', self.progress > 0.42);
                gsap.set(navLogo, { opacity: done ? 1 : 0 });
                gsap.set(title, { opacity: done ? 0 : 1 });
            },
            onLeave: () => { nav.classList.add('is-solid'); gsap.set(navLogo, { opacity: 1 }); gsap.set(title, { opacity: 0 }); }
        }
    });
    intro
        .to(title, { x: () => titleTarget().x, y: () => titleTarget().y, scale: () => titleTarget().s, duration: 0.42 }, 0)
        .to('.intro-kicker, .scroll-hint', { opacity: 0, y: 20, duration: 0.2 }, 0)
        .fromTo('.intro-portrait', { clipPath: 'inset(0% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 100% 0%)', duration: 0.32 }, 0.06)
        .to('.nav-links, .nav-pct', { opacity: 1, duration: 0.1 }, 0.38)
        .to(card, { scale: () => (isMobile() ? 1.32 : 1.42), duration: 0.6 }, 0.2)
        .to('.intro-bg', { opacity: 0.25, duration: 0.6 }, 0.2)
        .fromTo('.intro-claim', { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: 0.25 }, 0.6)
        .to(card, { filter: 'brightness(0.45)', duration: 0.25 }, 0.6);

    /* ---------- 2. Manifesto: palavras acendem ---------- */
    gsap.to('.reveal-words .w', {
        opacity: 1,
        stagger: 0.08,
        ease: 'none',
        scrollTrigger: { trigger: '.manifesto', start: 'top 75%', end: 'bottom 70%', scrub: true }
    });

    /* ---------- Rolagem horizontal fixada (serviços e vídeos) ---------- */
    const horizontal = (section, pin, track, onUpdate) => {
        const dist = () => Math.max(0, track.scrollWidth - window.innerWidth);
        return gsap.to(track, {
            x: () => -dist(),
            ease: 'none',
            scrollTrigger: {
                trigger: section,
                start: 'top top',
                end: () => '+=' + dist(),
                pin,
                scrub: 0.8,
                invalidateOnRefresh: true,
                onUpdate
            }
        });
    };

    // 3. Serviços
    const bar = $('#svcBar');
    const svcs = $$('.svc');
    const focusSvc = () => {
        const target = isMobile() ? window.innerWidth / 2 : window.innerWidth * 0.35;
        let best = null, bestD = Infinity;
        svcs.forEach(c => {
            const b = c.getBoundingClientRect();
            const d = Math.abs(b.left + b.width / 2 - target);
            if (d < bestD) { bestD = d; best = c; }
        });
        svcs.forEach(c => c.classList.toggle('is-focus', c === best));
    };
    horizontal($('.services'), '.services-pin', $('#svcTrack'), self => { bar.style.width = (self.progress * 100) + '%'; focusSvc(); });
    ScrollTrigger.create({ trigger: '.services', start: 'top 60%', onEnter: focusSvc });
    gsap.from('.svc', {
        opacity: 0, stagger: 0.08, duration: 0.9, ease: 'power3.out',
        scrollTrigger: { trigger: '.services', start: 'top 70%' }
    });

    // 4. Vídeos: o carrossel gira grande, o do meio fica em destaque
    const reels = $$('.reel');
    const focusReels = () => {
        const mid = window.innerWidth / 2;
        reels.forEach(r => {
            const b = r.getBoundingClientRect();
            const d = Math.min(1, Math.abs(b.left + b.width / 2 - mid) / (window.innerWidth * 0.6));
            gsap.set(r, { scale: 1.06 - d * 0.22, opacity: 1 - d * 0.45 });
            r.classList.toggle('is-focus', d < 0.25);
        });
    };
    horizontal($('.videos'), '.videos-pin', $('#vidTrack'), focusReels);
    focusReels();

    /* ---------- 6. Campanhas: fileiras andam com a rolagem ---------- */
    $$('.brand-row').forEach(row => {
        const track = $('.brand-track', row);
        const rev = row.classList.contains('rev');
        const dist = () => Math.max(0, track.scrollWidth - window.innerWidth);
        gsap.fromTo(track,
            { x: () => (rev ? -dist() : 0) },
            {
                x: () => (rev ? 0 : -dist()),
                ease: 'none',
                scrollTrigger: { trigger: row, start: 'top bottom', end: 'bottom top', scrub: 0.6, invalidateOnRefresh: true }
            });
        gsap.from($('.brand-name', row), {
            xPercent: rev ? 15 : -15, opacity: 0, duration: 1.1, ease: 'power3.out',
            scrollTrigger: { trigger: row, start: 'top 80%' }
        });
    });

    /* ---------- 7. Instagram: rolando, os feeds trocam dentro do celular ---------- */
    const igGrid = $('#igGrid');
    let current = 0;
    const igST = ScrollTrigger.create({
        trigger: '.insta',
        start: 'top top',
        end: () => '+=' + window.innerHeight * 3,
        pin: '.insta-pin',
        scrub: true,
        invalidateOnRefresh: true,
        onUpdate: self => {
            const seg = Math.min(shots.length - 1, Math.floor(self.progress * shots.length));
            const local = self.progress * shots.length - seg; // 0..1 dentro de cada feed
            if (seg !== current) { current = seg; showFeed(seg); }
            const shot = shots[seg];
            const extra = Math.max(0, shot.offsetHeight - igGrid.offsetHeight);
            gsap.set(shot, { y: -extra * local });
        }
    });
    dots.forEach((d, i) => d.addEventListener('click', () => {
        const y = igST.start + (igST.end - igST.start) * ((i + 0.05) / shots.length);
        lenis ? lenis.scrollTo(y) : window.scrollTo({ top: y, behavior: 'smooth' });
    }));
    gsap.from('.phone', { y: 120, rotate: -4, opacity: 0, duration: 1.2, ease: 'power3.out', scrollTrigger: { trigger: '.insta', start: 'top 70%' } });

    /* ---------- Títulos embaralham ao entrar ---------- */
    $$('[data-scramble]').forEach(el => {
        el.dataset.text = el.textContent;
        ScrollTrigger.create({ trigger: el, start: 'top 85%', once: true, onEnter: () => scramble(el) });
    });

    /* ---------- Números contam ao aparecer ---------- */
    $$('[data-count]').forEach(el => {
        ScrollTrigger.create({ trigger: el, start: 'top 85%', once: true, onEnter: () => countUp(el) });
    });
    gsap.from('.stat', { y: 50, opacity: 0, stagger: 0.12, duration: 0.9, ease: 'power3.out', scrollTrigger: { trigger: '.stats', start: 'top 80%' } });

    /* ---------- Fotos das campanhas se revelam como uma cortina ---------- */
    ScrollTrigger.batch('.brand-track img', {
        start: 'top 92%',
        once: true,
        onEnter: batch => gsap.fromTo(batch,
            { clipPath: 'inset(100% 0% 0% 0%)' },
            { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.1, stagger: 0.08, ease: 'expo.out', overwrite: true })
    });
    gsap.fromTo('.contact-photo', { clipPath: 'inset(0% 0% 100% 0%)' }, {
        clipPath: 'inset(0% 0% 0% 0%)', duration: 1.4, ease: 'expo.out',
        scrollTrigger: { trigger: '.contact', start: 'top 75%' }
    });

    /* ---------- Entradas suaves ---------- */
    $$('.clients, .campaigns-head, .contact-copy').forEach(el => {
        gsap.from(el, { y: 60, opacity: 0, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 85%' } });
    });

    window.addEventListener('load', () => ScrollTrigger.refresh());
})();
