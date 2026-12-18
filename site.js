/* Daniel DeMumbrum — Lightweight UI interactions (no external dependencies) */

document.addEventListener('DOMContentLoaded', () => {
    // 1. Mobile navigation toggle
    const toggleBtn = document.querySelector('[data-menu-toggle]');
    const navWrap = document.querySelector('[data-nav-wrap]');
    if (toggleBtn && navWrap) {
        toggleBtn.addEventListener('click', () => {
            const isOpen = navWrap.classList.toggle('is-open');
            toggleBtn.setAttribute('aria-expanded', String(isOpen));
            toggleBtn.textContent = isOpen ? 'Close' : 'Menu';
        });
    }

    // 2. QuickTime-style screenshot carousels
    document.querySelectorAll('[data-carousel]').forEach((carousel) => {
        const slides = Array.from(carousel.querySelectorAll('.aqua-carousel-slide'));
        const dots = Array.from(carousel.querySelectorAll('.aqua-carousel-dot'));
        const prevBtn = carousel.querySelector('[data-carousel-prev]');
        const nextBtn = carousel.querySelector('[data-carousel-next]');
        const statusEl = carousel.querySelector('[data-carousel-status]');
        if (slides.length === 0) return;

        let index = slides.findIndex((s) => s.classList.contains('active'));
        if (index < 0) index = 0;

        const show = (nextIndex) => {
            index = (nextIndex + slides.length) % slides.length;
            slides.forEach((slide, i) => {
                slide.classList.toggle('active', i === index);
            });
            dots.forEach((dot, i) => {
                const active = i === index;
                dot.classList.toggle('active', active);
                dot.setAttribute('aria-current', active ? 'true' : 'false');
            });
            if (statusEl) {
                const img = slides[index].querySelector('img');
                const alt = img ? img.alt : `Slide ${index + 1}`;
                statusEl.textContent = `${index + 1} / ${slides.length} — ${alt}`;
            }
        };

        if (prevBtn) prevBtn.addEventListener('click', () => show(index - 1));
        if (nextBtn) nextBtn.addEventListener('click', () => show(index + 1));

        dots.forEach((dot, i) => {
            dot.addEventListener('click', () => show(i));
        });

        carousel.addEventListener('keydown', (e) => {
            if (e.key === 'ArrowLeft') {
                e.preventDefault();
                show(index - 1);
            } else if (e.key === 'ArrowRight') {
                e.preventDefault();
                show(index + 1);
            }
        });

        show(index);
    });
});
