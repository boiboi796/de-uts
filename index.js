document.addEventListener('DOMContentLoaded', () => {
    const $ = (selector, root = document) => root.querySelector(selector);
    const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

    /* MOBILE NAVIGATION */
    const menuToggle = $('#menuToggle');
    const navLinks = $('#navLinks');

    const closeMenu = () => {
        if (!menuToggle || !navLinks) return;

        navLinks.classList.remove('open');
        menuToggle.classList.remove('open');
        menuToggle.setAttribute('aria-expanded', 'false');
    };

    if (menuToggle && navLinks) {
        menuToggle.setAttribute('aria-expanded', 'false');

        menuToggle.addEventListener('click', () => {
            const isOpen = navLinks.classList.toggle('open');

            menuToggle.classList.toggle('open', isOpen);
            menuToggle.setAttribute('aria-expanded', String(isOpen));
        });

        $$('a', navLinks).forEach(link => {
            link.addEventListener('click', closeMenu);
        });

        document.addEventListener('keydown', event => {
            if (event.key === 'Escape') closeMenu();
        });

        document.addEventListener('click', event => {
            if (!navLinks.classList.contains('open')) return;

            if (
                !navLinks.contains(event.target) &&
                !menuToggle.contains(event.target)
            ) {
                closeMenu();
            }
        });
    }

    /* HERO TEXT ROTATOR */
    const textSets = $$('.text-set');
    const dots = $$('.rotator-dots .dot');

    let rotatorIndex = Math.max(
        0,
        textSets.findIndex(set => set.classList.contains('active'))
    );

    let rotatorTimer = null;

    const showRotator = index => {
        if (!textSets.length) return;

        rotatorIndex = (index + textSets.length) % textSets.length;

        textSets.forEach((set, i) => {
            const active = i === rotatorIndex;

            set.classList.toggle('active', active);
            set.setAttribute('aria-hidden', String(!active));
        });

        dots.forEach((dot, i) => {
            const active = i === rotatorIndex;

            dot.classList.toggle('active', active);
            dot.setAttribute('aria-pressed', String(active));
        });
    };

    const startRotator = () => {
        if (rotatorTimer) {
            window.clearInterval(rotatorTimer);
        }

        if (
            textSets.length < 2 ||
            window.matchMedia('(prefers-reduced-motion: reduce)').matches
        ) {
            return;
        }

        rotatorTimer = window.setInterval(() => {
            showRotator(rotatorIndex + 1);
        }, 4500);
    };

    if (textSets.length) {
        showRotator(rotatorIndex);

        dots.forEach(dot => {
            dot.addEventListener('click', () => {
                const index = Number.parseInt(dot.dataset.index, 10);

                if (Number.isInteger(index)) {
                    showRotator(index);
                }

                startRotator();
            });
        });

        startRotator();
    }

    /* FEATURE TABS */
    const tabItems = $$('.tab-item');
    const panels = $$('.content-panel');

    tabItems.forEach(tab => {
        tab.addEventListener('click', () => {
            const targetId = tab.dataset.tab;

            if (
                !targetId ||
                !panels.some(panel => panel.id === targetId)
            ) {
                return;
            }

            tabItems.forEach(item => {
                const active = item === tab;

                item.classList.toggle('active', active);
                item.setAttribute('aria-selected', String(active));
                item.setAttribute('tabindex', active ? '0' : '-1');
            });

            panels.forEach(panel => {
                const active = panel.id === targetId;

                panel.classList.toggle('active', active);
                panel.hidden = !active;
            });
        });
    });

    panels.forEach(panel => {
        panel.hidden = !panel.classList.contains('active');
    });

    /* CONTACT FORM */
    const contactForm = $('#contactForm');
    const formStatus = $('#formStatus');

    if (contactForm) {
        contactForm.addEventListener('submit', async event => {
            event.preventDefault();

            const submitBtn = $('.submit-btn', contactForm);

            if (!submitBtn) return;

            const originalText = submitBtn.textContent;

            submitBtn.textContent = 'Sending...';
            submitBtn.disabled = true;

            if (formStatus) {
                formStatus.textContent = '';
                formStatus.className = 'form-status';
            }

            try {
                const response = await fetch(contactForm.action, {
                    method: 'POST',
                    body: new FormData(contactForm),
                    headers: {
                        Accept: 'application/json'
                    }
                });

                if (!response.ok) {
                    throw new Error(`Submission failed (${response.status})`);
                }

                if (formStatus) {
                    formStatus.textContent =
                        "Message sent — we'll get back to you soon.";

                    formStatus.classList.add('success');
                }

                contactForm.reset();

            } catch (error) {
                if (formStatus) {
                    formStatus.textContent =
                        'Something went wrong. Please try again or email us directly.';

                    formStatus.classList.add('error');
                }

            } finally {
                submitBtn.textContent = originalText;
                submitBtn.disabled = false;
            }
        });
    }

    /* ROTATING IMAGE GALLERIES */
    function initRotatingGallery(
        containerId,
        galleryImages,
        fallbackText,
        imageAlt
    ) {
        const container = document.getElementById(containerId);

        if (!container || !galleryImages.length) return;

        container
            .querySelectorAll('.gallery-image, .gallery-fallback')
            .forEach(node => node.remove());

        const images = galleryImages.map((src, index) => {
            const image = new Image();

            image.className = 'gallery-image';
            image.alt = imageAlt;
            image.loading = index === 0 ? 'eager' : 'lazy';
            image.decoding = 'async';
            image.dataset.galleryIndex = String(index);
            image.src = src;

            // Add fade-in effect on load
            image.addEventListener('load', () => {
                image.classList.add('loaded');
            });

            container.appendChild(image);

            return image;
        });

        let activeImages = [];
        let current = 0;
        let timer = null;

        const activate = index => {
            if (!activeImages.length) return;

            activeImages.forEach((image, i) => {
                image.classList.toggle('active', i === index);
            });

            current = index;
        };

        Promise.all(
            images.map(image => new Promise(resolve => {
                if (image.complete) {
                    return resolve(
                        image.naturalWidth > 0 ? image : null
                    );
                }

                image.addEventListener(
                    'load',
                    () => resolve(image),
                    { once: true }
                );

                image.addEventListener(
                    'error',
                    () => resolve(null),
                    { once: true }
                );
            }))
        ).then(results => {
            activeImages = results.filter(Boolean);

            images
                .filter(image => !activeImages.includes(image))
                .forEach(image => image.remove());

            if (!activeImages.length) {
                const fallback = document.createElement('p');

                fallback.className = 'gallery-fallback';
                fallback.textContent = fallbackText;

                container.appendChild(fallback);

                return;
            }

            activate(0);

            if (
                activeImages.length > 1 &&
                !window.matchMedia('(prefers-reduced-motion: reduce)').matches
            ) {
                timer = window.setInterval(() => {
                    activate((current + 1) % activeImages.length);
                }, 3000);
            }
        });

        return () => {
            if (timer) window.clearInterval(timer);
        };
    }

    /* ABOUT GALLERY */
    initRotatingGallery(
        'aboutGallery',
        [
            'images/gallery/step-01.png',
            'images/gallery/step-02.png',
            'images/gallery/step-03.png',
            'images/gallery/step-04.png',
            'images/gallery/step-05.png',
            'images/gallery/step-06.png'
        ],
        'Add dance photos to images/gallery/ to power this showcase.',
        'De Ultimate Steppers performance'
    );

    /* UPDATES GALLERY */
    initRotatingGallery(
        'updateGallery',
        ['poster.jpg'],
        'Add poster.jpg to update this showcase.',
        'De Ultimate Steppers update poster'
    );

    /* SCROLL REVEAL */
    const revealTargets = $$(
        '.about-content, .feature-content, .contact-container'
    );

    if (
        'IntersectionObserver' in window &&
        !window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
        const observer = new IntersectionObserver(entries => {
            entries.forEach(entry => {
                if (!entry.isIntersecting) return;

                entry.target.classList.add('is-revealed');
                observer.unobserve(entry.target);
            });
        }, {
            threshold: 0.12,
            rootMargin: '0px 0px -30px 0px'
        });

        revealTargets.forEach(target => {
            target.classList.add('will-reveal');
            observer.observe(target);
        });
    }
});